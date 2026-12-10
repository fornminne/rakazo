package com.rakazo.phonebridge

import android.os.Build
import android.os.BatteryManager
import android.content.Context
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PhoneBridgeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("RakazoPhoneBridge")
    AsyncFunction("getDiagnostics") {
      val context = requireNotNull(appContext.reactContext)
      val battery = context.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
      val level = battery?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
      mapOf(
        "model" to Build.MODEL,
        "manufacturer" to Build.MANUFACTURER,
        "androidVersion" to Build.VERSION.RELEASE,
        "batteryPercent" to level?.takeIf { it in 0..100 },
        "bluetoothSupported" to context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH),
        "bleSupported" to context.packageManager.hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)
      )
    }
  }
}
