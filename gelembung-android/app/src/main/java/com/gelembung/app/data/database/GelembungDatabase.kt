package com.gelembung.app.data.database

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SupportSQLiteDatabase
import com.gelembung.app.data.dao.AppSettingDao
import com.gelembung.app.data.dao.BubbleDao
import com.gelembung.app.data.entity.AppSettingEntity
import com.gelembung.app.data.entity.BubbleItemEntity
import com.gelembung.app.domain.model.AppSetting
import com.gelembung.app.domain.model.ThemeMode

@Database(
    entities = [
        BubbleItemEntity::class,
        AppSettingEntity::class
    ],
    version = GelembungDatabase.DATABASE_VERSION,
    exportSchema = true
)
abstract class GelembungDatabase : RoomDatabase() {

    abstract fun bubbleDao(): BubbleDao
    abstract fun appSettingDao(): AppSettingDao

    companion object {
        const val DATABASE_NAME = "gelembung.db"
        const val DATABASE_VERSION = 1

        @Volatile
        private var instance: GelembungDatabase? = null

        fun getInstance(context: Context): GelembungDatabase {
            return instance ?: synchronized(this) {
                instance ?: buildDatabase(context.applicationContext).also { instance = it }
            }
        }

        private fun buildDatabase(appContext: Context): GelembungDatabase {
            return Room.databaseBuilder(
                appContext,
                GelembungDatabase::class.java,
                DATABASE_NAME
            )
                .addMigrations(*DatabaseMigrations.ALL_MIGRATIONS)
                .addCallback(object : Callback() {
                    override fun onCreate(db: SupportSQLiteDatabase) {
                        super.onCreate(db)
                        val now = System.currentTimeMillis()
                        db.execSQL(
                            """
                            INSERT OR IGNORE INTO app_settings (
                                id, bubble_size, bubble_opacity, snap_to_edge,
                                battery_saver_enabled, battery_threshold, battery_auto_disable,
                                all_bubbles_enabled, theme_mode, onboarding_completed,
                                badge_detection_enabled, bubbles_grouped, allow_http_custom_url, last_updated
                            ) VALUES (
                                ${AppSetting.SINGLETON_ID},
                                ${AppSetting.DEFAULT_BUBBLE_SIZE_DP},
                                ${AppSetting.DEFAULT_BUBBLE_OPACITY},
                                1,
                                1,
                                ${AppSetting.DEFAULT_BATTERY_THRESHOLD},
                                0,
                                1,
                                '${ThemeMode.SYSTEM.raw}',
                                0,
                                0,
                                0,
                                0,
                                $now
                            )
                            """.trimIndent()
                        )
                    }
                })
                .build()
        }
    }
}
