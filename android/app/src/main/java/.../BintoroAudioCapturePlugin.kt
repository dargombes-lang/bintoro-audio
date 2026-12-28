package com.bintoro.audio

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.util.Base64
import android.util.Log
import androidx.activity.result.ActivityResult
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.util.concurrent.atomic.AtomicBoolean

@CapacitorPlugin(name = "BintoroAudioCapture")
class BintoroAudioCapturePlugin : Plugin() {

    companion object {
        private const val TAG = "BintoroAudioCapture"
        const val ACTION_SERVICE_READY = "com.bintoro.audio.ACTION_CAPTURE_SERVICE_READY"
        private const val SERVICE_READY_TIMEOUT_MS = 2500L
    }

    private var projectionManager: MediaProjectionManager? = null
    private var mediaProjection: MediaProjection? = null
    private var audioRecord: AudioRecord? = null
    private val isCapturing = AtomicBoolean(false)
    private var captureThread: Thread? = null

    private var pendingCall: PluginCall? = null
    private var pendingResultCode: Int = Activity.RESULT_CANCELED
    private var pendingResultData: Intent? = null
    private var serviceReadyReceiverRegistered = false
    private var waitingForServiceReady = false

    private val mainHandler = Handler(Looper.getMainLooper())
    private val serviceReadyTimeoutRunnable = Runnable {
        if (waitingForServiceReady) {
            Log.w(TAG, "Timeout menunggu AudioCaptureForegroundService ready, lanjutkan percobaan.")
            completeProjectionStart()
        }
    }

    private val serviceReadyReceiver = object : BroadcastReceiver() {
        override fun onReceive(ctx: Context?, intent: Intent?) {
            if (intent?.action == ACTION_SERVICE_READY && waitingForServiceReady) {
                completeProjectionStart()
            }
        }
    }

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
        if (isCapturing.get() || waitingForServiceReady) {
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

        pendingCall = activeCall
        pendingResultCode = result.resultCode
        pendingResultData = result.data

        try {
            registerServiceReadyReceiver()
            waitingForServiceReady = true

            val serviceIntent = Intent(context, AudioCaptureForegroundService::class.java).apply {
                action = ACTION_SERVICE_READY
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(serviceIntent)
            } else {
                context.startService(serviceIntent)
            }

            mainHandler.removeCallbacks(serviceReadyTimeoutRunnable)
            mainHandler.postDelayed(serviceReadyTimeoutRunnable, SERVICE_READY_TIMEOUT_MS)
        } catch (e: Exception) {
            waitingForServiceReady = false
            unregisterServiceReadyReceiver()
            stopCaptureInternal()
            activeCall.reject("Gagal memulai service: ${e.message}", e)
        }
    }

    private fun completeProjectionStart() {
        val activeCall = pendingCall ?: return
        val resultCode = pendingResultCode
        val resultData = pendingResultData

        waitingForServiceReady = false
        mainHandler.removeCallbacks(serviceReadyTimeoutRunnable)
        unregisterServiceReadyReceiver()

        pendingCall = null
        pendingResultCode = Activity.RESULT_CANCELED
        pendingResultData = null

        val manager = projectionManager ?: run {
            activeCall.reject("MediaProjectionManager tidak tersedia.")
            return
        }
        if (resultCode != Activity.RESULT_OK || resultData == null) {
            activeCall.reject("Data MediaProjection tidak valid.")
            return
        }

        try {
            val projection = manager.getMediaProjection(resultCode, resultData)
                ?: throw IllegalStateException("MediaProjection bernilai null.")
            projection.registerCallback(projectionCallback, mainHandler)
            mediaProjection = projection

            startCaptureLoop(projection)
            notifyListeners("captureStarted", JSObject().put("status", "capturing"))
            activeCall.resolve(JSObject().put("status", "capturing"))
        } catch (e: SecurityException) {
            stopCaptureInternal()
            notifyListeners("captureError", JSObject().put("reason", e.message ?: "security_exception"))
            activeCall.reject("Akses MediaProjection ditolak sistem: ${e.message}", e)
        } catch (e: Exception) {
            stopCaptureInternal()
            notifyListeners("captureError", JSObject().put("reason", e.message ?: "start_failed"))
            activeCall.reject("Gagal memulai loopback: ${e.message}", e)
        }
    }

    private fun startCaptureLoop(projection: MediaProjection) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return

        val sampleRate = 48000
        val channelConfig = AudioFormat.CHANNEL_IN_STEREO
        val audioFormat = AudioFormat.ENCODING_PCM_16BIT

        val configBuilder = AudioPlaybackCaptureConfiguration.Builder(projection)
            .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
            .addMatchingUsage(AudioAttributes.USAGE_GAME)
            .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            try {
                configBuilder.addExcludeUids(intArrayOf(Process.myUid()))
            } catch (e: Exception) {
                Log.w(TAG, "Gagal mengecualikan UID sendiri: ${e.message}")
            }
        }

        val config = configBuilder.build()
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

        if (record.state != AudioRecord.STATE_INITIALIZED) {
            record.release()
            throw IllegalStateException("AudioRecord gagal diinisialisasi untuk AudioPlaybackCapture.")
        }

        audioRecord = record
        isCapturing.set(true)
        record.startRecording()
        Log.i(TAG, "AudioRecord recordingState=${record.recordingState}, bufferSize=$bufferSize")

        captureThread = Thread({
            val pcmBuffer = ByteArray(8192)
            var zeroReadCount = 0
            var chunkCount = 0

            while (isCapturing.get()) {
                val read = record.read(pcmBuffer, 0, pcmBuffer.size)
                if (read < 0) {
                    Log.e(TAG, "AudioRecord.read error code: $read")
                    isCapturing.set(false)
                    mainHandler.post {
                        notifyListeners("captureError", JSObject().put("reason", "record_read_$read"))
                        stopCaptureInternal()
                    }
                    break
                }
                if (read == 0) {
                    zeroReadCount++
                    if (zeroReadCount % 100 == 1) {
                        Log.w(TAG, "AudioRecord.read mengembalikan 0 byte (cek blokir/DRM app sumber).")
                    }
                    try {
                        Thread.sleep(10)
                    } catch (_: InterruptedException) {
                        break
                    }
                    continue
                }
                zeroReadCount = 0
                chunkCount++
                if (chunkCount == 1 || chunkCount % 250 == 0) {
                    Log.d(TAG, "Mengirim pcmChunk #$chunkCount ($read bytes)")
                }

                val b64 = Base64.encodeToString(pcmBuffer, 0, read, Base64.NO_WRAP)
                val payload = JSObject()
                    .put("pcmBase64", b64)
                    .put("sampleRate", sampleRate)
                    .put("channels", 2)
                notifyListeners("pcmChunk", payload)
            }
        }, "BintoroAudioCaptureThread").apply { start() }
    }

    @PluginMethod
    fun stopSystemLoopback(call: PluginCall) {
        stopCaptureInternal()
        call.resolve(JSObject().put("status", "stopped"))
    }

    private fun registerServiceReadyReceiver() {
        if (serviceReadyReceiverRegistered) return
        val filter = IntentFilter(ACTION_SERVICE_READY)
        ContextCompat.registerReceiver(
            context,
            serviceReadyReceiver,
            filter,
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
        serviceReadyReceiverRegistered = true
    }

    private fun unregisterServiceReadyReceiver() {
        if (!serviceReadyReceiverRegistered) return
        try {
            context.unregisterReceiver(serviceReadyReceiver)
        } catch (_: Exception) {
        }
        serviceReadyReceiverRegistered = false
    }

    private fun stopCaptureInternal() {
        waitingForServiceReady = false
        isCapturing.set(false)
        mainHandler.removeCallbacks(serviceReadyTimeoutRunnable)
        unregisterServiceReadyReceiver()

        try {
            captureThread?.join(300)
        } catch (_: InterruptedException) {
        }
        captureThread = null

        try {
            audioRecord?.stop()
            audioRecord?.release()
        } catch (_: Exception) {
        }
        audioRecord = null

        try {
            mediaProjection?.unregisterCallback(projectionCallback)
            mediaProjection?.stop()
        } catch (_: Exception) {
        }
        mediaProjection = null

        pendingCall = null
        pendingResultCode = Activity.RESULT_CANCELED
        pendingResultData = null

        stopServiceInternal()
    }

    private fun stopServiceInternal() {
        try {
            context.stopService(Intent(context, AudioCaptureForegroundService::class.java))
        } catch (_: Exception) {
        }
    }

    override fun handleOnDestroy() {
        stopCaptureInternal()
        super.handleOnDestroy()
    }
}
