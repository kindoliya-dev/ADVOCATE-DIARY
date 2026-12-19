package com.advocatediary.data.local

import com.advocatediary.data.local.entity.CaseStage
import com.advocatediary.data.local.entity.CaseStatus
import org.junit.Assert.assertEquals
import org.junit.Test

class ConvertersTest {
    private val converters = Converters()

    @Test
    fun statusRoundTrip_preservesAllValues() {
        CaseStatus.entries.forEach { status ->
            assertEquals(status, converters.toStatus(converters.fromStatus(status)))
        }
    }

    @Test
    fun unknownStatus_fallsBackToActive() {
        assertEquals(CaseStatus.ACTIVE, converters.toStatus("UNKNOWN_STATUS"))
    }

    @Test
    fun stageRoundTrip_preservesAllValues() {
        CaseStage.entries.forEach { stage ->
            assertEquals(stage, converters.toStage(converters.fromStage(stage)))
        }
    }
}
