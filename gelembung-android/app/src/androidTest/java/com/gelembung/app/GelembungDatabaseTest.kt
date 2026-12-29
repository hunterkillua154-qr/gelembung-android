package com.gelembung.app

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.gelembung.app.data.dao.AppSettingDao
import com.gelembung.app.data.dao.BubbleDao
import com.gelembung.app.data.database.GelembungDatabase
import com.gelembung.app.data.entity.AppSettingEntity
import com.gelembung.app.data.entity.BubbleItemEntity
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class GelembungDatabaseTest {

    private lateinit var database: GelembungDatabase
    private lateinit var bubbleDao: BubbleDao
    private lateinit var appSettingDao: AppSettingDao

    @Before
    fun setUp() {
        val context = ApplicationProvider.getApplicationContext<Context>()
        database = Room.inMemoryDatabaseBuilder(context, GelembungDatabase::class.java)
            .allowMainThreadQueries()
            .build()
        bubbleDao = database.bubbleDao()
        appSettingDao = database.appSettingDao()
    }

    @After
    fun tearDown() {
        database.close()
    }

    @Test
    fun insertReadUpdateReorderDeleteBubble() = runBlocking {
        val now = System.currentTimeMillis()
        val id1 = bubbleDao.insert(
            BubbleItemEntity(
                name = "WhatsApp Web",
                url = "https://web.whatsapp.com",
                icon = "chat",
                packageName = "com.whatsapp",
                positionX = 8f,
                positionY = 200f,
                isActive = true,
                orderIndex = 0,
                bubbleType = "WEB",
                createdAt = now,
                updatedAt = now
            )
        )
        val id2 = bubbleDao.insert(
            BubbleItemEntity(
                name = "Telegram Web",
                url = "https://web.telegram.org",
                icon = "megaphone",
                packageName = "org.telegram.messenger",
                positionX = 8f,
                positionY = 360f,
                isActive = true,
                orderIndex = 1,
                bubbleType = "WEB",
                createdAt = now,
                updatedAt = now
            )
        )

        val all = bubbleDao.observeAll().first()
        assertEquals(2, all.size)

        bubbleDao.updateOrdersBatch(listOf(id2, id1), now + 10)
        val reordered = bubbleDao.getAllOnce()
        assertEquals(listOf(id2, id1), reordered.map { it.id })

        bubbleDao.updatePosition(id1, 16f, 520f, now + 20)
        val updated = bubbleDao.getById(id1)
        assertNotNull(updated)
        assertEquals(520f, updated?.positionY)

        bubbleDao.updateActiveStatus(id1, false, now + 30)
        val activeOnly = bubbleDao.getActiveOnce()
        assertEquals(listOf(id2), activeOnly.map { it.id })

        bubbleDao.deleteById(id2)
        assertNull(bubbleDao.getById(id2))
    }

    @Test
    fun upsertAndReadAppSettings() = runBlocking {
        val custom = AppSettingEntity(
            bubbleSize = 64,
            bubbleOpacity = 0.8f,
            snapToEdge = false,
            batterySaverEnabled = true,
            batteryThreshold = 20,
            batteryAutoDisable = true,
            allBubblesEnabled = true,
            themeMode = "DARK",
            onboardingCompleted = true,
            badgeDetectionEnabled = false,
            bubblesGrouped = true,
            allowHttpCustomUrl = false,
            lastUpdated = System.currentTimeMillis()
        )
        appSettingDao.upsert(custom)

        val loaded = appSettingDao.getSettingsOnce()
        assertNotNull(loaded)
        assertEquals(64, loaded?.bubbleSize)
        assertEquals(20, loaded?.batteryThreshold)
        assertEquals("DARK", loaded?.themeMode)
        assertEquals(true, loaded?.onboardingCompleted)
    }
}
