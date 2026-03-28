package com.mindgate

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import com.facebook.react.bridge.ReactContext
import com.facebook.react.modules.core.DeviceEventManagerModule

class MindGateAccessibilityService : AccessibilityService() {

    companion object {
        var reactContext: ReactContext? = null
        var managedPackages: Set<String> = emptySet()
        var isSessionActive: Boolean = false
        var pendingInterceptedPackage: String? = null
        private var lastInterceptedTime: Long = 0
        private const val INTERCEPT_COOLDOWN_MS = 2000L
    }

    private val handler = Handler(Looper.getMainLooper())

    override fun onServiceConnected() {
        val info = AccessibilityServiceInfo().apply {
            eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
            feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC
            flags = AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS
            notificationTimeout = 100
        }
        serviceInfo = info
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event?.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            val packageName = event.packageName?.toString() ?: return

            if (packageName == "com.mindgate" ||
                packageName == "com.android.systemui" ||
                packageName == "com.android.launcher3" ||
                packageName.startsWith("com.android.launcher") ||
                packageName.startsWith("com.google.android.launcher") ||
                packageName == "com.google.android.dialer" ||
                packageName == "com.google.android.apps.messaging" ||
                packageName == "com.google.android.apps.maps" ||
                packageName == "com.android.settings" ||
                packageName == "com.android.packageinstaller"
            ) {
                return
            }

            val now = System.currentTimeMillis()
            if (managedPackages.contains(packageName) && !isSessionActive &&
                (now - lastInterceptedTime > INTERCEPT_COOLDOWN_MS)) {
                lastInterceptedTime = now
                pendingInterceptedPackage = packageName
                bringMindGateToFront(packageName)

                handler.postDelayed({
                    sendEventToJS(packageName)
                }, 500)
            }
        }
    }

    private fun bringMindGateToFront(interceptedPackage: String) {
        val intent = packageManager.getLaunchIntentForPackage("com.mindgate")
        if (intent != null) {
            intent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT or
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
            intent.putExtra("interceptedPackage", interceptedPackage)
            startActivity(intent)
        }
    }

    private fun sendEventToJS(packageName: String) {
        reactContext?.let { context ->
            try {
                context
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit("onManagedAppLaunched", packageName)
                // Event delivered; avoid duplicate overlay from getPendingIntercept fallback
                if (pendingInterceptedPackage == packageName) {
                    pendingInterceptedPackage = null
                }
            } catch (e: Exception) {
                // React context might not be ready yet — keep pending for getPendingIntercept
            }
        }
    }

    override fun onInterrupt() {}
}
