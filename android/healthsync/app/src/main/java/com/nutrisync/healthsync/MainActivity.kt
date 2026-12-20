package com.nutrisync.healthsync

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.text.InputType
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch

/**
 * One screen: backend address + access key, a button to grant Health Connect access,
 * and buttons to sync now. Once access is granted the app also syncs every hour by itself.
 */
class MainActivity : ComponentActivity() {

    private lateinit var settings: Settings
    private lateinit var status: TextView
    private lateinit var requestPermissions: ActivityResultLauncher<Set<String>>

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        settings = Settings(this)
        requestPermissions = registerForActivityResult(
            PermissionController.createRequestPermissionResultContract()
        ) { granted ->
            if (granted.containsAll(HealthReader.PERMISSIONS)) SyncWorker.schedule(this)
            refresh()
        }

        val pad = (16 * resources.displayMetrics.density).toInt()
        val column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(pad, pad * 2, pad, pad)
        }
        fun label(text: String) = TextView(this).apply { this.text = text; textSize = 15f; setPadding(0, pad, 0, 0) }
        fun button(text: String, onClick: () -> Unit) =
            Button(this).apply { this.text = text; setOnClickListener { onClick() } }

        column.addView(TextView(this).apply { text = "NutriSync Health Sync"; textSize = 22f })
        column.addView(label("Backend URL (for example https://your-backend.onrender.com)"))
        val url = EditText(this).apply {
            setText(settings.backendUrl)
            inputType = InputType.TYPE_TEXT_VARIATION_URI
            isSingleLine = true
        }
        column.addView(url)
        column.addView(label("Access key (leave empty if the server has no ACCESS_KEY)"))
        val key = EditText(this).apply {
            setText(settings.accessKey)
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD
            isSingleLine = true
        }
        column.addView(key)
        column.addView(button("Save") {
            settings.backendUrl = url.text.toString()
            settings.accessKey = key.text.toString()
            refresh("Saved.")
        })
        column.addView(button("Allow Health Connect access") { askForAccess() })
        column.addView(button("Sync today now") { sync(3) })
        column.addView(button("Send last 14 days") { sync(14) })
        status = label("")
        column.addView(status)

        setContentView(ScrollView(this).apply { addView(column, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT)) })
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    private fun healthConnectReady(): Boolean =
        HealthConnectClient.getSdkStatus(this) == HealthConnectClient.SDK_AVAILABLE

    private fun askForAccess() {
        if (!healthConnectReady()) {
            // Android 13 and older: Health Connect is a Play Store app that may be missing or outdated.
            startActivity(Intent(Intent.ACTION_VIEW,
                Uri.parse("market://details?id=com.google.android.apps.healthdata")))
            return
        }
        requestPermissions.launch(HealthReader.PERMISSIONS + HealthReader.BACKGROUND_PERMISSION)
    }

    private fun sync(days: Long) {
        if (!healthConnectReady()) return refresh()
        status.text = "Syncing…"
        lifecycleScope.launch { refresh(SyncWorker.syncNow(this@MainActivity, days)) }
    }

    private fun refresh(message: String? = null) {
        if (!healthConnectReady()) {
            status.text = "Health Connect is not available. Tap \"Allow Health Connect access\" to install or update it."
            return
        }
        lifecycleScope.launch {
            val granted = HealthReader(this@MainActivity).grantedPermissions()
            val missing = HealthReader.PERMISSIONS - granted
            val access = when {
                missing.isEmpty() && HealthReader.BACKGROUND_PERMISSION in granted -> "Access: all granted, syncing every hour."
                missing.isEmpty() -> "Access: granted, but background reading is off, so it syncs only when you open this app."
                granted.isEmpty() -> "Access: not granted yet."
                else -> "Access: ${missing.size} data types not granted; those are skipped."
            }
            if (missing.isEmpty()) SyncWorker.schedule(this@MainActivity)
            status.text = listOfNotNull(message, access, "Last sync: ${settings.lastResult}").joinToString("\n\n")
        }
    }
}
