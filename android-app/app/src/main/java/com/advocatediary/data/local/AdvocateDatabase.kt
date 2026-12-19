package com.advocatediary.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import com.advocatediary.data.local.dao.AdvocateDao
import com.advocatediary.data.local.entity.CaseDocumentEntity
import com.advocatediary.data.local.entity.CaseEntity
import com.advocatediary.data.local.entity.CaseExpenseEntity
import com.advocatediary.data.local.entity.FeePaymentEntity
import com.advocatediary.data.local.entity.HearingEntity

@Database(
    entities = [
        CaseEntity::class,
        HearingEntity::class,
        FeePaymentEntity::class,
        CaseExpenseEntity::class,
        CaseDocumentEntity::class
    ],
    version = 1,
    exportSchema = true
)
@TypeConverters(Converters::class)
abstract class AdvocateDatabase : RoomDatabase() {
    abstract fun advocateDao(): AdvocateDao

    companion object {
        @Volatile
        private var INSTANCE: AdvocateDatabase? = null

        fun getInstance(context: Context): AdvocateDatabase {
            return INSTANCE ?: synchronized(this) {
                Room.databaseBuilder(
                    context.applicationContext,
                    AdvocateDatabase::class.java,
                    "advocate_diary.db"
                )
                    .fallbackToDestructiveMigration(false)
                    .build()
                    .also { INSTANCE = it }
            }
        }
    }
}
