package com.bintoro.audio

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {

    private var permissionPromptedInSession = false

    private val runtimePermissionsLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { results ->
            val granted = results.values.all { it }
            val detailJson = results.entries.joinToString(
                prefix = "{",
                postfix = "}"
            ) { (k, v) -> "\"$k\":$v" }

            val jsCall = """
                window.dispatchEvent(new CustomEvent('bintoro:runtime-permissions', {
                    detail: { granted: $granted, permissions: $detailJson }
                }));
            """.trimIndent()
            bridge?.webView?.post {
                bridge?.webView?.evaluateJavascript(jsCall, null)
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(BintoroAudioCapturePlugin::class.java)
        super.onCreate(savedInstanceState)
    }

    override fun onResume() {
        super.onResume()
        if (!permissionPromptedInSession) {
            permissionPromptedInSession = true
            requestAudioRuntimePermissionsIfNeeded()
        }
    }

    private fun requestAudioRuntimePermissionsIfNeeded() {
        val needed = mutableListOf<String>()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                needed.add(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            needed.add(Manifest.permission.RECORD_AUDIO)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_CONNECT)
                != PackageManager.PERMISSION_GRANTED
            ) {
                needed.add(Manifest.permission.BLUETOOTH_CONNECT)
            }
        }

        if (needed.isNotEmpty()) {
            runtimePermissionsLauncher.launch(needed.toTypedArray())
        }
    }
}
