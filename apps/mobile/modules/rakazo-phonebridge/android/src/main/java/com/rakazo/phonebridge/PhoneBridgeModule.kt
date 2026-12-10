package com.rakazo.phonebridge

import android.Manifest
import android.bluetooth.BluetoothManager
import android.os.Build
import android.os.BatteryManager
import android.os.SystemClock
import android.content.Context
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PhoneBridgeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("RakazoPhoneBridge")
    AsyncFunction("getDiagnostics") {
      val context = appContext.reactContext ?: return@AsyncFunction mapOf("status" to "unavailable")
      val battery = context.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
      val level = battery?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
      val packageInfo = if (Build.VERSION.SDK_INT >= 33) {
        context.packageManager.getPackageInfo(context.packageName, PackageManager.PackageInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        context.packageManager.getPackageInfo(context.packageName, 0)
      }
      mapOf(
        "model" to Build.MODEL,
        "manufacturer" to Build.MANUFACTURER,
        "androidVersion" to Build.VERSION.RELEASE,
        "batteryPercent" to level?.takeIf { it in 0..100 },
        "bluetoothSupported" to context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH),
        "bleSupported" to context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE),
        "sdk" to Build.VERSION.SDK_INT,
        "uptimeSeconds" to SystemClock.elapsedRealtime() / 1000,
        "appVersion" to packageInfo.versionName
      )
    }
    AsyncFunction("getBluetoothStatus") {
      val context = appContext.reactContext ?: return@AsyncFunction mapOf("status" to "unavailable")
      val supported = context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH)
      val ble = context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)
      if (!supported) {
        mapOf("status" to "unavailable", "bluetoothSupported" to false, "bleSupported" to ble)
      } else if (Build.VERSION.SDK_INT >= 31 && context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
        mapOf("status" to "permission_required")
      } else {
        try {
          val adapter = (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter
          if (adapter == null) mapOf("status" to "unavailable")
          else mapOf("status" to "ok", "bluetoothSupported" to supported, "bleSupported" to ble, "bluetoothEnabled" to adapter.isEnabled)
        } catch (_: SecurityException) {
          mapOf("status" to "permission_required")
        }
      }
    }
  }
}
