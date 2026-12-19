package com.advocatediary.data.backup

import android.content.Context
import android.net.Uri
import com.advocatediary.data.local.dao.AdvocateDao
import com.advocatediary.data.local.entity.CaseDocumentEntity
import com.advocatediary.data.local.entity.CaseEntity
import com.advocatediary.data.local.entity.CaseExpenseEntity
import com.advocatediary.data.local.entity.CaseStage
import com.advocatediary.data.local.entity.CaseStatus
import com.advocatediary.data.local.entity.FeePaymentEntity
import com.advocatediary.data.local.entity.HearingEntity
import com.google.gson.GsonBuilder
import com.google.gson.JsonParser
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.LocalDate
import java.time.format.DateTimeFormatter

data class DatabaseBackupPayload(
    val schemaVersion: Int = 1,
    val exportedAt: String = Instant.now().toString(),
    val cases: List<CaseEntity>,
    val hearings: List<HearingEntity>,
    val payments: List<FeePaymentEntity>,
    val expenses: List<CaseExpenseEntity>,
    val documents: List<CaseDocumentEntity>
)

object EcourtsBackupParser {
    private val dmyDash = DateTimeFormatter.ofPattern("dd-MM-yyyy")
    private val dmySlash = DateTimeFormatter.ofPattern("dd/MM/yyyy")

    fun normalizeDateIso(raw: String?): String {
        val trimmed = raw?.trim().orEmpty()
        if (trimmed.isEmpty() || trimmed.equals("null", ignoreCase = true) || trimmed.equals("undefined", ignoreCase = true)) {
            return ""
        }
        if (Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(trimmed)) return trimmed
        runCatching { return LocalDate.parse(trimmed, dmyDash).toString() }
        runCatching { return LocalDate.parse(trimmed, dmySlash).toString() }
        return trimmed
    }

    private fun optString(
        obj: com.google.gson.JsonObject,
        keys: List<String>,
        ignoreZero: Boolean = false
    ): String {
        for (key in keys) {
            val el = obj[key] ?: continue
            if (el.isJsonNull || !el.isJsonPrimitive) continue
            val value = el.asString.trim()
            if (value.isEmpty() || value.equals("null", ignoreCase = true) || value.equals("undefined", ignoreCase = true)) {
                continue
            }
            if (ignoreZero && value == "0") continue
            return value
        }
        return ""
    }

    private fun unwrapObject(el: com.google.gson.JsonElement): com.google.gson.JsonObject? {
        var current = el
        repeat(2) {
            if (current.isJsonPrimitive && current.asJsonPrimitive.isString) {
                val text = current.asString.trim()
                if (!text.startsWith("{")) return null
                current = runCatching { JsonParser.parseString(text) }.getOrNull() ?: return null
            } else {
                return@repeat
            }
        }
        return if (current.isJsonObject) current.asJsonObject else null
    }

    fun inferStage(raw: String?): CaseStage {
        val s = raw.orEmpty().lowercase()
        return when {
            "judgment" in s || "pronounce" in s || "reserved" in s -> CaseStage.JUDGMENT_ORDER
            "awaiting order" in s ||
                "awaiting record" in s ||
                "awaiting report" in s ||
                "awaiting service" in s ||
                "notice" in s ||
                "summon" in s ||
                "warrant" in s ||
                "appearance" in s ||
                "service of" in s ||
                "cognizance" in s ||
                "committal" in s ||
                "compliance" in s ||
                "adr" in s ||
                "counseling" in s -> CaseStage.NOTICE
            Regex("\\borders?\\b").containsMatchIn(s) -> CaseStage.JUDGMENT_ORDER
            "charge" in s -> CaseStage.FRAMING_OF_CHARGES
            "cross" in s -> CaseStage.CROSS_EXAMINATION
            "evidence" in s ||
                "313" in s ||
                Regex("\\bpw\\b").containsMatchIn(s) ||
                Regex("\\bdw\\b").containsMatchIn(s) ||
                Regex("\\bpe\\b").containsMatchIn(s) ||
                Regex("\\bde\\b").containsMatchIn(s) -> CaseStage.EVIDENCE
            "pleading" in s ||
                Regex("\\bws\\b").containsMatchIn(s) ||
                "written statement" in s ||
                "reply" in s ||
                "rejoinder" in s ||
                "issues" in s -> CaseStage.PLEADINGS
            "argument" in s || "hearing" in s -> CaseStage.ARGUMENTS
            else -> CaseStage.ADMISSION
        }
    }

    fun inferStatus(rawStatus: String?, dateOfDecision: String, dispName: String): CaseStatus {
        val combined = "$rawStatus $dispName".lowercase()
        return when {
            "dismiss" in combined || "reject" in combined -> CaseStatus.DISMISSED
            "stay" in combined -> CaseStatus.STAYED
            dateOfDecision.isNotBlank() -> CaseStatus.DISPOSED
            "dispos" in combined ||
                "decided" in combined ||
                "closed" in combined ||
                "acquitted" in combined ||
                "convicted" in combined ||
                "settled" in combined ||
                "allowed" in combined ||
                "granted" in combined ||
                "decreed" in combined ||
                "committed" in combined -> CaseStatus.DISPOSED
            else -> CaseStatus.ACTIVE
        }
    }

    fun inferType(rawType: String, caseNo: String): String {
        val combined = "$rawType $caseNo".lowercase()
        return when {
            "138" in combined || "ni act" in combined -> "NI Act Sec 138"
            "writ" in combined || "w.p" in combined || "wp(" in combined -> "Writ"
            "family" in combined || "hma" in combined || "divorce" in combined || Regex("\\bmat\\b").containsMatchIn(combined) -> "Family"
            "consumer" in combined || "dcdrc" in combined || "ncdrc" in combined -> "Consumer"
            "arbitration" in combined || Regex("\\barb\\b").containsMatchIn(combined) -> "Arbitration"
            "labour" in combined || "labor" in combined || "id act" in combined -> "Labour"
            Regex("\\bcr\\.?\\s").containsMatchIn(combined) ||
                Regex("\\bcri\\.?\\b").containsMatchIn(combined) ||
                "criminal" in combined ||
                "session case" in combined ||
                "sessions" in combined ||
                "bail" in combined ||
                "final report" in combined ||
                "warrant or summons" in combined -> "Criminal"
            else -> "Civil"
        }
    }

    fun parseJson(raw: String): List<CaseEntity> {
        val cleaned = raw.removePrefix("\uFEFF").trim()
        val root = JsonParser.parseString(cleaned)
        val rawItems = when {
            root.isJsonArray -> root.asJsonArray.toList()
            root.isJsonObject -> {
                val obj = root.asJsonObject
                val arr = obj.getAsJsonArray("myCases")
                    ?: obj.getAsJsonArray("my_cases")
                    ?: obj.getAsJsonArray("cases")
                    ?: obj.getAsJsonArray("data")
                    ?: obj.getAsJsonArray("caseList")
                    ?: obj.getAsJsonArray("records")
                arr?.toList() ?: listOf(obj)
            }
            else -> error("Invalid eCourts backup content")
        }

        return rawItems.mapIndexedNotNull { idx, el ->
            val obj = unwrapObject(el) ?: return@mapIndexedNotNull null
            val cnr = optString(obj, listOf("cino", "cnr_number", "cnr", "CNR")).uppercase()
            val pet = optString(
                obj,
                listOf("pet_name", "petparty_name", "petitioner", "petitioner_name", "complainant", "lpetparty_name")
            )
            val res = optString(
                obj,
                listOf("res_name", "resparty_name", "respondent", "respondent_name", "accused", "lresparty_name")
            )
            val title = optString(obj, listOf("case_title", "caseTitle", "title", "case_name"))
                .ifBlank {
                    listOf(pet, res).filter { it.isNotBlank() }.joinToString(" vs. ")
                }
                .ifBlank {
                    if (cnr.isNotBlank()) "eCourts Case $cnr" else "Imported Matter #${idx + 1}"
                }

            val rawType = optString(obj, listOf("type_name", "case_type", "caseType", "fil_type_name", "ltype_name"))
            val rawRegNo = optString(obj, listOf("reg_no", "caseNumber", "registration_no", "case_no"), ignoreZero = true)
                .ifBlank { optString(obj, listOf("fil_no"), ignoreZero = true) }
            val caseNumber = when {
                rawRegNo.isBlank() -> "EC/${idx + 1}"
                rawType.isNotBlank() && !rawRegNo.contains(rawType, ignoreCase = true) -> "$rawType/$rawRegNo"
                else -> rawRegNo
            }
            val caseYear = optString(obj, listOf("reg_year", "case_year", "caseYear", "Year"), ignoreZero = true)
                .ifBlank { optString(obj, listOf("fil_year"), ignoreZero = true) }
                .ifBlank {
                    if (Regex("^\\w{12}\\d{4}$").matches(cnr)) cnr.takeLast(4)
                    else LocalDate.now().year.toString()
                }

            val baseCourt = optString(
                obj,
                listOf("court_name", "establishment_name", "est_name", "courtName", "establishment", "lestablishment_name")
            ).ifBlank { "District & Sessions Court" }
            val district = optString(obj, listOf("district_name", "ldistrict_name"))
            val courtName = if (district.isNotBlank() && !baseCourt.contains(district, ignoreCase = true)) {
                "$baseCourt, $district"
            } else {
                baseCourt
            }

            val rawStatus = optString(obj, listOf("case_status", "status", "Status"))
            val dispName = optString(obj, listOf("disp_name", "ldisp_name"))
            val dateOfDecision = normalizeDateIso(optString(obj, listOf("date_of_decision", "decision_date")))
            val lastDate = normalizeDateIso(optString(obj, listOf("date_last_list", "last_list_date")))
            val nextDate = normalizeDateIso(optString(obj, listOf("date_next_list", "next_date", "next_hearing_date")))
                .ifBlank { dateOfDecision }
                .ifBlank { lastDate }
            val baseNote = optString(obj, listOf("note", "notes", "remarks"))
            val notes = buildList {
                if (baseNote.isNotBlank()) add(baseNote)
                if (dispName.isNotBlank() && !baseNote.contains(dispName, ignoreCase = true)) {
                    add(if (dateOfDecision.isNotBlank()) "Disposition ($dateOfDecision): $dispName" else "Disposition: $dispName")
                }
            }.joinToString("\n")

            CaseEntity(
                caseTitle = title,
                caseNumber = caseNumber,
                caseYear = caseYear,
                cnrNumber = cnr,
                courtName = courtName,
                courtroomNumber = optString(obj, listOf("court_no_desg_name", "court_no", "courtroom", "desgname", "lcourt_no_desg_name")),
                caseType = inferType(rawType, caseNumber),
                applicableActs = optString(obj, listOf("under_acts", "act", "acts", "applicableActs")),
                caseStage = inferStage(optString(obj, listOf("purpose_name", "stage", "case_stage", "lpurpose_name"))),
                clientName = pet.ifBlank { "Client (eCourts)" },
                clientPhone = optString(obj, listOf("client_phone", "mobile")),
                opposingParty = res,
                opposingCounsel = optString(obj, listOf("res_adv", "opposing_counsel")),
                filingDate = normalizeDateIso(optString(obj, listOf("date_of_filing", "filing_date"))),
                nextHearingDate = nextDate,
                status = inferStatus(rawStatus, dateOfDecision, dispName),
                notesStrategy = notes
            )
        }
    }
}

class BackupManager(
    private val context: Context,
    private val dao: AdvocateDao
) {
    private val gson = GsonBuilder().setPrettyPrinting().create()

    suspend fun exportToJsonUri(uri: Uri): Result<Int> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = DatabaseBackupPayload(
                cases = dao.getAllCasesOnce(),
                hearings = dao.getAllHearingsOnce(),
                payments = dao.getAllPaymentsOnce(),
                expenses = dao.getAllExpensesOnce(),
                documents = dao.getAllDocumentsOnce()
            )
            context.contentResolver.openOutputStream(uri)?.use { out ->
                out.write(gson.toJson(payload).toByteArray(Charsets.UTF_8))
            } ?: error("Unable to open output stream")
            payload.cases.size
        }
    }

    suspend fun importFromJsonUri(uri: Uri, replaceExisting: Boolean): Result<Int> =
        withContext(Dispatchers.IO) {
            runCatching {
                val json = context.contentResolver.openInputStream(uri)?.use { input ->
                    input.bufferedReader().readText()
                } ?: error("Unable to read backup file")

                val payload = gson.fromJson(json, DatabaseBackupPayload::class.java)
                dao.restoreFullSnapshot(
                    cases = payload.cases,
                    hearings = payload.hearings,
                    payments = payload.payments,
                    expenses = payload.expenses,
                    documents = payload.documents,
                    replaceExisting = replaceExisting
                )
                payload.cases.size
            }
        }

    suspend fun exportCasesToCsvUri(uri: Uri): Result<Int> = withContext(Dispatchers.IO) {
        runCatching {
            val cases = dao.getAllCasesOnce()
            val header = "ID,Case Title,Case No,Year,CNR,Court,Courtroom,Type,Acts,Stage,Client,Phone,Next Hearing,Status,Agreed Fee\n"
            val rows = cases.joinToString("\n") { c ->
                listOf(
                    c.id.toString(),
                    c.caseTitle,
                    c.caseNumber,
                    c.caseYear,
                    c.cnrNumber,
                    c.courtName,
                    c.courtroomNumber,
                    c.caseType,
                    c.applicableActs,
                    c.caseStage.label,
                    c.clientName,
                    c.clientPhone,
                    c.nextHearingDate,
                    c.status.name,
                    c.totalAgreedFee.toString()
                ).joinToString(",") { field -> "\"${field.replace("\"", "\"\"")}\"" }
            }
            context.contentResolver.openOutputStream(uri)?.use { out ->
                out.write((header + rows).toByteArray(Charsets.UTF_8))
            } ?: error("Unable to open CSV output stream")
            cases.size
        }
    }

    suspend fun importFromEcourtsBackupUri(
        uri: Uri,
        updateExistingByCnr: Boolean = false
    ): Result<Int> = withContext(Dispatchers.IO) {
        runCatching {
            val raw = context.contentResolver.openInputStream(uri)?.use { input ->
                input.bufferedReader().readText()
            } ?: error("Unable to read eCourts backup file")

            val parsed = EcourtsBackupParser.parseJson(raw)
            val existingByCnr = dao.getAllCasesOnce()
                .filter { it.cnrNumber.isNotBlank() }
                .associateBy { it.cnrNumber.uppercase() }

            var importedCount = 0
            parsed.forEach { incoming ->
                val existing = if (incoming.cnrNumber.isNotBlank()) {
                    existingByCnr[incoming.cnrNumber.uppercase()]
                } else {
                    null
                }
                if (existing != null && !updateExistingByCnr) return@forEach

                val entity = if (existing != null) {
                    existing.copy(
                        caseTitle = incoming.caseTitle,
                        courtName = incoming.courtName,
                        courtroomNumber = incoming.courtroomNumber.ifBlank { existing.courtroomNumber },
                        applicableActs = incoming.applicableActs.ifBlank { existing.applicableActs },
                        caseStage = incoming.caseStage,
                        nextHearingDate = incoming.nextHearingDate.ifBlank { existing.nextHearingDate },
                        status = incoming.status,
                        notesStrategy = incoming.notesStrategy.ifBlank { existing.notesStrategy },
                        updatedAt = System.currentTimeMillis()
                    )
                } else {
                    incoming
                }
                dao.upsertCase(entity)
                importedCount++
            }
            importedCount
        }
    }
}
