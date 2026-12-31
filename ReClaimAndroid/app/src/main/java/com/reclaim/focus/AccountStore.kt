package com.reclaim.focus

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/**
 * Local encrypted-password student account store.
 * Each student keeps their own XP, study history, urges resisted, and active session.
 */
object AccountStore {
    private const val PREFS = "reclaim_accounts_prefs"
    private const val KEY_ACCOUNTS = "accounts_json"
    private const val KEY_CURRENT = "current_user_key"
    private const val KEY_END_MS = "active_end_ms"
    private const val KEY_SESSION_TITLE = "active_session_title"
    private const val KEY_BLOCKED_COUNT = "blocked_count"

    val DEFAULT_BLOCKED_PACKAGES = setOf(
        "com.instagram.android",
        "com.whatsapp",
        "com.facebook.katana",
        "com.snapchat.android",
        "com.reddit.frontpage",
        "com.twitter.android",
        "com.discord",
        "com.zhiliaoapp.musically",
        "com.pubg.imobile",
        "com.dts.freefireth",
    )

    val STUDY_ALLOWED_PACKAGES = setOf(
        "org.khanacademy.android",
        "xyz.penpencil.physicswala",
        "in.gov.ncert.epathshala",
        "com.google.android.apps.docs",
        "com.android.chrome",
    )

    private fun hashPassword(password: String, saltHex: String? = null): Pair<String, String> {
        val salt = if (saltHex != null) {
            hexToBytes(saltHex)
        } else {
            ByteArray(16).also { SecureRandom().nextBytes(it) }
        }
        val spec = PBEKeySpec(password.toCharArray(), salt, 60_000, 256)
        val hash = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        return bytesToHex(salt) to bytesToHex(hash)
    }

    private fun bytesToHex(bytes: ByteArray): String = bytes.joinToString("") { "%02x".format(it) }

    private fun hexToBytes(hex: String): ByteArray =
        ByteArray(hex.length / 2) { hex.substring(it * 2, it * 2 + 2).toInt(16).toByte() }

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun loadAccounts(ctx: Context): JSONObject {
        val raw = prefs(ctx).getString(KEY_ACCOUNTS, "{}") ?: "{}"
        return runCatching { JSONObject(raw) }.getOrDefault(JSONObject())
    }

    fun register(
        ctx: Context,
        name: String,
        username: String,
        email: String,
        dob: String,
        studentClass: String,
        goal: String,
        password: String
    ): Result<JSONObject> {
        val cleanUser = username.trim().lowercase().replace(" ", "")
        val cleanEmail = email.trim().lowercase()
        val accounts = loadAccounts(ctx)
        if (accounts.has(cleanEmail)) {
            return Result.failure(IllegalArgumentException("Email already registered."))
        }
        val (salt, hash) = hashPassword(password)
        val user = JSONObject().apply {
            put("name", name.trim())
            put("username", cleanUser)
            put("email", cleanEmail)
            put("dob", dob.trim())
            put("studentClass", studentClass.trim())
            put("goal", goal.trim())
            put("salt", salt)
            put("hash", hash)
            put("xp", 0)
            put("urgesResisted", 0)
            put("history", JSONArray())
        }
        accounts.put(cleanEmail, user)
        prefs(ctx).edit()
            .putString(KEY_ACCOUNTS, accounts.toString())
            .putString(KEY_CURRENT, cleanEmail)
            .apply()
        return Result.success(user)
    }

    fun signIn(ctx: Context, identifier: String, password: String): Result<JSONObject> {
        val id = identifier.trim().lowercase()
        val accounts = loadAccounts(ctx)
        var foundKey: String? = if (accounts.has(id)) id else null
        if (foundKey == null) {
            accounts.keys().forEach { k ->
                if (accounts.getJSONObject(k).optString("username") == id) foundKey = k
            }
        }
        val key = foundKey ?: return Result.failure(IllegalArgumentException("Account not found."))
        val user = accounts.getJSONObject(key)
        val (_, candidate) = hashPassword(password, user.optString("salt"))
        if (candidate != user.optString("hash")) {
            return Result.failure(IllegalArgumentException("Incorrect password."))
        }
        prefs(ctx).edit().putString(KEY_CURRENT, key).apply()
        return Result.success(user)
    }

    fun currentUser(ctx: Context): JSONObject? {
        val key = prefs(ctx).getString(KEY_CURRENT, null) ?: return null
        val accounts = loadAccounts(ctx)
        return if (accounts.has(key)) accounts.getJSONObject(key) else null
    }

    fun signOut(ctx: Context) {
        prefs(ctx).edit().remove(KEY_CURRENT).apply()
    }

    fun addXp(ctx: Context, amount: Int, urgeBeat: Boolean = false) {
        val key = prefs(ctx).getString(KEY_CURRENT, null) ?: return
        val accounts = loadAccounts(ctx)
        if (!accounts.has(key)) return
        val user = accounts.getJSONObject(key)
        user.put("xp", user.optInt("xp", 0) + amount)
        if (urgeBeat) user.put("urgesResisted", user.optInt("urgesResisted", 0) + 1)
        accounts.put(key, user)
        prefs(ctx).edit().putString(KEY_ACCOUNTS, accounts.toString()).apply()
    }

    fun startSession(ctx: Context, title: String, durationMinutes: Int) {
        val endMs = System.currentTimeMillis() + durationMinutes * 60_000L
        prefs(ctx).edit()
            .putString(KEY_SESSION_TITLE, title)
            .putLong(KEY_END_MS, endMs)
            .apply()
    }

    fun clearSession(ctx: Context) {
        prefs(ctx).edit().remove(KEY_END_MS).remove(KEY_SESSION_TITLE).apply()
    }

    fun isSessionActive(ctx: Context): Boolean =
        prefs(ctx).getLong(KEY_END_MS, 0L) > System.currentTimeMillis()

    fun remainingMs(ctx: Context): Long =
        (prefs(ctx).getLong(KEY_END_MS, 0L) - System.currentTimeMillis()).coerceAtLeast(0L)

    fun sessionTitle(ctx: Context): String =
        prefs(ctx).getString(KEY_SESSION_TITLE, "Focus Session") ?: "Focus Session"

    fun incrementBlocked(ctx: Context) {
        val next = prefs(ctx).getInt(KEY_BLOCKED_COUNT, 0) + 1
        prefs(ctx).edit().putInt(KEY_BLOCKED_COUNT, next).apply()
    }

    fun blockedCount(ctx: Context): Int = prefs(ctx).getInt(KEY_BLOCKED_COUNT, 0)
}
