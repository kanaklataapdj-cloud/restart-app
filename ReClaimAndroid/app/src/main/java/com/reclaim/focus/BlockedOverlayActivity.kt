package com.reclaim.focus

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

/**
 * Shown automatically whenever a blocked distraction app or game is opened during study mode.
 */
class BlockedOverlayActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = android.view.Gravity.CENTER
            setPadding(64, 64, 64, 64)
        }

        val tag = TextView(this).apply {
            text = "DISTRACTION DESTROYED"
            textSize = 12f
            setTextColor(0xFFEF4444.toInt())
        }
        val title = TextView(this).apply {
            text = "Stay locked in. ReStart your time."
            textSize = 24f
            setTextColor(0xFFF4F6F8.toInt())
            setPadding(0, 12, 0, 12)
        }
        val msg = TextView(this).apply {
            text = "This app is blocked while your focus timer is active. Educational apps and study channels remain open."
            textSize = 14f
            setTextColor(0xFF98A2B3.toInt())
            setPadding(0, 0, 0, 32)
        }
        val returnBtn = Button(this).apply {
            text = "Return to Study Session (+25 XP)"
            setOnClickListener {
                AccountStore.addXp(this@BlockedOverlayActivity, 25, urgeBeat = true)
                startActivity(Intent(this@BlockedOverlayActivity, MainActivity::class.java))
                finish()
            }
        }

        listOf(tag, title, msg, returnBtn).forEach { root.addView(it) }
        setContentView(root)
    }
}
