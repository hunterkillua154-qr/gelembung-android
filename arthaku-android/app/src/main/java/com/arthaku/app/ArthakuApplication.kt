package com.arthaku.app

import android.app.Application
import com.arthaku.app.data.local.ArthakuDatabase
import com.arthaku.app.data.repository.ArthakuRepository

class ArthakuApplication : Application() {
    val database: ArthakuDatabase by lazy {
        ArthakuDatabase.getInstance(this)
    }

    val repository: ArthakuRepository by lazy {
        ArthakuRepository(database)
    }
}
