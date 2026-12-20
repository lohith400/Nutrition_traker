package com.nutrisync.healthsync

import android.content.Context

/** Backend address and access key, kept in this app's private storage on the phone. */
class Settings(context: Context) {
    private val prefs = context.getSharedPreferences("healthsync", Context.MODE_PRIVATE)

    var backendUrl: String
        get() = prefs.getString("backend_url", "") ?: ""
        set(v) = prefs.edit().putString("backend_url", withScheme(v.trim().trimEnd('/'))).apply()

    /** Same value as ACCESS_KEY on the server; empty if the server has none. */
    var accessKey: String
        get() = prefs.getString("access_key", "") ?: ""
        set(v) = prefs.edit().putString("access_key", v.trim()).apply()

    var lastResult: String
        get() = prefs.getString("last_result", "Not synced yet") ?: ""
        set(v) = prefs.edit().putString("last_result", v).apply()

    /** "192.168.1.5:8000" -> "http://192.168.1.5:8000"; addresses that already have http(s):// are kept. */
    private fun withScheme(url: String): String =
        if (url.isEmpty() || url.startsWith("http://") || url.startsWith("https://")) url else "http://$url"
}
