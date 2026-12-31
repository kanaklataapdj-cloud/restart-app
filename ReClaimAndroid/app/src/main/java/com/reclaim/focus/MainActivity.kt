package com.reclaim.focus

import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity

/**
 * ReStart Android Dashboard:
 * - Smart break rewards: 1 hr study earns 10 min break (3 hrs = 3 × 10 min breaks).
 * - Compulsory ₹100 ReStart App unlock fee for early exit (test mode — no personal UPI ID).
 * - Educational apps & Chrome stay open while social media/games are redirected.
 */
class MainActivity : AppCompatActivity() {

    private val handler = Handler(Looper.getMainLooper())
    private lateinit var timerLabel: TextView
    private lateinit var statsLabel: TextView
    private var selectedMinutes = 60

    private val ticker = object : Runnable {
        override fun run() {
            updateStatus()
            handler.postDelayed(this, 1000L)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val user = AccountStore.currentUser(this)
        val userName = user?.optString("name", "Student") ?: "Student"

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(56, 68, 56, 68)
        }

        val heading = TextView(this).apply {
            text = "ReStart · Welcome, $userName"
            textSize = 22f
            setTextColor(0xFFF4F6F8.toInt())
        }
        timerLabel = TextView(this).apply {
            text = "01:00:00"
            textSize = 42f
            setTextColor(0xFF10B981.toInt())
            setPadding(0, 28, 0, 8)
        }
        statsLabel = TextView(this).apply {
            textSize = 14f
            setTextColor(0xFF98A2B3.toInt())
            setPadding(0, 0, 0, 28)
        }

        val btn1h = Button(this).apply {
            text = "1 Hour (earns 1 × 10 min break)"
            setOnClickListener { selectedMinutes = 60; updateStatus() }
        }
        val btn3h = Button(this).apply {
            text = "3 Hours (earns 3 × 10 min breaks)"
            setOnClickListener { selectedMinutes = 180; updateStatus() }
        }
        val startBtn = Button(this).apply {
            text = "Start Strict Focus Lock"
            setOnClickListener {
                AccountStore.startSession(this@MainActivity, "Deep Study", selectedMinutes)
                Toast.makeText(this@MainActivity, "Focus Lock started! Distractions blocked.", Toast.LENGTH_SHORT).show()
                updateStatus()
            }
        }
        val enableGuardBtn = Button(this).apply {
            text = "Enable Accessibility App Guard"
            setOnClickListener {
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            }
        }
        val earlyExitBtn = Button(this).apply {
            text = "Exit Early (Compulsory ₹100 App Fee)"
            setOnClickListener { showCompulsoryExitDialog() }
        }
        val signOutBtn = Button(this).apply {
            text = "Sign Out"
            setOnClickListener {
                AccountStore.signOut(this@MainActivity)
                startActivity(Intent(this@MainActivity, AuthActivity::class.java))
                finish()
            }
        }

        listOf(heading, timerLabel, statsLabel, btn1h, btn3h, startBtn, enableGuardBtn, earlyExitBtn, signOutBtn)
            .forEach { root.addView(it) }
        setContentView(root)
    }

    override fun onResume() {
        super.onResume()
        handler.post(ticker)
    }

    override fun onPause() {
        super.onPause()
        handler.removeCallbacks(ticker)
    }

    private fun updateStatus() {
        val active = AccountStore.isSessionActive(this)
        val user = AccountStore.currentUser(this)
        val xp = user?.optInt("xp", 0) ?: 0
        val blocked = AccountStore.blockedCount(this)

        if (active) {
            val sec = AccountStore.remainingMs(this) / 1000L
            val h = sec / 3600
            val m = (sec % 3600) / 60
            val s = sec % 60
            timerLabel.text = "%02d:%02d:%02d".format(h, m, s)
            statsLabel.text = "LOCK ACTIVE · XP: $xp · Distractions Blocked: $blocked"
        } else {
            val breaks = selectedMinutes / 60
            val h = selectedMinutes / 60
            val m = selectedMinutes % 60
            timerLabel.text = "%02d:%02d:00".format(h, m)
            statsLabel.text = "Reward plan: $breaks × 10 min break · XP: $xp · Blocked: $blocked"
        }
    }

    private fun showCompulsoryExitDialog() {
        if (!AccountStore.isSessionActive(this)) {
            Toast.makeText(this, "No active lock right now.", Toast.LENGTH_SHORT).show()
            return
        }
        AlertDialog.Builder(this)
            .setTitle("Compulsory ₹100 Unlock Fee")
            .setMessage(
                "Payable to: ReStart App — Unlock Fee (never a personal UPI ID).\n\n" +
                    "Finishing your timer is always ₹0. Early exit requires ₹100.\n" +
                    "(Safe test mode — no real money charged in this starter build.)"
            )
            .setPositiveButton("Unlock Early (Test)") { _, _ ->
                AccountStore.clearSession(this)
                updateStatus()
            }
            .setNegativeButton("Keep Studying (₹0)", null)
            .show()
    }
}
