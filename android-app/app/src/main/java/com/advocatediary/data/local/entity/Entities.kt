package com.advocatediary.data.local.entity

import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import androidx.room.Relation

enum class CaseStatus { ACTIVE, DISPOSED, STAYED, DISMISSED }

enum class CaseStage(val label: String) {
    ADMISSION("Admission"),
    NOTICE("Notice"),
    PLEADINGS("Pleadings"),
    FRAMING_OF_CHARGES("Framing of Charges"),
    EVIDENCE("Evidence"),
    CROSS_EXAMINATION("Cross-Examination"),
    ARGUMENTS("Arguments"),
    JUDGMENT_ORDER("Judgment/Order")
}

@Entity(
    tableName = "cases",
    indices = [
        Index(value = ["nextHearingDate"]),
        Index(value = ["cnrNumber"], unique = false),
        Index(value = ["status"])
    ]
)
data class CaseEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val caseTitle: String,
    val caseNumber: String,
    val caseYear: String,
    val cnrNumber: String,
    val courtName: String,
    val courtroomNumber: String,
    val caseType: String,
    val applicableActs: String,
    val caseStage: CaseStage,
    val clientName: String,
    val clientPhone: String,
    val opposingParty: String,
    val opposingCounsel: String,
    val filingDate: String,
    val nextHearingDate: String,
    val status: CaseStatus = CaseStatus.ACTIVE,
    val totalAgreedFee: Double = 0.0,
    val notesStrategy: String = "",
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "hearings",
    foreignKeys = [
        ForeignKey(
            entity = CaseEntity::class,
            parentColumns = ["id"],
            childColumns = ["caseId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("caseId"), Index("hearingDate")]
)
data class HearingEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val caseId: Long,
    val hearingDate: String,
    val stageAtHearing: CaseStage,
    val proceedingSummary: String,
    val judgeRemark: String,
    val nextDateAssigned: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "fee_payments",
    foreignKeys = [
        ForeignKey(
            entity = CaseEntity::class,
            parentColumns = ["id"],
            childColumns = ["caseId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("caseId")]
)
data class FeePaymentEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val caseId: Long,
    val amount: Double,
    val paymentDate: String,
    val paymentMode: String,
    val referenceNote: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "case_expenses",
    foreignKeys = [
        ForeignKey(
            entity = CaseEntity::class,
            parentColumns = ["id"],
            childColumns = ["caseId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("caseId")]
)
data class CaseExpenseEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val caseId: Long,
    val title: String,
    val amount: Double,
    val expenseDate: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(
    tableName = "case_documents",
    foreignKeys = [
        ForeignKey(
            entity = CaseEntity::class,
            parentColumns = ["id"],
            childColumns = ["caseId"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index("caseId")]
)
data class CaseDocumentEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val caseId: Long,
    val fileName: String,
    val localFilePath: String,
    val mimeType: String,
    val category: String,
    val fileSizeBytes: Long,
    val uploadedAt: Long = System.currentTimeMillis()
)

data class CaseWithDetails(
    @Embedded val legalCase: CaseEntity,
    @Relation(parentColumn = "id", entityColumn = "caseId")
    val hearings: List<HearingEntity>,
    @Relation(parentColumn = "id", entityColumn = "caseId")
    val feePayments: List<FeePaymentEntity>,
    @Relation(parentColumn = "id", entityColumn = "caseId")
    val expenses: List<CaseExpenseEntity>,
    @Relation(parentColumn = "id", entityColumn = "caseId")
    val documents: List<CaseDocumentEntity>
)
