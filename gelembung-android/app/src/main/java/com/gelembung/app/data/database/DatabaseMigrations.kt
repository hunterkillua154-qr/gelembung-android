package com.gelembung.app.data.database

import androidx.room.migration.Migration

/**
 * Registri migrasi Room eksplisit.
 * Aplikasi tidak menggunakan fallbackToDestructiveMigration() agar data pengguna tidak hilang
 * saat pembaruan versi skema database.
 */
object DatabaseMigrations {
    val ALL_MIGRATIONS: Array<Migration> = emptyArray()
}
