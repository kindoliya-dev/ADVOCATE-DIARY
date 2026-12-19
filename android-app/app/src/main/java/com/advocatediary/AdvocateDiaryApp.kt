package com.advocatediary

import android.app.Application
import com.advocatediary.worker.EveningReminderWorker

class AdvocateDiaryApp : Application() {
    override fun onCreate() {
        super.onCreate()
        EveningReminderWorker.scheduleDailyAt7Pm(this)
    }
}
