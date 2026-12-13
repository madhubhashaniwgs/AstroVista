package com.astrovista

import android.os.Handler
import android.os.Looper
import androidx.core.view.WindowCompat
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

/**
 * Lets JS control the Android status-bar icon appearance
 * (WindowInsetsControllerCompat.isAppearanceLightStatusBars) and disables
 * the Android 15+ enforced contrast scrim, which RN's StatusBar does not
 * drive reliably under edge-to-edge (targetSdk 35+).
 */
class SystemUiModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  private val mainHandler = Handler(Looper.getMainLooper())

  override fun getName(): String = "SystemUi"

  @ReactMethod
  fun setLightStatusBarIcons(enabled: Boolean) {
    applyToWindow(enabled, attempt = 0)
  }

  private fun applyToWindow(enabled: Boolean, attempt: Int) {
    UiThreadUtil.runOnUiThread {
      val activity = reactApplicationContext.currentActivity
      if (activity == null) {
        // Activity may not be attached yet on cold start — retry briefly
        // rather than silently dropping the theme's icon appearance.
        if (attempt < 20) {
          mainHandler.postDelayed({ applyToWindow(enabled, attempt + 1) }, 50)
        }
        return@runOnUiThread
      }
      val window = activity.window
      WindowCompat.getInsetsController(window, window.decorView)
        .isAppearanceLightStatusBars = enabled
      // Remove the system-drawn translucent scrim behind the status bar so
      // the header background shows through cleanly in both themes.
      if (android.os.Build.VERSION.SDK_INT >= 29) {
        window.isStatusBarContrastEnforced = false
      }
      if (android.os.Build.VERSION.SDK_INT >= 35) {
        window.isNavigationBarContrastEnforced = false
      }
    }
  }
}
