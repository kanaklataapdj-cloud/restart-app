package com.reclaim.focus

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity

/**
 * Full student Sign Up (new users) and Sign In (returning users restore saved data).
 */
class AuthActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // If already signed in, jump directly to dashboard
        if (AccountStore.currentUser(this) != null) {
            startActivity(Intent(this, MainActivity::class.java))
            finish()
            return
        }

        val scroll = ScrollView(this)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(56, 72, 56, 72)
        }

        val title = TextView(this).apply {
            text = "ReStart"
            textSize = 30f
            setTextColor(0xFFF4F6F8.toInt())
        }
        val subtitle = TextView(this).apply {
            text = "Destroy distractions. Free to study — no monthly subscription."
            textSize = 14f
            setTextColor(0xFF98A2B3.toInt())
            setPadding(0, 8, 0, 28)
        }

        val idInput = makeInput("Username or Email")
        val pwInput = makeInput("Password (min 6 chars)", password = true)
        val signInBtn = Button(this).apply { text = "Sign In & Restore My Data" }

        val divider = TextView(this).apply {
            text = "— OR NEW STUDENT SIGN UP —"
            textSize = 12f
            setTextColor(0xFF10B981.toInt())
            setPadding(0, 32, 0, 14)
        }

        val nameInput = makeInput("Full Name")
        val userInput = makeInput("Choose Username")
        val emailInput = makeInput("Email ID")
        val dobInput = makeInput("Date of Birth (DD-MM-YYYY)")
        val classInput = makeInput("Class / Stream (e.g., Class 11 Science)")
        val goalInput = makeInput("Main Study Goal")
        val regPwInput = makeInput("Create Password (min 6 chars)", password = true)
        val regConfirmInput = makeInput("Confirm Password", password = true)
        val signUpBtn = Button(this).apply { text = "Create Free Student Account" }

        signInBtn.setOnClickListener {
            val res = AccountStore.signIn(this, idInput.text.toString(), pwInput.text.toString())
            res.onSuccess {
                startActivity(Intent(this, MainActivity::class.java))
                finish()
            }.onFailure {
                Toast.makeText(this, it.message ?: "Sign in failed", Toast.LENGTH_SHORT).show()
            }
        }

        signUpBtn.setOnClickListener {
            val pw = regPwInput.text.toString()
            val pw2 = regConfirmInput.text.toString()
            if (pw.length < 6) {
                Toast.makeText(this, "Password must be at least 6 characters", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            if (pw != pw2) {
                Toast.makeText(this, "Passwords do not match", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            val res = AccountStore.register(
                this,
                nameInput.text.toString(),
                userInput.text.toString(),
                emailInput.text.toString(),
                dobInput.text.toString(),
                classInput.text.toString(),
                goalInput.text.toString(),
                pw,
            )
            res.onSuccess {
                startActivity(Intent(this, MainActivity::class.java))
                finish()
            }.onFailure {
                Toast.makeText(this, it.message ?: "Sign up failed", Toast.LENGTH_SHORT).show()
            }
        }

        listOf(
            title, subtitle, idInput, pwInput, signInBtn,
            divider, nameInput, userInput, emailInput, dobInput,
            classInput, goalInput, regPwInput, regConfirmInput, signUpBtn,
        ).forEach { root.addView(it) }

        scroll.addView(root)
        setContentView(scroll)
    }

    private fun makeInput(hintText: String, password: Boolean = false): EditText = EditText(this).apply {
        hint = hintText
        setHintTextColor(0xFF667085.toInt())
        setTextColor(0xFFF4F6F8.toInt())
        if (password) {
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD
        }
        setPadding(24, 24, 24, 24)
    }
}
