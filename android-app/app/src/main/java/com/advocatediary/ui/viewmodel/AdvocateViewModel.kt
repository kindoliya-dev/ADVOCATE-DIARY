package com.advocatediary.ui.viewmodel

import android.app.Application
import android.net.Uri
import android.provider.OpenableColumns
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.advocatediary.data.backup.BackupManager
import com.advocatediary.data.local.AdvocateDatabase
import com.advocatediary.data.local.entity.CaseDocumentEntity
import com.advocatediary.data.local.entity.CaseEntity
import com.advocatediary.data.local.entity.CaseExpenseEntity
import com.advocatediary.data.local.entity.CaseStage
import com.advocatediary.data.local.entity.CaseStatus
import com.advocatediary.data.local.entity.CaseWithDetails
import com.advocatediary.data.local.entity.FeePaymentEntity
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.File
import java.time.LocalDate

data class DashboardSummary(
    val todayCount: Int = 0,
    val tomorrowCount: Int = 0,
    val activeCount: Int = 0,
    val pendingJudgmentsCount: Int = 0
)

data class FilterState(
    val query: String = "",
    val courtName: String = "ALL",
    val status: CaseStatus? = null,
    val stage: CaseStage? = null
)

@OptIn(ExperimentalCoroutinesApi::class)
class AdvocateViewModel(application: Application) : AndroidViewModel(application) {
    private val dao = AdvocateDatabase.getInstance(application).advocateDao()
    val backupManager = BackupManager(application, dao)

    private val todayIso = LocalDate.now().toString()
    private val tomorrowIso = LocalDate.now().plusDays(1).toString()

    val todayHearings: StateFlow<List<CaseEntity>> =
        dao.observeCasesForDate(todayIso)
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val tomorrowHearings: StateFlow<List<CaseEntity>> =
        dao.observeCasesForDate(tomorrowIso)
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val allCases: StateFlow<List<CaseEntity>> =
        dao.observeAllCases()
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val dashboardSummary: StateFlow<DashboardSummary> = combine(
        todayHearings,
        tomorrowHearings,
        dao.observeActiveCount(),
        dao.observePendingJudgmentsCount()
    ) { today, tomorrow, active, judgments ->
        DashboardSummary(
            todayCount = today.size,
            tomorrowCount = tomorrow.size,
            activeCount = active,
            pendingJudgmentsCount = judgments
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), DashboardSummary())

    private val _filterState = MutableStateFlow(FilterState())
    val filterState: StateFlow<FilterState> = _filterState.asStateFlow()

    val filteredCases: StateFlow<List<CaseEntity>> = _filterState.flatMapLatest { filter ->
        dao.searchAndFilterCases(
            query = filter.query.trim(),
            court = filter.courtName,
            status = filter.status,
            stage = filter.stage
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun observeCaseDetail(caseId: Long): Flow<CaseWithDetails?> =
        dao.observeCaseWithDetails(caseId)

    suspend fun getCaseById(caseId: Long): CaseEntity? = dao.getCaseByIdOnce(caseId)

    fun updateFilter(transform: (FilterState) -> FilterState) {
        _filterState.update(transform)
    }

    fun saveCase(caseEntity: CaseEntity, onSaved: (Long) -> Unit = {}) {
        viewModelScope.launch {
            val id = dao.upsertCase(caseEntity.copy(updatedAt = System.currentTimeMillis()))
            onSaved(id)
        }
    }

    fun deleteCase(caseEntity: CaseEntity, onDeleted: () -> Unit = {}) {
        viewModelScope.launch {
            dao.deleteCase(caseEntity)
            onDeleted()
        }
    }

    fun quickUpdateNextDate(
        caseEntity: CaseEntity,
        newStage: CaseStage,
        proceedingSummary: String,
        judgeRemark: String,
        nextDateIso: String
    ) {
        viewModelScope.launch {
            dao.logHearingAndUpdateNextDate(
                caseEntity = caseEntity,
                proceedingDate = todayIso,
                newStage = newStage,
                proceedingSummary = proceedingSummary,
                judgeRemark = judgeRemark,
                nextDateIso = nextDateIso
            )
        }
    }

    fun addFeePayment(caseId: Long, amount: Double, dateIso: String, mode: String, note: String) {
        viewModelScope.launch {
            dao.insertFeePayment(
                FeePaymentEntity(
                    caseId = caseId,
                    amount = amount,
                    paymentDate = dateIso,
                    paymentMode = mode,
                    referenceNote = note
                )
            )
        }
    }

    fun addExpense(caseId: Long, title: String, amount: Double, dateIso: String) {
        viewModelScope.launch {
            dao.insertExpense(
                CaseExpenseEntity(
                    caseId = caseId,
                    title = title,
                    amount = amount,
                    expenseDate = dateIso
                )
            )
        }
    }

    fun attachDocumentFromUri(caseId: Long, uri: Uri, category: String) {
        viewModelScope.launch {
            val context = getApplication<Application>()
            val resolver = context.contentResolver
            val mimeType = resolver.getType(uri) ?: "application/octet-stream"
            var rawName = "document_${System.currentTimeMillis()}"
            var sizeBytes = 0L

            resolver.query(uri, null, null, null, null)?.use { cursor ->
                val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (cursor.moveToFirst()) {
                    if (nameIdx >= 0) rawName = cursor.getString(nameIdx)
                    if (sizeIdx >= 0) sizeBytes = cursor.getLong(sizeIdx)
                }
            }

            // Sanitize filename to prevent path traversal outside internal case_docs dir
            val safeName = File(rawName).name.replace(Regex("[^a-zA-Z0-9._-]"), "_")
            val docsDir = File(context.filesDir, "case_docs/$caseId").apply { mkdirs() }
            val destFile = File(docsDir, "${System.currentTimeMillis()}_$safeName")
            resolver.openInputStream(uri)?.use { input ->
                destFile.outputStream().use { output -> input.copyTo(output) }
            }

            dao.insertDocument(
                CaseDocumentEntity(
                    caseId = caseId,
                    fileName = safeName,
                    localFilePath = destFile.absolutePath,
                    mimeType = mimeType,
                    category = category,
                    fileSizeBytes = sizeBytes
                )
            )
        }
    }
}
