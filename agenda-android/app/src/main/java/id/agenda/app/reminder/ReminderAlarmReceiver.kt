package id.agenda.app.reminder

import android.Manifest
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.RingtoneManager
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import id.agenda.app.MainActivity
import id.agenda.app.R
import id.agenda.app.core.NotificationConstants
import id.agenda.app.data.local.model.ReminderKind

/**
 * Menampilkan notifikasi lokal saat pengingat tugas atau ulangan jatuh tempo,
 * termasuk saat aplikasi tertutup atau layar mati.
 */
class ReminderAlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val powerManager = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
        val wakeLock = powerManager?.newWakeLock(
            PowerManager.PARTIAL_WAKE_LOCK,
            "Agenda:ReminderWakeLock"
        )
        wakeLock?.acquire(3_000L)

        try {
            val notificationId = intent.getIntExtra(NotificationConstants.EXTRA_REMINDER_ID, 0)
            val kindName = intent.getStringExtra(NotificationConstants.EXTRA_REMINDER_KIND)
            val title = intent.getStringExtra(NotificationConstants.EXTRA_TITLE)
                ?: context.getString(R.string.app_name)
            val body = intent.getStringExtra(NotificationConstants.EXTRA_BODY)
                ?: "Periksa agenda hari ini."

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                val granted = ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
                if (!granted) return
            }

            val kind = ReminderKind.entries.firstOrNull { it.name == kindName } ?: ReminderKind.TASK_DUE
            val isTaskReminder = kind == ReminderKind.TASK_DUE || kind == ReminderKind.TASK_5_DAYS
            val channelId = if (isTaskReminder) {
                NotificationConstants.CHANNEL_TASK_ID
            } else {
                NotificationConstants.CHANNEL_EXAM_ID
            }

            val openAppIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val contentIntent = PendingIntent.getActivity(
                context,
                notificationId,
                openAppIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val accentColor = if (isTaskReminder) {
                ContextCompat.getColor(context, R.color.mimi_forest)
            } else {
                ContextCompat.getColor(context, R.color.mimi_peach)
            }

            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)

            val notification = NotificationCompat.Builder(context, channelId)
                .setSmallIcon(android.R.drawable.ic_menu_my_calendar)
                .setSubText(context.getString(R.string.app_name))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(
                    NotificationCompat.BigTextStyle()
                        .setBigContentTitle(title)
                        .bigText(body)
                )
                .setColor(accentColor)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setSound(soundUri)
                .setVibrate(NotificationConstants.REMINDER_VIBRATION_PATTERN)
                .setDefaults(NotificationCompat.DEFAULT_LIGHTS)
                .setShowWhen(true)
                .setOnlyAlertOnce(false)
                .setAutoCancel(true)
                .setContentIntent(contentIntent)
                .build()

            try {
                NotificationManagerCompat.from(context).notify(notificationId, notification)
            } catch (_: SecurityException) {
                // Abaikan dengan aman jika izin notifikasi dicabut saat alarm berjalan.
            }
        } finally {
            if (wakeLock?.isHeld == true) {
                wakeLock.release()
            }
        }
    }
}
