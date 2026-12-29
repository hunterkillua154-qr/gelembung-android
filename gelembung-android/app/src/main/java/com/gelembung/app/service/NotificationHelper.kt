package com.gelembung.app.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.gelembung.app.MainActivity
import com.gelembung.app.R

object NotificationHelper {

    const val NOTIFICATION_ID = 1001

    fun createServiceChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channelId = context.getString(R.string.notif_channel_id)
            val channelName = context.getString(R.string.notif_channel_name)
            val channelDesc = context.getString(R.string.notif_channel_desc)

            val channel = NotificationChannel(
                channelId,
                channelName,
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = channelDesc
                setShowBadge(false)
                enableLights(false)
                enableVibration(false)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            }

            val manager = context.getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(channel)
        }
    }

    fun buildServiceNotification(
        context: Context,
        activeBubbleCount: Int,
        isWebViewActive: Boolean
    ): Notification {
        createServiceChannel(context)
        val channelId = context.getString(R.string.notif_channel_id)

        val openAppIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val openPendingIntent = PendingIntent.getActivity(
            context,
            0,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopServiceIntent = Intent(context, FloatingService::class.java).apply {
            action = FloatingService.ACTION_STOP_SERVICE
        }
        val stopPendingIntent = PendingIntent.getService(
            context,
            1,
            stopServiceIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val contentText = if (isWebViewActive) {
            context.getString(R.string.notif_content_webview)
        } else {
            context.getString(R.string.notif_content_idle)
        }

        return NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_bubble_notification)
            .setContentTitle(context.getString(R.string.notif_title, activeBubbleCount))
            .setContentText(contentText)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setContentIntent(openPendingIntent)
            .addAction(
                R.drawable.ic_power,
                context.getString(R.string.notif_action_stop),
                stopPendingIntent
            )
            .build()
    }
}
