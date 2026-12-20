package com.nutrisync.healthsync

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.aggregate.AggregateMetric
import androidx.health.connect.client.aggregate.AggregationResult
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.roundToInt

/** Reads one day of totals from Health Connect, in the shape the backend's /api/fitness/ingest expects. */
class HealthReader(context: Context) {

    private val client = HealthConnectClient.getOrCreate(context)

    suspend fun grantedPermissions(): Set<String> =
        client.permissionController.getGrantedPermissions()

    /** Totals for one local calendar day. A data type without permission is skipped, the rest still syncs. */
    suspend fun readDay(day: LocalDate): JSONObject {
        val zone = ZoneId.systemDefault()
        val start = day.atStartOfDay(zone).toInstant()
        val end = day.plusDays(1).atStartOfDay(zone).toInstant()
        val dayRange = TimeRangeFilter.between(start, end)

        val activity = aggregate(
            dayRange,
            StepsRecord.COUNT_TOTAL,
            TotalCaloriesBurnedRecord.ENERGY_TOTAL,
            DistanceRecord.DISTANCE_TOTAL,
            ExerciseSessionRecord.EXERCISE_DURATION_TOTAL,
        )
        val heart = aggregate(dayRange, HeartRateRecord.BPM_AVG, HeartRateRecord.BPM_MAX, HeartRateRecord.BPM_MIN)
        // Last night's sleep: previous day 18:00 to this day 18:00 (same window the backend used for Google Fit).
        val sleepRange = TimeRangeFilter.between(start.minusSeconds(6 * 3600), start.plusSeconds(18 * 3600))
        val sleep = aggregate(sleepRange, SleepSessionRecord.SLEEP_DURATION_TOTAL)

        val (activities, runningMinutes) = exerciseMinutes(dayRange)
        val weightKg = latestWeight(start, end)

        val extras = JSONObject()
        val exerciseMinutes = activity?.get(ExerciseSessionRecord.EXERCISE_DURATION_TOTAL)?.toMinutes()
        exerciseMinutes?.let { extras.put("move_minutes", it) }
        heart?.get(HeartRateRecord.BPM_AVG)?.let { extras.put("hr_avg", it) }
        heart?.get(HeartRateRecord.BPM_MAX)?.let { extras.put("hr_max", it) }
        heart?.get(HeartRateRecord.BPM_MIN)?.let { extras.put("hr_min", it) }
        sleep?.get(SleepSessionRecord.SLEEP_DURATION_TOTAL)?.let { extras.put("sleep_minutes", it.toMinutes()) }
        weightKg?.let { extras.put("weight_kg", (it * 10).roundToInt() / 10.0) }
        if (activities.length() > 0) extras.put("activities", activities)

        return JSONObject().apply {
            put("date", day.toString())
            put("steps", activity?.get(StepsRecord.COUNT_TOTAL) ?: 0L)
            put("calories_burned", round1(activity?.get(TotalCaloriesBurnedRecord.ENERGY_TOTAL)?.inKilocalories ?: 0.0))
            put("running_minutes", round1(runningMinutes))
            activity?.get(DistanceRecord.DISTANCE_TOTAL)?.let { put("distance_km", (it.inKilometers * 100).roundToInt() / 100.0) }
            exerciseMinutes?.let { put("active_minutes", it) }
            put("extras", extras)
        }
    }

    private suspend fun aggregate(range: TimeRangeFilter, vararg metrics: AggregateMetric<*>): AggregationResult? =
        try {
            client.aggregate(AggregateRequest(metrics = metrics.toSet(), timeRangeFilter = range))
        } catch (e: SecurityException) {
            null // permission for this data type not granted
        }

    /** Minutes per exercise type for the day, plus running minutes on their own. */
    private suspend fun exerciseMinutes(range: TimeRangeFilter): Pair<JSONObject, Double> {
        val perType = mutableMapOf<String, Double>()
        var running = 0.0
        try {
            val sessions = client.readRecords(ReadRecordsRequest(ExerciseSessionRecord::class, timeRangeFilter = range)).records
            for (s in sessions) {
                val minutes = (s.endTime.toEpochMilli() - s.startTime.toEpochMilli()) / 60000.0
                val name = EXERCISE_NAMES[s.exerciseType] ?: "Other activity"
                perType[name] = (perType[name] ?: 0.0) + minutes
                if (s.exerciseType == ExerciseSessionRecord.EXERCISE_TYPE_RUNNING) running += minutes
            }
        } catch (e: SecurityException) {
            // no exercise permission
        }
        val json = JSONObject()
        perType.filterValues { it >= 1 }.forEach { (k, v) -> json.put(k, round1(v)) }
        return json to running
    }

    private suspend fun latestWeight(start: Instant, end: Instant): Double? = try {
        client.readRecords(ReadRecordsRequest(WeightRecord::class, timeRangeFilter = TimeRangeFilter.between(start, end)))
            .records.maxByOrNull { it.time }?.weight?.inKilograms
    } catch (e: SecurityException) {
        null
    }

    companion object {
        val PERMISSIONS = setOf(
            HealthPermission.getReadPermission(StepsRecord::class),
            HealthPermission.getReadPermission(DistanceRecord::class),
            HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class),
            HealthPermission.getReadPermission(HeartRateRecord::class),
            HealthPermission.getReadPermission(SleepSessionRecord::class),
            HealthPermission.getReadPermission(WeightRecord::class),
            HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        )
        const val BACKGROUND_PERMISSION = HealthPermission.PERMISSION_READ_HEALTH_DATA_IN_BACKGROUND

        private val EXERCISE_NAMES = mapOf(
            ExerciseSessionRecord.EXERCISE_TYPE_WALKING to "Walking",
            ExerciseSessionRecord.EXERCISE_TYPE_RUNNING to "Running",
            ExerciseSessionRecord.EXERCISE_TYPE_BIKING to "Cycling",
            ExerciseSessionRecord.EXERCISE_TYPE_BADMINTON to "Badminton",
            ExerciseSessionRecord.EXERCISE_TYPE_BASKETBALL to "Basketball",
            ExerciseSessionRecord.EXERCISE_TYPE_SOCCER to "Football",
            ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING to "Strength training",
            ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING to "Strength training",
            ExerciseSessionRecord.EXERCISE_TYPE_YOGA to "Yoga",
        )

        private fun round1(v: Double) = (v * 10).roundToInt() / 10.0
    }
}
