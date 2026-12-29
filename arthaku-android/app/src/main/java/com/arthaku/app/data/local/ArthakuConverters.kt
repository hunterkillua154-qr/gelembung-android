package com.arthaku.app.data.local

import androidx.room.TypeConverter
import com.arthaku.app.data.local.entity.TransactionType

class ArthakuConverters {
    @TypeConverter
    fun fromTransactionType(type: TransactionType): String = type.name

    @TypeConverter
    fun toTransactionType(value: String): TransactionType =
        TransactionType.entries.firstOrNull { it.name == value } ?: TransactionType.BUY
}
