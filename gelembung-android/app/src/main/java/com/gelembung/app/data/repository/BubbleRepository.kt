package com.gelembung.app.data.repository

import com.gelembung.app.data.dao.BubbleDao
import com.gelembung.app.data.entity.BubbleItemEntity
import com.gelembung.app.domain.model.BubbleItem
import com.gelembung.app.domain.model.BubbleType
import com.gelembung.app.utils.AppLogger
import com.gelembung.app.utils.UrlValidationResult
import com.gelembung.app.utils.UrlValidator
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map

class BubbleValidationException(val code: String) : IllegalArgumentException(code)

class BubbleRepository(
    private val bubbleDao: BubbleDao
) {
    private val tag = "BubbleRepository"

    fun observeAllBubbles(): Flow<List<BubbleItem>> {
        return bubbleDao.observeAll()
            .map { list -> list.map { it.toDomain() } }
            .catch { error ->
                AppLogger.e(tag, "Gagal mengobservasi daftar balon", error)
                emit(emptyList())
            }
    }

    fun observeActiveBubbles(): Flow<List<BubbleItem>> {
        return bubbleDao.observeActive()
            .map { list -> list.map { it.toDomain() } }
            .catch { error ->
                AppLogger.e(tag, "Gagal mengobservasi balon aktif", error)
                emit(emptyList())
            }
    }

    suspend fun getAllBubblesOnce(): List<BubbleItem> {
        return try {
            bubbleDao.getAllOnce().map { it.toDomain() }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            AppLogger.e(tag, "Gagal mengambil daftar balon", e)
            emptyList()
        }
    }

    suspend fun getActiveBubblesOnce(): List<BubbleItem> {
        return try {
            bubbleDao.getActiveOnce().map { it.toDomain() }
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            AppLogger.e(tag, "Gagal mengambil balon aktif", e)
            emptyList()
        }
    }

    suspend fun getBubbleById(id: Long): BubbleItem? {
        return try {
            bubbleDao.getById(id)?.toDomain()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            AppLogger.e(tag, "Gagal mengambil balon id=$id", e)
            null
        }
    }

    suspend fun addBubble(
        name: String,
        url: String,
        icon: String,
        packageName: String?,
        bubbleType: BubbleType,
        isActive: Boolean,
        allowHttp: Boolean
    ): Result<Long> {
        return runSafeWrite {
            val sanitizedName = validateName(name)
            val normalizedUrl = validateBubbleTarget(url, packageName, bubbleType, allowHttp)
            val now = System.currentTimeMillis()
            val nextOrder = bubbleDao.getNextOrderIndex()
            val entity = BubbleItemEntity(
                name = sanitizedName,
                url = normalizedUrl,
                icon = icon.ifBlank { "chat" },
                packageName = packageName?.trim()?.takeIf { it.isNotEmpty() },
                positionX = 0f,
                positionY = (180f + (nextOrder % 6) * 140f),
                isActive = isActive,
                orderIndex = nextOrder,
                bubbleType = bubbleType.raw,
                createdAt = now,
                updatedAt = now
            )
            bubbleDao.insert(entity)
        }
    }

    suspend fun updateBubble(
        item: BubbleItem,
        allowHttp: Boolean
    ): Result<Unit> {
        return runSafeWrite {
            val sanitizedName = validateName(item.name)
            val normalizedUrl = validateBubbleTarget(item.url, item.packageName, item.bubbleType, allowHttp)
            val updated = item.copy(
                name = sanitizedName,
                url = normalizedUrl,
                icon = item.icon.ifBlank { "chat" },
                packageName = item.packageName?.trim()?.takeIf { it.isNotEmpty() },
                updatedAt = System.currentTimeMillis()
            )
            bubbleDao.update(BubbleItemEntity.fromDomain(updated))
            Unit
        }
    }

    suspend fun deleteBubble(id: Long): Result<Unit> {
        return runSafeWrite {
            bubbleDao.deleteById(id)
            Unit
        }
    }

    suspend fun setBubbleActive(id: Long, isActive: Boolean): Result<Unit> {
        return runSafeWrite {
            bubbleDao.updateActiveStatus(id, isActive, System.currentTimeMillis())
            Unit
        }
    }

    suspend fun setAllBubblesActive(isActive: Boolean): Result<Unit> {
        return runSafeWrite {
            bubbleDao.setAllActive(isActive, System.currentTimeMillis())
            Unit
        }
    }

    suspend fun updatePosition(id: Long, x: Float, y: Float): Result<Unit> {
        return runSafeWrite {
            bubbleDao.updatePosition(id, x, y, System.currentTimeMillis())
            Unit
        }
    }

    suspend fun updatePositionsBatch(positions: Map<Long, Pair<Float, Float>>): Result<Unit> {
        return runSafeWrite {
            bubbleDao.updatePositionsBatch(positions, System.currentTimeMillis())
        }
    }

    suspend fun reorderBubbles(orderedIds: List<Long>): Result<Unit> {
        return runSafeWrite {
            bubbleDao.updateOrdersBatch(orderedIds, System.currentTimeMillis())
        }
    }

    private fun validateName(rawName: String): String {
        val trimmed = rawName.trim()
        if (trimmed.isEmpty()) throw BubbleValidationException("NAME_EMPTY")
        if (trimmed.length > 40) throw BubbleValidationException("NAME_TOO_LONG")
        return trimmed
    }

    private fun validateBubbleTarget(
        rawUrl: String,
        packageName: String?,
        bubbleType: BubbleType,
        allowHttp: Boolean
    ): String {
        val trimmedUrl = rawUrl.trim()
        val trimmedPkg = packageName?.trim().orEmpty()
        if (bubbleType == BubbleType.APP_SHORTCUT) {
            if (trimmedPkg.isEmpty() && trimmedUrl.isEmpty()) {
                throw BubbleValidationException("PACKAGE_REQUIRED")
            }
            if (trimmedUrl.isEmpty()) {
                return ""
            }
        }
        return when (val result = UrlValidator.validate(trimmedUrl, allowHttp = allowHttp)) {
            is UrlValidationResult.Valid -> result.normalizedUrl
            is UrlValidationResult.Invalid -> throw BubbleValidationException("URL_${result.error.name}")
        }
    }

    private suspend fun <T> runSafeWrite(block: suspend () -> T): Result<T> {
        return try {
            Result.success(block())
        } catch (e: CancellationException) {
            throw e
        } catch (e: BubbleValidationException) {
            Result.failure(e)
        } catch (e: Exception) {
            AppLogger.e(tag, "Operasi database balon gagal", e)
            Result.failure(e)
        }
    }
}
