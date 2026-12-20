package com.nutrisync.healthsync

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.concurrent.TimeUnit

/** Reads the last few days from Health Connect and sends them to the backend. */
class SyncWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val outcome = syncNow(applicationContext, DAYS_PER_SYNC)
        return if (outcome.startsWith("Synced") || outcome.startsWith("Set ")) Result.success() else Result.retry()
    }

    companion object {
        private const val WORK_NAME = "healthsync-periodic"
        private const val DAYS_PER_SYNC = 3L // today + 2 days back, so late phone syncs are picked up

        /** Runs one sync and returns a line for the screen; also saved as the last result. */
        suspend fun syncNow(context: Context, days: Long): String {
            val settings = Settings(context)
            if (settings.backendUrl.isEmpty()) return "Set the backend URL first."
            val time = LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM HH:mm"))
            val result = try {
                val reader = HealthReader(context)
                val today = LocalDate.now()
                val payload = JSONArray()
                for (i in days - 1 downTo 0) payload.put(reader.readDay(today.minusDays(i)))
                val code = withContext(Dispatchers.IO) { Uploader.send(settings, payload) }
                when (code) {
                    200 -> "Synced $days days at $time"
                    401 -> "Access key rejected ($time). Check it matches ACCESS_KEY on the server."
                    else -> "Server answered $code at $time"
                }
            } catch (e: Exception) {
                "Sync failed at $time: ${e.message ?: e.javaClass.simpleName}"
            }
            settings.lastResult = result
            return result
        }

        fun schedule(context: Context) {
            val request = PeriodicWorkRequestBuilder<SyncWorker>(1, TimeUnit.HOURS)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            WorkManager.getInstance(context)
                .enqueueUniquePeriodicWork(WORK_NAME, ExistingPeriodicWorkPolicy.UPDATE, request)
        }
    }
}
