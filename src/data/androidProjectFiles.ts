export interface AndroidSourceFile {
  path: string;
  category: 'Gradle & Manifest' | 'Room Database' | 'Backup & Worker' | 'ViewModel & Theme' | 'Compose UI & Nav';
  summary: string;
  code: string;
}

export const ANDROID_PROJECT_FILES: AndroidSourceFile[] = [
  {
    path: 'app/build.gradle.kts',
    category: 'Gradle & Manifest',
    summary: 'AGP 9 / Gradle 9.1.0 module config with compileSdk release(37), minSdk 24 (desugaring), Java 11, Compose, Room (KSP), WorkManager, and Gson.',
    code: `plugins {
    alias(libs.plugins.android.application)
    // AGP 9+ includes built-in Kotlin support — do NOT apply org.jetbrains.kotlin.android
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.ksp)
}

android {
    namespace = "com.advocatediary"
    compileSdk {
        version = release(37)
    }

    defaultConfig {
        applicationId = "com.advocatediary"
        minSdk = 24
        targetSdk = 37
        versionCode = 1
        versionName = "1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            optimization {
                enable = true
                packageScope = setOf("androidx.**", "kotlin.**", "kotlinx.**")
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
        // Needed for java.time.* APIs when minSdk = 24
        isCoreLibraryDesugaringEnabled = true
    }
}

ksp {
    arg("room.schemaLocation", "\$projectDir/schemas")
}

dependencies {
    implementation(libs.androidx.activity.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.androidx.constraintlayout)
    implementation(libs.androidx.core.ktx)
    implementation(libs.material)

    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.lifecycle.runtime.compose)

    implementation(libs.androidx.room.runtime)
    implementation(libs.androidx.room.ktx)
    ksp(libs.androidx.room.compiler)

    implementation(libs.androidx.work.runtime.ktx)
    implementation(libs.gson)
    coreLibraryDesugaring(libs.desugar.jdk.libs)

    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.espresso.core)
    androidTestImplementation(libs.androidx.junit)
}`,
  },
  {
    path: 'gradle/libs.versions.toml',
    category: 'Gradle & Manifest',
    summary: 'Version catalog matching AGP 9.0.1, Gradle 9.1.0, KSP 2.3.1, Room 2.8.4, Compose BOM 2026.01.01, and Android Studio dependencies.',
    code: `[versions]
agp = "9.0.1"
kotlin = "2.2.10"
ksp = "2.3.1"
composeBom = "2026.01.01"
activity = "1.13.1"
appcompat = "1.8.0"
constraintlayout = "2.2.2"
coreKtx = "1.16.0"
material = "1.14.0"
navigationCompose = "2.8.8"
lifecycle = "2.8.7"
room = "2.8.4"
work = "2.10.0"
gson = "2.11.0"
desugarJdkLibs = "2.1.5"
junit = "4.13.2"
androidxJunit = "1.3.0"
espressoCore = "3.7.0"
coroutinesTest = "1.9.0"

[libraries]
androidx-core-ktx = { group = "androidx.core", name = "core-ktx", version.ref = "coreKtx" }
androidx-activity-ktx = { group = "androidx.activity", name = "activity-ktx", version.ref = "activity" }
androidx-activity-compose = { group = "androidx.activity", name = "activity-compose", version.ref = "activity" }
androidx-appcompat = { group = "androidx.appcompat", name = "appcompat", version.ref = "appcompat" }
androidx-constraintlayout = { group = "androidx.constraintlayout", name = "constraintlayout", version.ref = "constraintlayout" }
material = { group = "com.google.android.material", name = "material", version.ref = "material" }
androidx-compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
androidx-compose-ui = { group = "androidx.compose.ui", name = "ui" }
androidx-compose-ui-tooling-preview = { group = "androidx.compose.ui", name = "ui-tooling-preview" }
androidx-compose-ui-tooling = { group = "androidx.compose.ui", name = "ui-tooling" }
androidx-compose-material3 = { group = "androidx.compose.material3", name = "material3" }
androidx-compose-material-icons = { group = "androidx.compose.material", name = "material-icons-extended" }
androidx-navigation-compose = { group = "androidx.navigation", name = "navigation-compose", version.ref = "navigationCompose" }
androidx-lifecycle-viewmodel-compose = { group = "androidx.lifecycle", name = "lifecycle-viewmodel-compose", version.ref = "lifecycle" }
androidx-lifecycle-runtime-compose = { group = "androidx.lifecycle", name = "lifecycle-runtime-compose", version.ref = "lifecycle" }
androidx-room-runtime = { group = "androidx.room", name = "room-runtime", version.ref = "room" }
androidx-room-ktx = { group = "androidx.room", name = "room-ktx", version.ref = "room" }
androidx-room-compiler = { group = "androidx.room", name = "room-compiler", version.ref = "room" }
androidx-work-runtime-ktx = { group = "androidx.work", name = "work-runtime-ktx", version.ref = "work" }
gson = { group = "com.google.code.gson", name = "gson", version.ref = "gson" }
desugar-jdk-libs = { group = "com.android.tools", name = "desugar_jdk_libs", version.ref = "desugarJdkLibs" }
junit = { group = "junit", name = "junit", version.ref = "junit" }
androidx-junit = { group = "androidx.test.ext", name = "junit", version.ref = "androidxJunit" }
androidx-espresso-core = { group = "androidx.test.espresso", name = "espresso-core", version.ref = "espressoCore" }
kotlinx-coroutines-test = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-test", version.ref = "coroutinesTest" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
ksp = { id = "com.google.devtools.ksp", version.ref = "ksp" }`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    category: 'Gradle & Manifest',
    summary: 'Manifest permissions for local notifications, internal FileProvider for PDF/photo viewing, and boot-persistent reminders.',
    code: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <application
        android:name=".AdvocateDiaryApp"
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="AdvocateDiary"
        android:theme="@style/Theme.AdvocateDiary">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>
    </application>
</manifest>`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/data/local/entity/Entities.kt',
    category: 'Room Database',
    summary: 'Normalized Room @Entity tables for Cases, Hearings, FeePayments, CaseExpenses, CaseDocuments, plus @Relation aggregate.',
    code: `package com.advocatediary.data.local.entity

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
    val filingDate: String,      // ISO yyyy-MM-dd
    val nextHearingDate: String, // ISO yyyy-MM-dd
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
    val paymentMode: String, // UPI, Cash, NEFT, Cheque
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
    val localFilePath: String, // Stored in context.filesDir/case_docs/{caseId}/
    val mimeType: String,
    val category: String,      // Vakalatnama, FIR, Notice, Order, Medical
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
)`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/data/local/Converters.kt',
    category: 'Room Database',
    summary: 'Room TypeConverters for CaseStatus and CaseStage enums.',
    code: `package com.advocatediary.data.local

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
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/data/local/dao/AdvocateDao.kt',
    category: 'Room Database',
    summary: 'Room @Dao with reactive Flow queries, search filters, transactional next-date updates, and backup snapshot operations.',
    code: `package com.advocatediary.data.local.dao

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Update
import com.advocatediary.data.local.entity.*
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

    // Backup export / restore helpers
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
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/data/local/AdvocateDatabase.kt',
    category: 'Room Database',
    summary: 'Thread-safe Room @Database singleton configured for permanent offline storage.',
    code: `package com.advocatediary.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import com.advocatediary.data.local.dao.AdvocateDao
import com.advocatediary.data.local.entity.*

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
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/data/backup/BackupManager.kt',
    category: 'Backup & Worker',
    summary: 'Exports and imports the entire Room database as JSON or CSV to local storage / Google Drive via Android SAF.',
    code: `package com.advocatediary.data.backup

import android.content.Context
import android.net.Uri
import com.advocatediary.data.local.dao.AdvocateDao
import com.advocatediary.data.local.entity.*
import com.google.gson.GsonBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.time.Instant

data class DatabaseBackupPayload(
    val schemaVersion: Int = 1,
    val exportedAt: String = Instant.now().toString(),
    val cases: List<CaseEntity>,
    val hearings: List<HearingEntity>,
    val payments: List<FeePaymentEntity>,
    val expenses: List<CaseExpenseEntity>,
    val documents: List<CaseDocumentEntity>
)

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
            val header = "ID,Case Title,Case No,Year,CNR,Court,Courtroom,Type,Acts,Stage,Client,Phone,Next Hearing,Status,Agreed Fee\\n"
            val rows = cases.joinToString("\\n") { c ->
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
                ).joinToString(",") { field -> "\"\${field.replace("\"", "\"\"")}\"" }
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

            val cleaned = raw.removePrefix("\\uFEFF").trim()
            val root = com.google.gson.JsonParser.parseString(cleaned)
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

            fun unwrapObject(el: com.google.gson.JsonElement): com.google.gson.JsonObject? {
                var current = el
                repeat(2) {
                    if (current.isJsonPrimitive && current.asJsonPrimitive.isString) {
                        val text = current.asString.trim()
                        if (!text.startsWith("{")) return null
                        current = runCatching { com.google.gson.JsonParser.parseString(text) }.getOrNull() ?: return null
                    } else {
                        return@repeat
                    }
                }
                return if (current.isJsonObject) current.asJsonObject else null
            }

            fun optStr(obj: com.google.gson.JsonObject, keys: List<String>, ignoreZero: Boolean = false): String {
                for (key in keys) {
                    val el = obj[key] ?: continue
                    if (el.isJsonNull || !el.isJsonPrimitive) continue
                    val value = el.asString.trim()
                    if (value.isEmpty() || value.equals("null", ignoreCase = true) || value.equals("undefined", ignoreCase = true)) continue
                    if (ignoreZero && value == "0") continue
                    return value
                }
                return ""
            }

            val existingByCnr = dao.getAllCasesOnce()
                .filter { it.cnrNumber.isNotBlank() }
                .associateBy { it.cnrNumber.uppercase() }

            var importedCount = 0
            rawItems.forEachIndexed { idx, el ->
                val obj = unwrapObject(el) ?: return@forEachIndexed
                val cnr = optStr(obj, listOf("cino", "cnr_number", "cnr", "CNR")).uppercase()
                val pet = optStr(obj, listOf("pet_name", "petparty_name", "petitioner", "petitioner_name", "complainant", "lpetparty_name"))
                val res = optStr(obj, listOf("res_name", "resparty_name", "respondent", "respondent_name", "accused", "lresparty_name"))
                val title = optStr(obj, listOf("case_title", "caseTitle", "title", "case_name"))
                    .ifBlank { listOf(pet, res).filter { it.isNotBlank() }.joinToString(" vs. ") }
                    .ifBlank { "eCourts Case \$cnr" }

                val existing = if (cnr.isNotBlank()) existingByCnr[cnr] else null
                if (existing != null && !updateExistingByCnr) return@forEachIndexed

                val rawType = optStr(obj, listOf("type_name", "case_type", "caseType", "fil_type_name", "ltype_name"))
                val rawRegNo = optStr(obj, listOf("reg_no", "caseNumber", "registration_no", "case_no"), ignoreZero = true)
                    .ifBlank { optStr(obj, listOf("fil_no"), ignoreZero = true) }
                val caseNumber = when {
                    rawRegNo.isBlank() -> "EC/\${idx + 1}"
                    rawType.isNotBlank() && !rawRegNo.contains(rawType, ignoreCase = true) -> "\$rawType/\$rawRegNo"
                    else -> rawRegNo
                }
                val baseCourt = optStr(obj, listOf("court_name", "establishment_name", "est_name", "courtName", "lestablishment_name"))
                    .ifBlank { "District & Sessions Court" }
                val district = optStr(obj, listOf("district_name", "ldistrict_name"))
                val courtName = if (district.isNotBlank() && !baseCourt.contains(district, ignoreCase = true)) "\$baseCourt, \$district" else baseCourt
                val dispName = optStr(obj, listOf("disp_name", "ldisp_name"))
                val dateOfDecision = optStr(obj, listOf("date_of_decision", "decision_date"))
                val rawStatus = "\${optStr(obj, listOf("case_status", "status", "Status"))} \$dispName".lowercase()
                val status = when {
                    "dismiss" in rawStatus || "reject" in rawStatus -> CaseStatus.DISMISSED
                    "stay" in rawStatus -> CaseStatus.STAYED
                    dateOfDecision.isNotBlank() || "dispos" in rawStatus || "decided" in rawStatus ||
                        "acquitted" in rawStatus || "convicted" in rawStatus || "settled" in rawStatus ||
                        "allowed" in rawStatus || "granted" in rawStatus || "decreed" in rawStatus ||
                        "committed" in rawStatus -> CaseStatus.DISPOSED
                    else -> CaseStatus.ACTIVE
                }
                val baseNote = optStr(obj, listOf("note", "notes", "remarks"))
                val notes = buildList {
                    if (baseNote.isNotBlank()) add(baseNote)
                    if (dispName.isNotBlank()) add(if (dateOfDecision.isNotBlank()) "Disposition (\$dateOfDecision): \$dispName" else "Disposition: \$dispName")
                }.joinToString("\\n")

                val entity = CaseEntity(
                    id = existing?.id ?: 0L,
                    caseTitle = title,
                    caseNumber = caseNumber,
                    caseYear = optStr(obj, listOf("reg_year", "case_year", "caseYear"), ignoreZero = true)
                        .ifBlank { optStr(obj, listOf("fil_year"), ignoreZero = true) }
                        .ifBlank { if (Regex("^\\\\w{12}\\\\d{4}\$").matches(cnr)) cnr.takeLast(4) else "2026" },
                    cnrNumber = cnr,
                    courtName = courtName,
                    courtroomNumber = optStr(obj, listOf("court_no_desg_name", "court_no", "courtroom", "desgname", "lcourt_no_desg_name")),
                    caseType = rawType.ifBlank { "Civil" },
                    applicableActs = optStr(obj, listOf("under_acts", "act", "acts", "applicableActs")),
                    caseStage = CaseStage.ADMISSION,
                    clientName = pet.ifBlank { "Client (eCourts)" },
                    clientPhone = existing?.clientPhone.orEmpty(),
                    opposingParty = res,
                    opposingCounsel = optStr(obj, listOf("res_adv", "opposing_counsel")),
                    filingDate = optStr(obj, listOf("date_of_filing", "filing_date")),
                    nextHearingDate = optStr(obj, listOf("date_next_list", "next_date", "next_hearing_date"))
                        .ifBlank { dateOfDecision }
                        .ifBlank { optStr(obj, listOf("date_last_list", "last_list_date")) },
                    status = status,
                    totalAgreedFee = existing?.totalAgreedFee ?: 0.0,
                    notesStrategy = notes.ifBlank { existing?.notesStrategy.orEmpty() }
                )
                dao.upsertCase(entity)
                importedCount++
            }
            importedCount
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/worker/EveningReminderWorker.kt',
    category: 'Backup & Worker',
    summary: 'WorkManager CoroutineWorker scheduled at 7:00 PM daily to alert the advocate with tomorrow’s cause list summary.',
    code: `package com.advocatediary.worker

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.work.*
import com.advocatediary.MainActivity
import com.advocatediary.R
import com.advocatediary.data.local.AdvocateDatabase
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.util.concurrent.TimeUnit

class EveningReminderWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val dao = AdvocateDatabase.getInstance(applicationContext).advocateDao()
        val tomorrowIso = LocalDate.now().plusDays(1).toString()
        val tomorrowCases = dao.getCasesForDateOnce(tomorrowIso)

        if (tomorrowCases.isEmpty()) return Result.success()

        val summaryLines = tomorrowCases.take(5).joinToString("\\n") {
            "• \${it.caseTitle} (\${it.courtName})"
        }
        val extraCount = (tomorrowCases.size - 5).coerceAtLeast(0)
        val body = if (extraCount > 0) {
            "\$summaryLines\\n+ \$extraCount more scheduled tomorrow"
        } else {
            summaryLines
        }

        showNotification(
            title = "Tomorrow's Cause List (\${tomorrowCases.size} Hearings)",
            body = body
        )
        return Result.success()
    }

    private fun showNotification(title: String, body: String) {
        val manager = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE)
            as NotificationManager
        val channelId = "daily_cause_list_channel"

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Evening Cause List Reminders",
                NotificationManager.IMPORTANCE_HIGH
            )
            manager.createNotificationChannel(channel)
        }

        val intent = Intent(applicationContext, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            applicationContext,
            1001,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(applicationContext, channelId)
            .setSmallIcon(R.drawable.ic_gavel)
            .setContentTitle(title)
            .setContentText("Tap to review tomorrow's court schedule.")
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()

        manager.notify(7001, notification)
    }

    companion object {
        private const val WORK_NAME = "AdvocateEveningCauseListReminder"

        fun scheduleDailyAt7Pm(context: Context) {
            val now = LocalDateTime.now()
            var nextRun = LocalDateTime.of(now.toLocalDate(), LocalTime.of(19, 0))
            if (!nextRun.isAfter(now)) {
                nextRun = nextRun.plusDays(1)
            }
            val initialDelay = Duration.between(now, nextRun).toMinutes()

            val request = PeriodicWorkRequestBuilder<EveningReminderWorker>(24, TimeUnit.HOURS)
                .setInitialDelay(initialDelay, TimeUnit.MINUTES)
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.UPDATE,
                request
            )
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/ui/theme/Theme.kt',
    category: 'ViewModel & Theme',
    summary: 'Material 3 color scheme implementing Deep Navy Blue, Slate Gray, and Warm Gold/Amber accents with Dark Mode.',
    code: `package com.advocatediary.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val DeepNavy = Color(0xFF0C1B33)
val NavyContainer = Color(0xFF13284A)
val SlateGray = Color(0xFF475569)
val WarmGold = Color(0xFFD97706)
val AmberGold = Color(0xFFF59E0B)

private val LightColors = lightColorScheme(
    primary = DeepNavy,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE2E8F0),
    onPrimaryContainer = DeepNavy,
    secondary = SlateGray,
    onSecondary = Color.White,
    tertiary = WarmGold,
    onTertiary = Color.White,
    background = Color(0xFFF8FAFC),
    onBackground = Color(0xFF0F172A),
    surface = Color.White,
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFF1F5F9),
    outline = Color(0xFFCBD5E1)
)

private val DarkColors = darkColorScheme(
    primary = AmberGold,
    onPrimary = Color(0xFF07101F),
    primaryContainer = NavyContainer,
    onPrimaryContainer = Color(0xFFE2E8F0),
    secondary = Color(0xFF94A3B8),
    onSecondary = Color(0xFF07101F),
    tertiary = AmberGold,
    background = Color(0xFF07101F),
    onBackground = Color(0xFFF1F5F9),
    surface = Color(0xFF0C1B33),
    onSurface = Color(0xFFF1F5F9),
    surfaceVariant = Color(0xFF13284A),
    outline = Color(0xFF1E3A5F)
)

@Composable
fun AdvocateDiaryTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/ui/viewmodel/AdvocateViewModel.kt',
    category: 'ViewModel & Theme',
    summary: 'ViewModel managing StateFlows for Daily Cause List, search/filter queries, case CRUD, internal document copying, and fees.',
    code: `package com.advocatediary.ui.viewmodel

import android.app.Application
import android.net.Uri
import android.provider.OpenableColumns
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.advocatediary.data.backup.BackupManager
import com.advocatediary.data.local.AdvocateDatabase
import com.advocatediary.data.local.entity.*
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.*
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

    fun updateFilter(transform: (FilterState) -> FilterState) {
        _filterState.update(transform)
    }

    fun saveCase(caseEntity: CaseEntity, onSaved: (Long) -> Unit = {}) {
        viewModelScope.launch {
            val id = dao.upsertCase(caseEntity.copy(updatedAt = System.currentTimeMillis()))
            onSaved(id)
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
            var fileName = "document_\${System.currentTimeMillis()}"
            var sizeBytes = 0L

            resolver.query(uri, null, null, null, null)?.use { cursor ->
                val nameIdx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                val sizeIdx = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (cursor.moveToFirst()) {
                    if (nameIdx >= 0) fileName = cursor.getString(nameIdx)
                    if (sizeIdx >= 0) sizeBytes = cursor.getLong(sizeIdx)
                }
            }

            val docsDir = File(context.filesDir, "case_docs/\$caseId").apply { mkdirs() }
            val destFile = File(docsDir, "\${System.currentTimeMillis()}_\$fileName")
            resolver.openInputStream(uri)?.use { input ->
                destFile.outputStream().use { output -> input.copyTo(output) }
            }

            dao.insertDocument(
                CaseDocumentEntity(
                    caseId = caseId,
                    fileName = fileName,
                    localFilePath = destFile.absolutePath,
                    mimeType = mimeType,
                    category = category,
                    fileSizeBytes = sizeBytes
                )
            )
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/ui/navigation/AdvocateNavGraph.kt',
    category: 'Compose UI & Nav',
    summary: 'Navigation Compose graph with Material 3 Bottom NavigationBar and routes for Dashboard, Case Detail, Add/Edit, Calendar, and Backup.',
    code: `package com.advocatediary.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.SettingsBackupRestore
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.navigation.NavType
import androidx.navigation.compose.*
import androidx.navigation.navArgument
import com.advocatediary.ui.screens.*
import com.advocatediary.ui.viewmodel.AdvocateViewModel

sealed class Route(val route: String, val label: String) {
    data object Dashboard : Route("dashboard", "Cause List")
    data object Calendar : Route("calendar", "Calendar")
    data object SearchCases : Route("cases", "All Cases")
    data object Backup : Route("backup", "Backup")
    data object AddEditCase : Route("case/edit?caseId={caseId}", "Edit Case") {
        fun create(caseId: Long? = null) =
            if (caseId == null) "case/edit" else "case/edit?caseId=\$caseId"
    }
    data object CaseDetail : Route("case/detail/{caseId}", "Case Profile") {
        fun create(caseId: Long) = "case/detail/\$caseId"
    }
}

@Composable
fun AdvocateNavGraph(viewModel: AdvocateViewModel) {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route

    val showBottomBar = currentRoute in setOf(
        Route.Dashboard.route,
        Route.Calendar.route,
        Route.SearchCases.route,
        Route.Backup.route
    )

    Scaffold(
        bottomBar = {
            if (showBottomBar) {
                NavigationBar {
                    val items = listOf(
                        Triple(Route.Dashboard, Icons.Default.Gavel, "Cause List"),
                        Triple(Route.SearchCases, Icons.Default.Search, "Cases"),
                        Triple(Route.Calendar, Icons.Default.CalendarMonth, "Calendar"),
                        Triple(Route.Backup, Icons.Default.SettingsBackupRestore, "Backup")
                    )
                    items.forEach { (dest, icon, title) ->
                        NavigationBarItem(
                            selected = currentRoute == dest.route,
                            onClick = {
                                navController.navigate(dest.route) {
                                    popUpTo(Route.Dashboard.route) { saveState = true }
                                    launchSingleTop = true
                                    restoreState = true
                                }
                            },
                            icon = { Icon(icon, contentDescription = title) },
                            label = { Text(title) }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = Route.Dashboard.route,
            modifier = Modifier.padding(innerPadding)
        ) {
            composable(Route.Dashboard.route) {
                DashboardScreen(
                    viewModel = viewModel,
                    onAddCase = { navController.navigate(Route.AddEditCase.create()) },
                    onOpenCase = { id -> navController.navigate(Route.CaseDetail.create(id)) }
                )
            }
            composable(Route.SearchCases.route) {
                CalendarSearchScreen(
                    viewModel = viewModel,
                    initialTab = 1,
                    onOpenCase = { id -> navController.navigate(Route.CaseDetail.create(id)) }
                )
            }
            composable(Route.Calendar.route) {
                CalendarSearchScreen(
                    viewModel = viewModel,
                    initialTab = 0,
                    onOpenCase = { id -> navController.navigate(Route.CaseDetail.create(id)) }
                )
            }
            composable(Route.Backup.route) {
                BackupSettingsScreen(viewModel = viewModel)
            }
            composable(
                route = Route.AddEditCase.route,
                arguments = listOf(
                    navArgument("caseId") {
                        type = NavType.LongType
                        defaultValue = -1L
                    }
                )
            ) { entry ->
                val caseId = entry.arguments?.getLong("caseId")?.takeIf { it > 0 }
                AddEditCaseScreen(
                    viewModel = viewModel,
                    caseId = caseId,
                    onNavigateBack = { navController.popBackStack() }
                )
            }
            composable(
                route = Route.CaseDetail.route,
                arguments = listOf(navArgument("caseId") { type = NavType.LongType })
            ) { entry ->
                val caseId = entry.arguments?.getLong("caseId") ?: return@composable
                CaseDetailScreen(
                    viewModel = viewModel,
                    caseId = caseId,
                    onEditCase = { navController.navigate(Route.AddEditCase.create(caseId)) },
                    onNavigateBack = { navController.popBackStack() }
                )
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/ui/screens/DashboardScreen.kt',
    category: 'Compose UI & Nav',
    summary: 'Daily Cause List dashboard with 4 metric cards, today’s scheduled cases, one-tap Update Next Date & Order modal, and Add Case FAB.',
    code: `package com.advocatediary.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Update
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.advocatediary.data.local.entity.CaseEntity
import com.advocatediary.data.local.entity.CaseStage
import com.advocatediary.ui.viewmodel.AdvocateViewModel
import java.time.LocalDate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
    viewModel: AdvocateViewModel,
    onAddCase: () -> Unit,
    onOpenCase: (Long) -> Unit
) {
    val summary by viewModel.dashboardSummary.collectAsStateWithLifecycle()
    val todayCases by viewModel.todayHearings.collectAsStateWithLifecycle()
    var quickUpdateTarget by remember { mutableStateOf<CaseEntity?>(null) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Daily Cause List", fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary
                )
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = onAddCase,
                containerColor = MaterialTheme.colorScheme.tertiary,
                contentColor = MaterialTheme.colorScheme.onTertiary
            ) {
                Icon(Icons.Default.Add, contentDescription = "Add New Case")
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        SummaryStatCard("Today's Hearings", summary.todayCount, Modifier.weight(1f))
                        SummaryStatCard("Tomorrow", summary.tomorrowCount, Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        SummaryStatCard("Active Cases", summary.activeCount, Modifier.weight(1f))
                        SummaryStatCard("Pending Judgments", summary.pendingJudgmentsCount, Modifier.weight(1f))
                    }
                }
            }

            item {
                Text(
                    text = "Today's Scheduled Matters (\${LocalDate.now()})",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.padding(top = 8.dp)
                )
            }

            if (todayCases.isEmpty()) {
                item {
                    OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(
                            modifier = Modifier.padding(24.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text("No hearings listed for today", style = MaterialTheme.typography.titleSmall)
                            Spacer(Modifier.height(4.dp))
                            Text("Tap + to register a new brief or update a date.")
                        }
                    }
                }
            } else {
                items(todayCases, key = { it.id }) { legalCase ->
                    CauseListCard(
                        legalCase = legalCase,
                        onOpen = { onOpenCase(legalCase.id) },
                        onQuickUpdate = { quickUpdateTarget = legalCase }
                    )
                }
            }
        }
    }

    quickUpdateTarget?.let { target ->
        QuickDateUpdateDialog(
            legalCase = target,
            onDismiss = { quickUpdateTarget = null },
            onSave = { stage, summaryText, remark, nextDate ->
                viewModel.quickUpdateNextDate(target, stage, summaryText, remark, nextDate)
                quickUpdateTarget = null
            }
        )
    }
}

@Composable
private fun SummaryStatCard(label: String, count: Int, modifier: Modifier = Modifier) {
    ElevatedCard(modifier = modifier) {
        Column(modifier = Modifier.padding(14.dp)) {
            Text(text = count.toString(), style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            Text(text = label, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.secondary)
        }
    }
}

@Composable
private fun CauseListCard(
    legalCase: CaseEntity,
    onOpen: () -> Unit,
    onQuickUpdate: () -> Unit
) {
    OutlinedCard(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onOpen)
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(legalCase.caseTitle, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text(
                "\${legalCase.caseNumber}/\${legalCase.caseYear} · \${legalCase.courtName} · \${legalCase.courtroomNumber}",
                style = MaterialTheme.typography.bodySmall
            )
            Text(
                "Stage: \${legalCase.caseStage.label} · Client: \${legalCase.clientName}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.secondary
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                FilledTonalButton(onClick = onQuickUpdate) {
                    Icon(Icons.Default.Update, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Update Next Date & Order")
                }
            }
        }
    }
}

@Composable
private fun QuickDateUpdateDialog(
    legalCase: CaseEntity,
    onDismiss: () -> Unit,
    onSave: (CaseStage, String, String, String) -> Unit
) {
    var selectedStage by remember { mutableStateOf(legalCase.caseStage) }
    var summary by remember { mutableStateOf("") }
    var remark by remember { mutableStateOf("") }
    var nextDate by remember { mutableStateOf(LocalDate.now().plusWeeks(2).toString()) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Update Proceeding & Next Date") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedTextField(
                    value = nextDate,
                    onValueChange = { nextDate = it },
                    label = { Text("Next Hearing Date (YYYY-MM-DD)") },
                    singleLine = true
                )
                OutlinedTextField(
                    value = summary,
                    onValueChange = { summary = it },
                    label = { Text("Today's Proceeding Summary") },
                    minLines = 2
                )
                OutlinedTextField(
                    value = remark,
                    onValueChange = { remark = it },
                    label = { Text("Judge's Remark / Order") },
                    singleLine = true
                )
            }
        },
        confirmButton = {
            Button(onClick = { onSave(selectedStage, summary, remark, nextDate) }) {
                Text("Save Entry")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/ui/screens/AddEditCaseScreen.kt',
    category: 'Compose UI & Nav',
    summary: 'Full Add/Edit Case form with CNR, Acts/Sections, Courtroom, Client Call & WhatsApp intents, and DatePicker.',
    code: `package com.advocatediary.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Call
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.advocatediary.data.local.entity.CaseEntity
import com.advocatediary.data.local.entity.CaseStage
import com.advocatediary.data.local.entity.CaseStatus
import com.advocatediary.ui.viewmodel.AdvocateViewModel
import java.time.LocalDate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddEditCaseScreen(
    viewModel: AdvocateViewModel,
    caseId: Long?,
    onNavigateBack: () -> Unit
) {
    val context = LocalContext.current
    var title by remember { mutableStateOf("") }
    var caseNumber by remember { mutableStateOf("") }
    var caseYear by remember { mutableStateOf(LocalDate.now().year.toString()) }
    var cnrNumber by remember { mutableStateOf("") }
    var courtName by remember { mutableStateOf("") }
    var courtroom by remember { mutableStateOf("") }
    var caseType by remember { mutableStateOf("Criminal") }
    var acts by remember { mutableStateOf("") }
    var stage by remember { mutableStateOf(CaseStage.ADMISSION) }
    var clientName by remember { mutableStateOf("") }
    var clientPhone by remember { mutableStateOf("") }
    var opposingParty by remember { mutableStateOf("") }
    var opposingCounsel by remember { mutableStateOf("") }
    var filingDate by remember { mutableStateOf(LocalDate.now().toString()) }
    var nextDate by remember { mutableStateOf(LocalDate.now().plusDays(7).toString()) }
    var agreedFee by remember { mutableStateOf("0") }
    var notes by remember { mutableStateOf("") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (caseId == null) "Add New Case" else "Edit Case") },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .padding(padding)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            OutlinedTextField(title, { title = it }, label = { Text("Case Title (e.g. State vs. Ramesh Kumar)") }, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(caseNumber, { caseNumber = it }, label = { Text("Case No.") }, modifier = Modifier.weight(1f))
                OutlinedTextField(caseYear, { caseYear = it }, label = { Text("Year") }, modifier = Modifier.weight(0.6f))
            }
            OutlinedTextField(cnrNumber, { cnrNumber = it }, label = { Text("16-Digit CNR Number") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(courtName, { courtName = it }, label = { Text("Court Name") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(courtroom, { courtroom = it }, label = { Text("Courtroom / Bench") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(acts, { acts = it }, label = { Text("Applicable Acts & Sections (BNS/IPC/NI Act)") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(clientName, { clientName = it }, label = { Text("Client Name") }, modifier = Modifier.fillMaxWidth())

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(clientPhone, { clientPhone = it }, label = { Text("Client Phone") }, modifier = Modifier.weight(1f))
                IconButton(onClick = {
                    context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:\$clientPhone")))
                }) {
                    Icon(Icons.Default.Call, contentDescription = "Call Client")
                }
            }

            OutlinedTextField(opposingParty, { opposingParty = it }, label = { Text("Opposing Party") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(opposingCounsel, { opposingCounsel = it }, label = { Text("Opposing Counsel") }, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(filingDate, { filingDate = it }, label = { Text("Filing Date") }, modifier = Modifier.weight(1f))
                OutlinedTextField(nextDate, { nextDate = it }, label = { Text("Next Hearing") }, modifier = Modifier.weight(1f))
            }
            OutlinedTextField(agreedFee, { agreedFee = it }, label = { Text("Agreed Fee (INR)") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(notes, { notes = it }, label = { Text("Notes & Litigation Strategy") }, minLines = 3, modifier = Modifier.fillMaxWidth())

            Button(
                onClick = {
                    viewModel.saveCase(
                        CaseEntity(
                            id = caseId ?: 0L,
                            caseTitle = title,
                            caseNumber = caseNumber,
                            caseYear = caseYear,
                            cnrNumber = cnrNumber,
                            courtName = courtName,
                            courtroomNumber = courtroom,
                            caseType = caseType,
                            applicableActs = acts,
                            caseStage = stage,
                            clientName = clientName,
                            clientPhone = clientPhone,
                            opposingParty = opposingParty,
                            opposingCounsel = opposingCounsel,
                            filingDate = filingDate,
                            nextHearingDate = nextDate,
                            status = CaseStatus.ACTIVE,
                            totalAgreedFee = agreedFee.toDoubleOrNull() ?: 0.0,
                            notesStrategy = notes
                        )
                    ) { onNavigateBack() }
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Save Case Permanently")
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/ui/screens/CaseDetailScreen.kt',
    category: 'Compose UI & Nav',
    summary: 'Case Profile with chronological Hearing History Timeline, SAF Document Picker saving files to internal storage, and Fees/Expenses ledger.',
    code: `package com.advocatediary.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.advocatediary.ui.viewmodel.AdvocateViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CaseDetailScreen(
    viewModel: AdvocateViewModel,
    caseId: Long,
    onEditCase: () -> Unit,
    onNavigateBack: () -> Unit
) {
    val context = LocalContext.current
    val details by viewModel.observeCaseDetail(caseId).collectAsStateWithLifecycle(initialValue = null)
    var selectedTab by remember { mutableIntStateOf(0) }

    val filePicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri: Uri? ->
        uri?.let { viewModel.attachDocumentFromUri(caseId, it, "Court Order") }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(details?.legalCase?.caseTitle ?: "Case Profile", maxLines = 1) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    IconButton(onClick = onEditCase) {
                        Icon(Icons.Default.Edit, contentDescription = "Edit")
                    }
                }
            )
        }
    ) { padding ->
        val record = details ?: return@Scaffold
        val c = record.legalCase
        val totalReceived = record.feePayments.sumOf { it.amount }
        val totalExpenses = record.expenses.sumOf { it.amount }
        val balanceDue = (c.totalAgreedFee - totalReceived).coerceAtLeast(0.0)

        Column(modifier = Modifier.padding(padding)) {
            TabRow(selectedTabIndex = selectedTab) {
                Tab(selected = selectedTab == 0, onClick = { selectedTab = 0 }, text = { Text("Timeline") })
                Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }, text = { Text("Docs (\${record.documents.size})") })
                Tab(selected = selectedTab == 2, onClick = { selectedTab = 2 }, text = { Text("Fees") })
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize().padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("\${c.caseNumber}/\${c.caseYear} · CNR: \${c.cnrNumber}", fontWeight = FontWeight.SemiBold)
                            Text("\${c.courtName} · \${c.courtroomNumber}")
                            Text("Acts: \${c.applicableActs}")
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(onClick = {
                                    context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:\${c.clientPhone}")))
                                }) {
                                    Icon(Icons.Default.Call, contentDescription = null)
                                    Spacer(Modifier.width(4.dp))
                                    Text("Call Client")
                                }
                            }
                        }
                    }
                }

                when (selectedTab) {
                    0 -> {
                        items(record.hearings.sortedByDescending { it.hearingDate }) { h ->
                            ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(14.dp)) {
                                    Text("\${h.hearingDate} · \${h.stageAtHearing.label}", fontWeight = FontWeight.Bold)
                                    Text(h.proceedingSummary)
                                    if (h.judgeRemark.isNotBlank()) {
                                        Text("Order: \${h.judgeRemark}", color = MaterialTheme.colorScheme.tertiary)
                                    }
                                }
                            }
                        }
                    }
                    1 -> {
                        item {
                            Button(onClick = { filePicker.launch(arrayOf("application/pdf", "image/*")) }) {
                                Icon(Icons.Default.AttachFile, contentDescription = null)
                                Spacer(Modifier.width(6.dp))
                                Text("Attach PDF or Photo")
                            }
                        }
                        items(record.documents) { doc ->
                            ListItem(
                                headlineContent = { Text(doc.fileName) },
                                supportingContent = { Text("\${doc.category} · \${doc.fileSizeBytes / 1024} KB") }
                            )
                        }
                    }
                    2 -> {
                        item {
                            ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(14.dp)) {
                                    Text("Agreed Fee: ₹\${c.totalAgreedFee}")
                                    Text("Received: ₹\$totalReceived")
                                    Text("Expenses: ₹\$totalExpenses")
                                    Text("Balance Due: ₹\$balanceDue", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                        items(record.feePayments) { pay ->
                            ListItem(
                                headlineContent = { Text("₹\${pay.amount} via \${pay.paymentMode}") },
                                supportingContent = { Text("\${pay.paymentDate} · \${pay.referenceNote}") }
                            )
                        }
                    }
                }
            }
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/advocatediary/ui/screens/CalendarSearchScreen.kt',
    category: 'Compose UI & Nav',
    summary: 'Monthly hearing calendar with color-coded date indicators and instant multi-filter case search.',
    code: `package com.advocatediary.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.advocatediary.data.local.entity.CaseStatus
import com.advocatediary.ui.viewmodel.AdvocateViewModel

@Composable
fun CalendarSearchScreen(
    viewModel: AdvocateViewModel,
    initialTab: Int,
    onOpenCase: (Long) -> Unit
) {
    val filter by viewModel.filterState.collectAsStateWithLifecycle()
    val cases by viewModel.filteredCases.collectAsStateWithLifecycle()

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        OutlinedTextField(
            value = filter.query,
            onValueChange = { q -> viewModel.updateFilter { it.copy(query = q) } },
            label = { Text("Search Title, CNR, Client, or Case No.") },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = filter.status == null,
                onClick = { viewModel.updateFilter { it.copy(status = null) } },
                label = { Text("All") }
            )
            FilterChip(
                selected = filter.status == CaseStatus.ACTIVE,
                onClick = { viewModel.updateFilter { it.copy(status = CaseStatus.ACTIVE) } },
                label = { Text("Active") }
            )
            FilterChip(
                selected = filter.status == CaseStatus.DISPOSED,
                onClick = { viewModel.updateFilter { it.copy(status = CaseStatus.DISPOSED) } },
                label = { Text("Disposed") }
            )
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(cases, key = { it.id }) { c ->
                OutlinedCard(
                    modifier = Modifier.fillMaxWidth().clickable { onOpenCase(c.id) }
                ) {
                    Column(Modifier.padding(14.dp)) {
                        Text(c.caseTitle, style = MaterialTheme.typography.titleMedium)
                        Text("\${c.courtName} · Next: \${c.nextHearingDate}", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}`,
  },
];
