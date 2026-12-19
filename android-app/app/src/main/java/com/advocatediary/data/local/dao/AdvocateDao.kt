package com.advocatediary.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import com.advocatediary.data.local.entity.CaseDocumentEntity
import com.advocatediary.data.local.entity.CaseEntity
import com.advocatediary.data.local.entity.CaseExpenseEntity
import com.advocatediary.data.local.entity.CaseStage
import com.advocatediary.data.local.entity.CaseStatus
import com.advocatediary.data.local.entity.CaseWithDetails
import com.advocatediary.data.local.entity.FeePaymentEntity
import com.advocatediary.data.local.entity.HearingEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface AdvocateDao {

    @Query("SELECT * FROM cases ORDER BY nextHearingDate ASC, caseTitle ASC")
    fun observeAllCases(): Flow<List<CaseEntity>>

    @Query("SELECT * FROM cases WHERE nextHearingDate = :dateIso AND status = 'ACTIVE' ORDER BY courtName ASC")
    fun observeCasesForDate(dateIso: String): Flow<List<CaseEntity>>

    @Query("SELECT * FROM cases WHERE nextHearingDate = :dateIso AND status = 'ACTIVE'")
    suspend fun getCasesForDateOnce(dateIso: String): List<CaseEntity>

    @Query("SELECT COUNT(*) FROM cases WHERE status = 'ACTIVE'")
    fun observeActiveCount(): Flow<Int>

    @Query("SELECT COUNT(*) FROM cases WHERE status = 'ACTIVE' AND caseStage = 'JUDGMENT_ORDER'")
    fun observePendingJudgmentsCount(): Flow<Int>

    @Query("SELECT * FROM cases WHERE id = :caseId LIMIT 1")
    suspend fun getCaseByIdOnce(caseId: Long): CaseEntity?

    @Transaction
    @Query("SELECT * FROM cases WHERE id = :caseId")
    fun observeCaseWithDetails(caseId: Long): Flow<CaseWithDetails?>

    @Query("""
        SELECT * FROM cases
        WHERE (:query = '' OR caseTitle LIKE '%' || :query || '%'
            OR cnrNumber LIKE '%' || :query || '%'
            OR caseNumber LIKE '%' || :query || '%'
            OR clientName LIKE '%' || :query || '%')
          AND (:court = 'ALL' OR courtName = :court)
          AND (:status IS NULL OR status = :status)
          AND (:stage IS NULL OR caseStage = :stage)
        ORDER BY nextHearingDate ASC
    """)
    fun searchAndFilterCases(
        query: String,
        court: String,
        status: CaseStatus?,
        stage: CaseStage?
    ): Flow<List<CaseEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCase(caseEntity: CaseEntity): Long

    @Update
    suspend fun updateCase(caseEntity: CaseEntity)

    @Delete
    suspend fun deleteCase(caseEntity: CaseEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertHearing(hearing: HearingEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertFeePayment(payment: FeePaymentEntity): Long

    @Delete
    suspend fun deleteFeePayment(payment: FeePaymentEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertExpense(expense: CaseExpenseEntity): Long

    @Delete
    suspend fun deleteExpense(expense: CaseExpenseEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDocument(document: CaseDocumentEntity): Long

    @Delete
    suspend fun deleteDocument(document: CaseDocumentEntity)

    @Transaction
    suspend fun logHearingAndUpdateNextDate(
        caseEntity: CaseEntity,
        proceedingDate: String,
        newStage: CaseStage,
        proceedingSummary: String,
        judgeRemark: String,
        nextDateIso: String
    ) {
        insertHearing(
            HearingEntity(
                caseId = caseEntity.id,
                hearingDate = proceedingDate,
                stageAtHearing = newStage,
                proceedingSummary = proceedingSummary,
                judgeRemark = judgeRemark,
                nextDateAssigned = nextDateIso
            )
        )
        updateCase(
            caseEntity.copy(
                caseStage = newStage,
                nextHearingDate = nextDateIso,
                updatedAt = System.currentTimeMillis()
            )
        )
    }

    @Query("SELECT * FROM cases")
    suspend fun getAllCasesOnce(): List<CaseEntity>

    @Query("SELECT * FROM hearings")
    suspend fun getAllHearingsOnce(): List<HearingEntity>

    @Query("SELECT * FROM fee_payments")
    suspend fun getAllPaymentsOnce(): List<FeePaymentEntity>

    @Query("SELECT * FROM case_expenses")
    suspend fun getAllExpensesOnce(): List<CaseExpenseEntity>

    @Query("SELECT * FROM case_documents")
    suspend fun getAllDocumentsOnce(): List<CaseDocumentEntity>

    @Transaction
    suspend fun restoreFullSnapshot(
        cases: List<CaseEntity>,
        hearings: List<HearingEntity>,
        payments: List<FeePaymentEntity>,
        expenses: List<CaseExpenseEntity>,
        documents: List<CaseDocumentEntity>,
        replaceExisting: Boolean
    ) {
        if (replaceExisting) {
            clearDocuments()
            clearExpenses()
            clearPayments()
            clearHearings()
            clearCases()
        }
        cases.forEach { upsertCase(it) }
        hearings.forEach { insertHearing(it) }
        payments.forEach { insertFeePayment(it) }
        expenses.forEach { insertExpense(it) }
        documents.forEach { insertDocument(it) }
    }

    @Query("DELETE FROM cases") suspend fun clearCases()
    @Query("DELETE FROM hearings") suspend fun clearHearings()
    @Query("DELETE FROM fee_payments") suspend fun clearPayments()
    @Query("DELETE FROM case_expenses") suspend fun clearExpenses()
    @Query("DELETE FROM case_documents") suspend fun clearDocuments()
}
