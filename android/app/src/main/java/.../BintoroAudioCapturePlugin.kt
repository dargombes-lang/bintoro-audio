package com.bintoro.audio

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Base64
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.util.concurrent.atomic.AtomicBoolean

@CapacitorPlugin(name = "BintoroAudioCapture")
class BintoroAudioCapturePlugin : Plugin() {

    private var projectionManager: MediaProjectionManager? = null
    private var mediaProjection: MediaProjection? = null
    private var audioRecord: AudioRecord? = null
    private val isCapturing = AtomicBoolean(false)
    private var captureThread: Thread? = null
    private var pendingCall: PluginCall? = null
    private val mainHandler = Handler(Looper.getMainLooper())

    private val projectionCallback = object : MediaProjection.Callback() {
        override fun onStop() {
            stopCaptureInternal()
            notifyListeners("captureStopped", JSObject().put("reason", "projection_stopped"))
        }
    }

    override fun load() {
        projectionManager =
            context.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as? MediaProjectionManager
    }

    @PluginMethod
    fun startSystemLoopback(call: PluginCall) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("AudioPlaybackCapture membutuhkan Android 10 (API 29) atau lebih baru.")
            return
        }
        if (isCapturing.get()) {
            call.resolve(JSObject().put("status", "already_running"))
            return
        }

        val manager = projectionManager ?: run {
            call.reject("MediaProjectionManager tidak tersedia.")
            return
        }

        pendingCall = call
        startActivityForResult(call, manager.createScreenCaptureIntent(), "onProjectionResult")
    }

    @ActivityCallback
    private fun onProjectionResult(call: PluginCall?, result: ActivityResult) {
        val activeCall = call ?: pendingCall
        pendingCall = null
        if (activeCall == null) return

        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            activeCall.reject("Izin MediaProjection dibatalkan.")
            return
        }

        val manager = projectionManager ?: run {
            activeCall.reject("MediaProjectionManager tidak tersedia.")
            return
        }

        val resultCode = result.resultCode
        val resultData = result.data!!

        try {
            val serviceIntent = Intent(context, AudioCaptureForegroundService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent)
            } else {
                context.startService(serviceIntent)
            }

            mainHandler.postDelayed({
                try {
                    val projection = manager.getMediaProjection(resultCode, resultData)
                    projection.registerCallback(projectionCallback, mainHandler)
                    mediaProjection = projection
                    startCaptureLoop(projection)
                    activeCall.resolve(JSObject().put("status", "capturing"))
                } catch (e: SecurityException) {
                    stopCaptureInternal()
                    activeCall.reject("Akses MediaProjection ditolak sistem: ${e.message}", e)
                } catch (e: Exception) {
                    stopCaptureInternal()
                    activeCall.reject("Gagal memulai loopback: ${e.message}", e)
                }
            }, 300L)
        } catch (e: Exception) {
            stopCaptureInternal()
            activeCall.reject("Gagal memulai service: ${e.message}", e)
        }
    }

    private fun startCaptureLoop(projection: MediaProjection) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return

        val sampleRate = 48000
        val channelConfig = AudioFormat.CHANNEL_IN_STEREO
        val audioFormat = AudioFormat.ENCODING_PCM_16BIT

        val config = AudioPlaybackCaptureConfiguration.Builder(projection)
            .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
            .addMatchingUsage(AudioAttributes.USAGE_GAME)
            .build()

        val minBuf = AudioRecord.getMinBufferSize(sampleRate, channelConfig, audioFormat)
        val bufferSize = maxOf(minBuf, sampleRate / 10 * 4)

        val record = AudioRecord.Builder()
            .setAudioFormat(
                AudioFormat.Builder()
                    .setEncoding(audioFormat)
                    .setSampleRate(sampleRate)
                    .setChannelMask(channelConfig)
                    .build()
            )
            .setBufferSizeInBytes(bufferSize)
            .setAudioPlaybackCaptureConfig(config)
            .build()

        audioRecord = record
        isCapturing.set(true)
        record.startRecording()

        captureThread = Thread({
            val pcmBuffer = ByteArray(8192)
            while (isCapturing.get()) {
                val read = record.read(pcmBuffer, 0, pcmBuffer.size)
                if (read < 0) {
                    isCapturing.set(false)
                    break
                }
                if (read > 0) {
                    val b64 = Base64.encodeToString(pcmBuffer, 0, read, Base64.NO_WRAP)
                    val payload = JSObject()
                        .put("pcmBase64", b64)
                        .put("sampleRate", sampleRate)
                        .put("channels", 2)
                    notifyListeners("pcmChunk", payload)
                }
            }
        }, "BintoroAudioCaptureThread").apply { start() }
    }

    @PluginMethod
    fun stopSystemLoopback(call: PluginCall) {
        stopCaptureInternal()
        call.resolve(JSObject().put("status", "stopped"))
    }

    private fun stopCaptureInternal() {
        isCapturing.set(false)
        mainHandler.removeCallbacksAndMessages(null)
        try {
            captureThread?.join(300)
        } catch (_: InterruptedException) {}
        captureThread = null

        try {
            audioRecord?.stop()
            audioRecord?.release()
        } catch (_: Exception) {}
        audioRecord = null

        try {
            mediaProjection?.unregisterCallback(projectionCallback)
            mediaProjection?.stop()
        } catch (_: Exception) {}
        mediaProjection = null

        stopServiceInternal()
    }

    private fun stopServiceInternal() {
        try {
            context.stopService(Intent(context, AudioCaptureForegroundService::class.java))
        } catch (_: Exception) {}
    }

    override fun handleOnDestroy() {
        stopCaptureInternal()
        super.handleOnDestroy()
    }
}
