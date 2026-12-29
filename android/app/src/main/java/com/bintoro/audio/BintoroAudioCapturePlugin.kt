package com.bintoro.audio

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.util.Base64
import androidx.activity.result.ActivityResult
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.util.concurrent.atomic.AtomicBoolean

@CapacitorPlugin(
    name = "BintoroAudioCapture",
    permissions = [
        @Permission(
            alias = "recordAudio",
            strings = [Manifest.permission.RECORD_AUDIO]
        )
    ]
)
class BintoroAudioCapturePlugin : Plugin() {

    private var projectionManager: MediaProjectionManager? = null
    private var mediaProjection: MediaProjection? = null
    private var audioRecord: AudioRecord? = null
    private var captureThread: Thread? = null
    private val isCapturing = AtomicBoolean(false)
    private var pendingStartCall: PluginCall? = null

    override fun load() {
        projectionManager = context.getSystemService(MediaProjectionManager::class.java)
    }

    @PluginMethod
    fun startSystemLoopback(call: PluginCall) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("AudioPlaybackCapture membutuhkan Android 10 (API 29) ke atas.")
            return
        }

        if (isCapturing.get()) {
            call.resolve(JSObject().put("status", "already_running"))
            return
        }

        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            pendingStartCall = call
            requestPermissionForAlias("recordAudio", call, "onRecordAudioPermissionResult")
            return
        }

        requestMediaProjection(call)
    }

    @PermissionCallback
    private fun onRecordAudioPermissionResult(call: PluginCall) {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            pendingStartCall = null
            call.reject("Izin RECORD_AUDIO ditolak.")
            return
        }
        requestMediaProjection(call)
    }

    private fun requestMediaProjection(call: PluginCall) {
        val manager = projectionManager ?: context.getSystemService(MediaProjectionManager::class.java)
        if (manager == null) {
            call.reject("MediaProjectionManager tidak tersedia.")
            return
        }
        projectionManager = manager
        pendingStartCall = call

        val intent = manager.createScreenCaptureIntent()
        startActivityForResult(call, intent, "onProjectionResult")
    }

    @ActivityCallback
    private fun onProjectionResult(call: PluginCall, result: ActivityResult) {
        val savedCall = pendingStartCall ?: call
        pendingStartCall = null

        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            savedCall.reject("Izin MediaProjection dibatalkan.")
            return
        }

        startForegroundServiceForCapture()

        val projection = projectionManager?.getMediaProjection(result.resultCode, result.data!!)
        if (projection == null) {
            savedCall.reject("Gagal membuat MediaProjection.")
            return
        }

        startLoopbackInternal(projection, savedCall)
    }

    private fun startForegroundServiceForCapture() {
        val serviceIntent = Intent(context, AudioCaptureForegroundService::class.java).apply {
            action = AudioCaptureForegroundService.ACTION_START
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ContextCompat.startForegroundService(context, serviceIntent)
        } else {
            context.startService(serviceIntent)
        }
    }

    private fun startLoopbackInternal(projection: MediaProjection, call: PluginCall) {
        stopCaptureOnly()
        mediaProjection = projection

        val sampleRate = 48000
        val channelConfig = AudioFormat.CHANNEL_IN_STEREO
        val audioFormat = AudioFormat.ENCODING_PCM_16BIT

        val minBuf = AudioRecord.getMinBufferSize(sampleRate, channelConfig, audioFormat)
        val bufferSize = maxOf(minBuf, sampleRate * 2 * 2 / 25) // ~40ms stereo PCM 16-bit

        val configBuilder = AudioPlaybackCaptureConfiguration.Builder(projection)
            .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
            .addMatchingUsage(AudioAttributes.USAGE_GAME)

        val recorder = AudioRecord.Builder()
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(audioFormat)
                    .setSampleRate(sampleRate)
                    .setChannelMask(channelConfig)
                    .build()
            )
            .setBufferSizeInBytes(bufferSize)
            .setAudioPlaybackCaptureConfig(configBuilder.build())
            .build()

        if (recorder.state != AudioRecord.STATE_INITIALIZED) {
            recorder.release()
            call.reject("AudioRecord loopback gagal diinisialisasi.")
            return
        }

        audioRecord = recorder
        isCapturing.set(true)
        recorder.startRecording()

        notifyListeners("captureStarted", JSObject().put("sampleRate", sampleRate))

        captureThread = Thread({
            val pcmBuffer = ByteArray(bufferSize)
            var zeroReads = 0
            while (isCapturing.get()) {
                val read = recorder.read(pcmBuffer, 0, pcmBuffer.size)
                if (read > 0) {
                    zeroReads = 0
                    val encoded = Base64.encodeToString(pcmBuffer, 0, read, Base64.NO_WRAP)
                    val payload = JSObject().put("pcmBase64", encoded)
                    notifyListeners("pcmChunk", payload)
                } else if (read == 0) {
                    zeroReads++
                    if (zeroReads == 50) {
                        notifyListeners(
                            "captureError",
                            JSObject().put("reason", "zero_bytes_drm_or_silent")
                        )
                    }
                    Thread.sleep(15)
                } else {
                    notifyListeners(
                        "captureError",
                        JSObject().put("reason", "audio_record_read_$read")
                    )
                    break
                }
            }
        }, "BintoroLoopbackReader").apply {
            isDaemon = true
            start()
        }

        call.resolve(JSObject().put("status", "started"))
    }

    @PluginMethod
    fun stopSystemLoopback(call: PluginCall) {
        stopCaptureOnly()
        stopForegroundServiceForCapture()
        notifyListeners("captureStopped", JSObject().put("reason", "stopped"))
        call.resolve(JSObject().put("status", "stopped"))
    }

    private fun stopCaptureOnly() {
        isCapturing.set(false)
        try {
            captureThread?.join(400)
        } catch (_: InterruptedException) {
            Thread.currentThread().interrupt()
        }
        captureThread = null

        try {
            audioRecord?.stop()
        } catch (_: IllegalStateException) {
        }
        audioRecord?.release()
        audioRecord = null

        mediaProjection?.stop()
        mediaProjection = null
    }

    private fun stopForegroundServiceForCapture() {
        val serviceIntent = Intent(context, AudioCaptureForegroundService::class.java).apply {
            action = AudioCaptureForegroundService.ACTION_STOP
        }
        try {
            context.stopService(serviceIntent)
        } catch (_: Exception) {
        }
    }

    override fun handleOnDestroy() {
        stopCaptureOnly()
        stopForegroundServiceForCapture()
        super.handleOnDestroy()
    }
}
