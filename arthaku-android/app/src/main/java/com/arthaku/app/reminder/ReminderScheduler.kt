package com.arthaku.app.reminder

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.arthaku.app.data.local.ArthakuDatabase
import com.arthaku.app.data.local.entity.MonthlyPlanEntity
import com.arthaku.app.data.repository.ArthakuRepository
import com.arthaku.app.util.RupiahFormatter
import java.util.Calendar
import java.util.Locale
import java.util.concurrent.TimeUnit

object ReminderScheduler {
    const val ACTION_MONTHLY_DCA = "com.arthaku.app.ACTION_MONTHLY_DCA"
    const val ACTION_FOLLOW_UP = "com.arthaku.app.ACTION_FOLLOW_UP"
    const val ACTION_PRICE_UPDATE = "com.arthaku.app.ACTION_PRICE_UPDATE"

    private const val REQ_MONTHLY_DCA = 1001
    private const val REQ_FOLLOW_UP = 1002
    private const val REQ_PRICE_UPDATE = 1003
    private const val WORK_NAME_BACKUP_CHECK = "arthaku_dca_periodic_check"

    fun canScheduleExactAlarms(context: Context): Boolean {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            alarmManager.canScheduleExactAlarms()
        } else {
            true
        }
    }

    fun scheduleAll(context: Context, plan: MonthlyPlanEntity) {
        NotificationHelper.ensureChannel(context)
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        if (plan.reminderEnabled) {
            val dcaTime = nextTriggerMillis(
                dayOfMonth = plan.purchaseDayOfMonth,
                hour = plan.reminderHour,
                minute = plan.reminderMinute
            )
            scheduleAlarm(alarmManager, context, ACTION_MONTHLY_DCA, REQ_MONTHLY_DCA, dcaTime)
        } else {
            cancelAlarm(alarmManager, context, ACTION_MONTHLY_DCA, REQ_MONTHLY_DCA)
        }

        if (plan.followUpReminderEnabled) {
            val followUpDay = (plan.purchaseDayOfMonth + 2).coerceAtMost(28)
            val followTime = nextTriggerMillis(
                dayOfMonth = followUpDay,
                hour = plan.reminderHour,
                minute = plan.reminderMinute
            )
            scheduleAlarm(alarmManager, context, ACTION_FOLLOW_UP, REQ_FOLLOW_UP, followTime)
        } else {
            cancelAlarm(alarmManager, context, ACTION_FOLLOW_UP, REQ_FOLLOW_UP)
        }

        if (plan.priceUpdateReminderEnabled) {
            val priceUpdateDay = 28
            val priceTime = nextTriggerMillis(
                dayOfMonth = priceUpdateDay,
                hour = 19,
                minute = 0
            )
            scheduleAlarm(alarmManager, context, ACTION_PRICE_UPDATE, REQ_PRICE_UPDATE, priceTime)
        } else {
            cancelAlarm(alarmManager, context, ACTION_PRICE_UPDATE, REQ_PRICE_UPDATE)
        }

        val workRequest = PeriodicWorkRequestBuilder<DcaReminderWorker>(1, TimeUnit.DAYS).build()
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
            WORK_NAME_BACKUP_CHECK,
            ExistingPeriodicWorkPolicy.KEEP,
            workRequest
        )

        if (plan.autoSyncMarketPriceWeekly) {
            val priceSyncRequest = PeriodicWorkRequestBuilder<WeeklyPriceSyncWorker>(7, TimeUnit.DAYS).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME_WEEKLY_PRICE_SYNC,
                ExistingPeriodicWorkPolicy.KEEP,
                priceSyncRequest
            )
        } else {
            WorkManager.getInstance(context).cancelUniqueWork(WORK_NAME_WEEKLY_PRICE_SYNC)
        }
    }

    private const val WORK_NAME_WEEKLY_PRICE_SYNC = "arthaku_weekly_price_sync"

    private fun scheduleAlarm(
        alarmManager: AlarmManager,
        context: Context,
        action: String,
        requestCode: Int,
        triggerAtMillis: Long
    ) {
        val pendingIntent = buildPendingIntent(context, action, requestCode)
        if (canScheduleExactAlarms(context)) {
            alarmManager.setExactAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerAtMillis,
                pendingIntent
            )
        } else {
            alarmManager.setAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                triggerAtMillis,
                pendingIntent
            )
        }
    }

    private fun cancelAlarm(
        alarmManager: AlarmManager,
        context: Context,
        action: String,
        requestCode: Int
    ) {
        alarmManager.cancel(buildPendingIntent(context, action, requestCode))
    }

    private fun buildPendingIntent(context: Context, action: String, requestCode: Int): PendingIntent {
        val intent = Intent(context, ReminderReceiver::class.java).apply {
            this.action = action
        }
        return PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun nextTriggerMillis(
        dayOfMonth: Int,
        hour: Int,
        minute: Int,
        nowMillis: Long = System.currentTimeMillis()
    ): Long {
        val safeDay = dayOfMonth.coerceIn(1, 28)
        val cal = Calendar.getInstance(Locale("id", "ID")).apply {
            timeInMillis = nowMillis
            set(Calendar.DAY_OF_MONTH, safeDay)
            set(Calendar.HOUR_OF_DAY, hour.coerceIn(0, 23))
            set(Calendar.MINUTE, minute.coerceIn(0, 59))
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        if (cal.timeInMillis <= nowMillis + 15_000L) {
            cal.add(Calendar.MONTH, 1)
            cal.set(Calendar.DAY_OF_MONTH, safeDay)
        }
        return cal.timeInMillis
    }
}

class DcaReminderWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        val db = ArthakuDatabase.getInstance(applicationContext)
        val plan = db.monthlyPlanDao().getPlanOnce() ?: MonthlyPlanEntity()
        ReminderScheduler.scheduleAll(applicationContext, plan)

        // Cek apakah hari ini tanggal pengingat susulan dan masih ada pos yang belum dicentang
        val today = Calendar.getInstance(Locale("id", "ID"))
        val day = today.get(Calendar.DAY_OF_MONTH)
        val followDay = (plan.purchaseDayOfMonth + 2).coerceAtMost(28)
        if (plan.followUpReminderEnabled && day == followDay) {
            val assets = db.assetDao().getAllAssetsOnce()
            val ym = ArthakuRepository.currentYearMonthKey()
            val checkedCount = assets.count { asset ->
                db.monthlyCheckDao().getCheck(ym, asset.id)?.isChecked == true
            }
            if (checkedCount < assets.size) {
                NotificationHelper.showReminderNotification(
                    context = applicationContext,
                    notificationId = 2002,
                    title = "Checklist DCA Bulan Ini Belum Lengkap",
                    message = "Baru $checkedCount dari ${assets.size} pos yang dicatat bulan ini. Yuk lanjutkan rencana ${RupiahFormatter.format(plan.monthlyAmountIdr)}!"
                )
            }
        }
        return Result.success()
    }
}

class WeeklyPriceSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {
    override suspend fun doWork(): Result {
        val db = ArthakuDatabase.getInstance(applicationContext)
        val repo = ArthakuRepository(db)
        val plan = repo.getPlanOnce()
        if (!plan.autoSyncMarketPriceWeekly) return Result.success()

        repo.syncWeeklyMarketPrices()
        return Result.success()
    }
}
