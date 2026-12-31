package com.reclaim.focus

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

/**
 * Monitors foreground app launches strictly while a ReClaim focus session is active.
 * Never reads screen text (`canRetrieveWindowContent="false"`).
 * Educational apps & Chrome stay open; distracting social media and games are redirected.
 */
class FocusGuardService : AccessibilityService() {

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        if (!AccountStore.isSessionActive(this)) return

        val pkg = event.packageName?.toString() ?: return
        if (pkg == packageName || pkg in AccountStore.STUDY_ALLOWED_PACKAGES) return

        if (pkg in AccountStore.DEFAULT_BLOCKED_PACKAGES) {
            AccountStore.incrementBlocked(this)
            val blockIntent = Intent(this, BlockedOverlayActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                putExtra("blocked_pkg", pkg)
            }
            startActivity(blockIntent)
        }
    }

    override fun onInterrupt() {
        // No-op
    }
}
