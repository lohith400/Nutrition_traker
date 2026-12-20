package com.nutrisync.healthsync

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/** POSTs days to the backend's /api/fitness/ingest. Returns the HTTP status code. */
object Uploader {
    fun send(settings: Settings, days: JSONArray): Int {
        val conn = URL("${settings.backendUrl}/api/fitness/ingest").openConnection() as HttpURLConnection
        try {
            conn.requestMethod = "POST"
            conn.connectTimeout = 30_000 // a free-tier server can take a while to wake up
            conn.readTimeout = 60_000
            conn.doOutput = true
            conn.setRequestProperty("Content-Type", "application/json")
            if (settings.accessKey.isNotEmpty()) conn.setRequestProperty("X-Access-Key", settings.accessKey)
            conn.outputStream.use { it.write(JSONObject().put("days", days).toString().toByteArray()) }
            return conn.responseCode
        } finally {
            conn.disconnect()
        }
    }
}
