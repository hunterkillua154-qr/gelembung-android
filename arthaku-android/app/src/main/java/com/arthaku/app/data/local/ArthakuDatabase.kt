package com.arthaku.app.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase
import com.arthaku.app.data.local.dao.AssetDao
import com.arthaku.app.data.local.dao.BadgeUnlockDao
import com.arthaku.app.data.local.dao.EmergencyFundDao
import com.arthaku.app.data.local.dao.GoalDao
import com.arthaku.app.data.local.dao.MonthlyCheckDao
import com.arthaku.app.data.local.dao.MonthlyPlanDao
import com.arthaku.app.data.local.dao.PriceHistoryDao
import com.arthaku.app.data.local.dao.SettingDao
import com.arthaku.app.data.local.dao.TransactionDao
import com.arthaku.app.data.local.dao.UserProgressDao
import com.arthaku.app.data.local.entity.AssetCategory
import com.arthaku.app.data.local.entity.AssetEntity
import com.arthaku.app.data.local.entity.BadgeUnlockEntity
import com.arthaku.app.data.local.entity.EmergencyFundEntity
import com.arthaku.app.data.local.entity.GoalEntity
import com.arthaku.app.data.local.entity.MonthlyCheckEntity
import com.arthaku.app.data.local.entity.MonthlyPlanEntity
import com.arthaku.app.data.local.entity.PriceHistoryEntity
import com.arthaku.app.data.local.entity.SettingEntity
import com.arthaku.app.data.local.entity.TransactionEntity
import com.arthaku.app.data.local.entity.UserProgressEntity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

@Database(
    entities = [
        AssetEntity::class,
        TransactionEntity::class,
        PriceHistoryEntity::class,
        MonthlyPlanEntity::class,
        MonthlyCheckEntity::class,
        GoalEntity::class,
        EmergencyFundEntity::class,
        SettingEntity::class,
        BadgeUnlockEntity::class,
        UserProgressEntity::class
    ],
    version = 3,
    exportSchema = true
)
@TypeConverters(ArthakuConverters::class)
abstract class ArthakuDatabase : RoomDatabase() {

    abstract fun assetDao(): AssetDao
    abstract fun transactionDao(): TransactionDao
    abstract fun priceHistoryDao(): PriceHistoryDao
    abstract fun monthlyPlanDao(): MonthlyPlanDao
    abstract fun monthlyCheckDao(): MonthlyCheckDao
    abstract fun goalDao(): GoalDao
    abstract fun emergencyFundDao(): EmergencyFundDao
    abstract fun settingDao(): SettingDao
    abstract fun badgeUnlockDao(): BadgeUnlockDao
    abstract fun userProgressDao(): UserProgressDao

    companion object {
        const val DATABASE_NAME = "arthaku_offline.db"

        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("ALTER TABLE monthly_plan ADD COLUMN auto_sync_market_price_weekly INTEGER NOT NULL DEFAULT 1")
                db.execSQL("ALTER TABLE monthly_plan ADD COLUMN last_price_sync_at INTEGER NOT NULL DEFAULT 0")
            }
        }

        private val MIGRATION_2_3 = object : Migration(2, 3) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS `badge_unlocks` (`badge_id` TEXT NOT NULL, `unlocked_at` INTEGER NOT NULL, PRIMARY KEY(`badge_id`))"
                )
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS `user_progress` (`id` INTEGER NOT NULL, `total_xp` INTEGER NOT NULL DEFAULT 0, `current_level_number` INTEGER NOT NULL DEFAULT 1, `best_streak_months` INTEGER NOT NULL DEFAULT 0, `last_updated_at` INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(`id`))"
                )
                db.execSQL("ALTER TABLE settings ADD COLUMN celebration_effects_enabled INTEGER NOT NULL DEFAULT 1")
            }
        }

        @Volatile
        private var INSTANCE: ArthakuDatabase? = null

        fun getInstance(context: Context): ArthakuDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    ArthakuDatabase::class.java,
                    DATABASE_NAME
                )
                    .addMigrations(MIGRATION_1_2, MIGRATION_2_3)
                    .addCallback(DatabaseSeedCallback())
                    .build()
                INSTANCE = instance
                instance
            }
        }

        fun closeInstance() {
            synchronized(this) {
                INSTANCE?.close()
                INSTANCE = null
            }
        }

        fun defaultAssets(): List<AssetEntity> = listOf(
            AssetEntity(
                id = AssetCategory.REKSADANA.id,
                categoryName = "Reksadana",
                productName = "Sucorinvest Money Market",
                targetAllocationPct = 20.0,
                annualReturnAssumptionPct = 6.0,
                accentColorHex = 0xFF4F8CFF,
                sortOrder = 0
            ),
            AssetEntity(
                id = AssetCategory.ETF.id,
                categoryName = "ETF",
                productName = "QQQ",
                targetAllocationPct = 40.0,
                annualReturnAssumptionPct = 10.0,
                accentColorHex = 0xFF2ECC8F,
                sortOrder = 1
            ),
            AssetEntity(
                id = AssetCategory.BTC.id,
                categoryName = "Bitcoin",
                productName = "BTC",
                targetAllocationPct = 40.0,
                annualReturnAssumptionPct = 15.0,
                accentColorHex = 0xFFF7931A,
                sortOrder = 2
            )
        )
    }

    private class DatabaseSeedCallback : Callback() {
        override fun onCreate(db: SupportSQLiteDatabase) {
            super.onCreate(db)
            CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
                INSTANCE?.let { database ->
                    database.assetDao().insertAll(defaultAssets())
                    database.monthlyPlanDao().upsert(MonthlyPlanEntity())
                    database.emergencyFundDao().upsert(EmergencyFundEntity())
                    database.settingDao().upsert(SettingEntity())
                    database.userProgressDao().upsert(UserProgressEntity())
                }
            }
        }
    }
}
