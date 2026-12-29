package com.arthaku.app.reminder

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.arthaku.app.data.local.ArthakuDatabase
import com.arthaku.app.data.local.entity.MonthlyPlanEntity
import com.arthaku.app.data.repository.ArthakuRepository
import com.arthaku.app.util.RupiahFormatter
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        val pendingResult = goAsync()

        CoroutineScope(Dispatchers.IO).launch {
            try {
                val db = ArthakuDatabase.getInstance(context)
                val plan = db.monthlyPlanDao().getPlanOnce() ?: MonthlyPlanEntity()

                when (action) {
                    ReminderScheduler.ACTION_MONTHLY_DCA -> {
                        if (plan.reminderEnabled) {
                            NotificationHelper.showReminderNotification(
                                context = context,
                                notificationId = 2001,
                                title = "Waktunya Nabung Rutin Arthaku",
                                message = "Jadwal DCA bulanan sebesar ${RupiahFormatter.format(plan.monthlyAmountIdr)} sudah tiba. Catat pembelianmu setelah transaksi di Ajaib!"
                            )
                        }
                    }

                    ReminderScheduler.ACTION_FOLLOW_UP -> {
                        if (plan.followUpReminderEnabled) {
                            val assets = db.assetDao().getAllAssetsOnce()
                            val ym = ArthakuRepository.currentYearMonthKey()
                            val checkedCount = assets.count { asset ->
                                db.monthlyCheckDao().getCheck(ym, asset.id)?.isChecked == true
                            }
                            if (checkedCount < assets.size) {
                                NotificationHelper.showReminderNotification(
                                    context = context,
                                    notificationId = 2002,
                                    title = "Pengingat Susulan DCA",
                                    message = "Masih ada ${assets.size - checkedCount} pos investasi yang belum dicentang bulan ini. Tetap konsisten!"
                                )
                            }
                        }
                    }

                    ReminderScheduler.ACTION_PRICE_UPDATE -> {
                        if (plan.priceUpdateReminderEnabled) {
                            NotificationHelper.showReminderNotification(
                                context = context,
                                notificationId = 2003,
                                title = "Perbarui Harga Terbaru Aset",
                                message = "Luangkan 1 menit untuk memasukkan harga terbaru Reksadana, ETF, dan BTC agar grafik portofoliomu tetap akurat."
                            )
                        }
                    }
                }

                // Jadwalkan ulang alarm untuk bulan berikutnya
                ReminderScheduler.scheduleAll(context, plan)
            } finally {
                pendingResult.finish()
            }
        }
    }
}

class BootCompletedReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            val pendingResult = goAsync()
            CoroutineScope(Dispatchers.IO).launch {
                try {
                    val db = ArthakuDatabase.getInstance(context)
                    val plan = db.monthlyPlanDao().getPlanOnce() ?: MonthlyPlanEntity()
                    ReminderScheduler.scheduleAll(context, plan)
                } finally {
                    pendingResult.finish()
                }
            }
        }
    }
}
