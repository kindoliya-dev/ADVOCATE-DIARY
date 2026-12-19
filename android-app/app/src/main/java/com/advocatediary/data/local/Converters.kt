package com.advocatediary.data.local

import androidx.room.TypeConverter
import com.advocatediary.data.local.entity.CaseStage
import com.advocatediary.data.local.entity.CaseStatus

class Converters {
    @TypeConverter
    fun fromStatus(status: CaseStatus): String = status.name

    @TypeConverter
    fun toStatus(value: String): CaseStatus =
        runCatching { CaseStatus.valueOf(value) }.getOrDefault(CaseStatus.ACTIVE)

    @TypeConverter
    fun fromStage(stage: CaseStage): String = stage.name

    @TypeConverter
    fun toStage(value: String): CaseStage =
        runCatching { CaseStage.valueOf(value) }.getOrDefault(CaseStage.ADMISSION)
}
