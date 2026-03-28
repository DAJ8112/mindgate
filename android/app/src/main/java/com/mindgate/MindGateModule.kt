package com.mindgate

import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.Arguments

class MindGateModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    init {
        MindGateAccessibilityService.reactContext = reactContext
    }

    override fun getName() = "MindGateNative"

    @ReactMethod
    fun updateManagedPackages(packages: ReadableArray) {
        val packageSet = mutableSetOf<String>()
        for (i in 0 until packages.size()) {
            packages.getString(i)?.let { packageSet.add(it) }
        }
        MindGateAccessibilityService.managedPackages = packageSet
    }

    @ReactMethod
    fun setSessionActive(active: Boolean) {
        MindGateAccessibilityService.isSessionActive = active
    }

    @ReactMethod
    fun getInstalledApps(promise: Promise) {
        try {
            val pm = reactApplicationContext.packageManager
            // queryIntentActivities(MAIN/LAUNCHER) alone often omits Play Store apps on Android 11+.
            // QUERY_ALL_PACKAGES + installed list + launch intent = same as "what appears in launcher".
            val installedFlags = PackageManager.GET_META_DATA
            val installed =
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    pm.getInstalledApplications(
                        PackageManager.ApplicationInfoFlags.of(installedFlags.toLong()),
                    )
                } else {
                    @Suppress("DEPRECATION")
                    pm.getInstalledApplications(installedFlags)
                }

            val apps = installed
                .asSequence()
                .filter { app ->
                    if (app.packageName == "com.mindgate") {
                        return@filter false
                    }
                    pm.getLaunchIntentForPackage(app.packageName) != null
                }
                .distinctBy { it.packageName }
                .sortedBy { pm.getApplicationLabel(it).toString().lowercase() }
                .map { app ->
                    Arguments.createMap().apply {
                        putString("packageName", app.packageName)
                        putString("appName", pm.getApplicationLabel(app).toString())
                    }
                }
                .toList()

            val result = Arguments.createArray()
            apps.forEach { result.pushMap(it) }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }

    @ReactMethod
    fun openOverlaySettings() {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:${reactApplicationContext.packageName}"),
        )
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            reactApplicationContext.startActivity(intent)
        } catch (_: Exception) {
            val fallback = Intent(Settings.ACTION_SETTINGS)
            fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            reactApplicationContext.startActivity(fallback)
        }
    }

    @ReactMethod
    fun bringAppToFront(packageName: String) {
        val intent = reactApplicationContext.packageManager
            .getLaunchIntentForPackage(packageName)
        intent?.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
        reactApplicationContext.startActivity(intent)
    }

    @ReactMethod
    fun getPendingIntercept(promise: Promise) {
        val pkg = MindGateAccessibilityService.pendingInterceptedPackage
        if (pkg != null) {
            MindGateAccessibilityService.pendingInterceptedPackage = null
            promise.resolve(pkg)
        } else {
            promise.resolve(null)
        }
    }

    @ReactMethod
    fun addListener(eventName: String) {
        // Required for NativeEventEmitter
    }

    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for NativeEventEmitter
    }
}
