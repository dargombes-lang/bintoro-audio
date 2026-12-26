package com.bintoro.audio

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(BintoroAudioCapturePlugin::class.java)
        super.onCreate(savedInstanceState)
    }

    override fun onPause() {
        super.onPause()
        bridge?.webView?.resumeTimers()
    }

    override fun onResume() {
        super.onResume()
        bridge?.webView?.resumeTimers()
    }
}
