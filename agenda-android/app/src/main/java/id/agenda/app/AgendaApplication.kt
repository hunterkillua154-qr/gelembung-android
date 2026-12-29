package id.agenda.app

import android.app.Application
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import id.agenda.app.core.AppContainer
import id.agenda.app.core.NotificationConstants

class AgendaApplication : Application() {

    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        createNotificationChannels()
    }

    private fun createNotificationChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return

        val notificationManager =
            getSystemService(NOTIFICATION_SERVICE) as? NotificationManager ?: return

        // Hapus channel lama agar perangkat memakai pengaturan suara & getar terbaru.
        notificationManager.deleteNotificationChannel(NotificationConstants.LEGACY_CHANNEL_TASK_ID)
        notificationManager.deleteNotificationChannel(NotificationConstants.LEGACY_CHANNEL_EXAM_ID)

        val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        val audioAttributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()

        val taskChannel = NotificationChannel(
            NotificationConstants.CHANNEL_TASK_ID,
            getString(R.string.channel_task_name),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = getString(R.string.channel_task_description)
            enableVibration(true)
            vibrationPattern = NotificationConstants.REMINDER_VIBRATION_PATTERN
            setSound(soundUri, audioAttributes)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            setBypassDnd(false)
        }

        val examChannel = NotificationChannel(
            NotificationConstants.CHANNEL_EXAM_ID,
            getString(R.string.channel_exam_name),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = getString(R.string.channel_exam_description)
            enableVibration(true)
            vibrationPattern = NotificationConstants.REMINDER_VIBRATION_PATTERN
            setSound(soundUri, audioAttributes)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            setBypassDnd(false)
        }

        notificationManager.createNotificationChannel(taskChannel)
        notificationManager.createNotificationChannel(examChannel)
    }
}
