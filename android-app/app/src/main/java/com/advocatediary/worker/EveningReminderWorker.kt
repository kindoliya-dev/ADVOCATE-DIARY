package com.advocatediary.worker

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.advocatediary.MainActivity
import com.advocatediary.R
import com.advocatediary.data.local.AdvocateDatabase
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.util.concurrent.TimeUnit

class EveningReminderWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val dao = AdvocateDatabase.getInstance(applicationContext).advocateDao()
        val tomorrowIso = LocalDate.now().plusDays(1).toString()
        val tomorrowCases = dao.getCasesForDateOnce(tomorrowIso)

        if (tomorrowCases.isEmpty()) return Result.success()

        val summaryLines = tomorrowCases.take(5).joinToString("\n") {
            "• ${it.caseTitle} (${it.courtName})"
        }
        val extraCount = (tomorrowCases.size - 5).coerceAtLeast(0)
        val body = if (extraCount > 0) {
            "$summaryLines\n+ $extraCount more scheduled tomorrow"
        } else {
            summaryLines
        }

        showNotification(
            title = "Tomorrow's Cause List (${tomorrowCases.size} Hearings)",
            body = body
        )
        return Result.success()
    }

    private fun showNotification(title: String, body: String) {
        val manager = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE)
            as NotificationManager
        val channelId = "daily_cause_list_channel"

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Evening Cause List Reminders",
                NotificationManager.IMPORTANCE_HIGH
            )
            manager.createNotificationChannel(channel)
        }

        val intent = Intent(applicationContext, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            applicationContext,
            1001,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(applicationContext, channelId)
            .setSmallIcon(R.drawable.ic_gavel)
            .setContentTitle(title)
            .setContentText("Tap to review tomorrow's court schedule.")
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()

        manager.notify(7001, notification)
    }

    companion object {
        private const val WORK_NAME = "AdvocateEveningCauseListReminder"

        fun scheduleDailyAt7Pm(context: Context) {
            val now = LocalDateTime.now()
            var nextRun = LocalDateTime.of(now.toLocalDate(), LocalTime.of(19, 0))
            if (!nextRun.isAfter(now)) {
                nextRun = nextRun.plusDays(1)
            }
            val initialDelay = Duration.between(now, nextRun).toMinutes()

            val request = PeriodicWorkRequestBuilder<EveningReminderWorker>(24, TimeUnit.HOURS)
                .setInitialDelay(initialDelay, TimeUnit.MINUTES)
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.UPDATE,
                request
            )
        }
    }
}
