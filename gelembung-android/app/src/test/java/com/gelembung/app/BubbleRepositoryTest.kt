package com.gelembung.app

import com.gelembung.app.data.dao.BubbleDao
import com.gelembung.app.data.entity.BubbleItemEntity
import com.gelembung.app.data.repository.BubbleRepository
import com.gelembung.app.data.repository.BubbleValidationException
import com.gelembung.app.domain.model.BubbleType
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

private class FakeBubbleDao : BubbleDao {
    private val items = MutableStateFlow<List<BubbleItemEntity>>(emptyList())
    private var nextId = 1L

    override fun observeAll(): Flow<List<BubbleItemEntity>> =
        items.map { list -> list.sortedWith(compareBy({ it.orderIndex }, { it.id })) }

    override fun observeActive(): Flow<List<BubbleItemEntity>> =
        items.map { list -> list.filter { it.isActive }.sortedWith(compareBy({ it.orderIndex }, { it.id })) }

    override suspend fun getAllOnce(): List<BubbleItemEntity> =
        items.value.sortedWith(compareBy({ it.orderIndex }, { it.id }))

    override suspend fun getActiveOnce(): List<BubbleItemEntity> =
        items.value.filter { it.isActive }.sortedWith(compareBy({ it.orderIndex }, { it.id }))

    override suspend fun getById(id: Long): BubbleItemEntity? = items.value.firstOrNull { it.id == id }

    override suspend fun getNextOrderIndex(): Int = (items.value.maxOfOrNull { it.orderIndex } ?: -1) + 1

    override suspend fun insert(entity: BubbleItemEntity): Long {
        val assigned = entity.copy(id = nextId++)
        items.value = items.value + assigned
        return assigned.id
    }

    override suspend fun update(entity: BubbleItemEntity): Int {
        items.value = items.value.map { if (it.id == entity.id) entity else it }
        return 1
    }

    override suspend fun delete(entity: BubbleItemEntity): Int = deleteById(entity.id)

    override suspend fun deleteById(id: Long): Int {
        items.value = items.value.filterNot { it.id == id }
        return 1
    }

    override suspend fun updatePosition(id: Long, x: Float, y: Float, updatedAt: Long): Int {
        items.value = items.value.map {
            if (it.id == id) it.copy(positionX = x, positionY = y, updatedAt = updatedAt) else it
        }
        return 1
    }

    override suspend fun updateOrder(id: Long, orderIndex: Int, updatedAt: Long): Int {
        items.value = items.value.map {
            if (it.id == id) it.copy(orderIndex = orderIndex, updatedAt = updatedAt) else it
        }
        return 1
    }

    override suspend fun updateActiveStatus(id: Long, isActive: Boolean, updatedAt: Long): Int {
        items.value = items.value.map {
            if (it.id == id) it.copy(isActive = isActive, updatedAt = updatedAt) else it
        }
        return 1
    }

    override suspend fun setAllActive(isActive: Boolean, updatedAt: Long): Int {
        items.value = items.value.map { it.copy(isActive = isActive, updatedAt = updatedAt) }
        return items.value.size
    }
}

class BubbleRepositoryTest {

    @Test
    fun `add update reorder delete bubble lifecycle`() = runTest {
        val repo = BubbleRepository(FakeBubbleDao())

        val add1 = repo.addBubble(
            name = "WhatsApp Web",
            url = "https://web.whatsapp.com",
            icon = "chat",
            packageName = "com.whatsapp",
            bubbleType = BubbleType.WEB,
            isActive = true,
            allowHttp = false
        )
        val add2 = repo.addBubble(
            name = "Telegram Web",
            url = "https://web.telegram.org",
            icon = "megaphone",
            packageName = "org.telegram.messenger",
            bubbleType = BubbleType.WEB,
            isActive = true,
            allowHttp = false
        )

        assertTrue(add1.isSuccess)
        assertTrue(add2.isSuccess)

        val id1 = add1.getOrThrow()
        val id2 = add2.getOrThrow()

        repo.reorderBubbles(listOf(id2, id1))
        val reordered = repo.getAllBubblesOnce()
        assertEquals(listOf(id2, id1), reordered.map { it.id })

        repo.updatePosition(id1, 10f, 300f)
        assertEquals(300f, repo.getBubbleById(id1)?.positionY)

        repo.deleteBubble(id2)
        assertEquals(1, repo.getAllBubblesOnce().size)
    }

    @Test
    fun `invalid url fails with validation exception`() = runTest {
        val repo = BubbleRepository(FakeBubbleDao())
        val result = repo.addBubble(
            name = "Bad",
            url = "javascript:alert(1)",
            icon = "globe",
            packageName = null,
            bubbleType = BubbleType.WEB,
            isActive = true,
            allowHttp = false
        )
        assertTrue(result.isFailure)
        assertEquals("URL_SCHEME_BLOCKED", (result.exceptionOrNull() as BubbleValidationException).code)
    }
}
