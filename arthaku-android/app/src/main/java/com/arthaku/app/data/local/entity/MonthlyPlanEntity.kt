package com.arthaku.app.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "monthly_plan")
data class MonthlyPlanEntity(
    @PrimaryKey
    @ColumnInfo(name = "id")
    val id: Int = 1,
    @ColumnInfo(name = "monthly_amount_idr")
    val monthlyAmountIdr: Double = 50_000.0,
    @ColumnInfo(name = "purchase_day_of_month")
    val purchaseDayOfMonth: Int = 25,
    @ColumnInfo(name = "reminder_hour")
    val reminderHour: Int = 9,
    @ColumnInfo(name = "reminder_minute")
    val reminderMinute: Int = 0,
    @ColumnInfo(name = "rebalance_threshold_pct")
    val rebalanceThresholdPct: Double = 5.0,
    @ColumnInfo(name = "reminder_enabled")
    val reminderEnabled: Boolean = true,
    @ColumnInfo(name = "follow_up_reminder_enabled")
    val followUpReminderEnabled: Boolean = true,
    @ColumnInfo(name = "price_update_reminder_enabled")
    val priceUpdateReminderEnabled: Boolean = true,
    @ColumnInfo(name = "auto_sync_market_price_weekly")
    val autoSyncMarketPriceWeekly: Boolean = true,
    @ColumnInfo(name = "last_price_sync_at")
    val lastPriceSyncAt: Long = 0L
)
