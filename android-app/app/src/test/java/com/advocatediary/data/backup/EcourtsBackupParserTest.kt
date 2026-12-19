package com.advocatediary.data.backup

import com.advocatediary.data.local.entity.CaseStage
import org.junit.Assert.assertEquals
import org.junit.Test

class EcourtsBackupParserTest {

    @Test
    fun normalizeDateIso_handlesIndianFormats() {
        assertEquals("2026-12-25", EcourtsBackupParser.normalizeDateIso("25-12-2026"))
        assertEquals("2026-01-05", EcourtsBackupParser.normalizeDateIso("05/01/2026"))
        assertEquals("2026-12-18", EcourtsBackupParser.normalizeDateIso("2026-12-18"))
    }

    @Test
    fun inferStage_mapsCourtPurposes() {
        assertEquals(CaseStage.JUDGMENT_ORDER, EcourtsBackupParser.inferStage("Reserved for Orders"))
        assertEquals(CaseStage.CROSS_EXAMINATION, EcourtsBackupParser.inferStage("Cross-Examination of PW-2"))
        assertEquals(CaseStage.PLEADINGS, EcourtsBackupParser.inferStage("Written Statement & Reply"))
    }

    @Test
    fun parseJson_extractsMyCasesPayload() {
        val sampleJson = """
            {
              "myCases": [
                {
                  "cino": "dlct020145922025",
                  "case_type": "CR",
                  "reg_no": "418",
                  "reg_year": "2025",
                  "pet_name": "State",
                  "res_name": "Ramesh Kumar",
                  "court_name": "Tis Hazari Courts",
                  "purpose_name": "Arguments",
                  "date_next_list": "25-12-2026",
                  "under_acts": "BNS Sec 318(4)"
                }
              ]
            }
        """.trimIndent()

        val cases = EcourtsBackupParser.parseJson(sampleJson)
        assertEquals(1, cases.size)
        val first = cases.first()
        assertEquals("DLCT020145922025", first.cnrNumber)
        assertEquals("State vs. Ramesh Kumar", first.caseTitle)
        assertEquals("2026-12-25", first.nextHearingDate)
        assertEquals(CaseStage.ARGUMENTS, first.caseStage)
    }

    @Test
    fun parseJson_unwrapsDoubleEncodedEcourtsStringsAndDispositions() {
        val realFormat = """
            [
              "{\"cino\":\"RJBH2D0005522025\",\"type_name\":\"MACT Main\",\"reg_no\":9,\"reg_year\":2025,\"petparty_name\":\"RAMESHWER\",\"resparty_name\":\"RAM SINGH ETC\",\"establishment_name\":\"ADJ-Nagar Taluka\",\"district_name\":\"Bharatpur\",\"court_no_desg_name\":\"ADJ\",\"date_next_list\":\"2025-10-17\",\"date_of_decision\":null,\"purpose_name\":\"Awaiting Services of notices/ summons\",\"note\":\"\"}",
              "{\"cino\":\"RJDE010004132024\",\"type_name\":\"Civil Regular Appeal\",\"reg_no\":3,\"reg_year\":2024,\"petparty_name\":\"JILA SHIKSHAN\",\"resparty_name\":\"NARESH SINGH\",\"establishment_name\":\"ADJ - Deeg Taluka\",\"district_name\":\"Bharatpur\",\"court_no_desg_name\":\"District and Sessions Judge\",\"date_next_list\":\"2025-09-24\",\"date_of_decision\":\"2025-09-24\",\"disp_name\":\"Allowed / Granted after Full Trial / Hearing\",\"purpose_name\":\"Final arguments\",\"note\":\"\"}"
            ]
        """.trimIndent()

        val cases = EcourtsBackupParser.parseJson(realFormat)
        assertEquals(2, cases.size)

        assertEquals("RJBH2D0005522025", cases[0].cnrNumber)
        assertEquals("RAMESHWER vs. RAM SINGH ETC", cases[0].caseTitle)
        assertEquals("MACT Main/9", cases[0].caseNumber)
        assertEquals("ADJ-Nagar Taluka, Bharatpur", cases[0].courtName)
        assertEquals("ADJ", cases[0].courtroomNumber)
        assertEquals(CaseStage.NOTICE, cases[0].caseStage)
        assertEquals(com.advocatediary.data.local.entity.CaseStatus.ACTIVE, cases[0].status)

        assertEquals("RJDE010004132024", cases[1].cnrNumber)
        assertEquals(com.advocatediary.data.local.entity.CaseStatus.DISPOSED, cases[1].status)
        assertEquals("2025-09-24", cases[1].nextHearingDate)
    }
}
