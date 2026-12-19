package com.advocatediary.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Call
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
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
    var status by remember { mutableStateOf(CaseStatus.ACTIVE) }
    var clientName by remember { mutableStateOf("") }
    var clientPhone by remember { mutableStateOf("") }
    var opposingParty by remember { mutableStateOf("") }
    var opposingCounsel by remember { mutableStateOf("") }
    var filingDate by remember { mutableStateOf(LocalDate.now().toString()) }
    var nextDate by remember { mutableStateOf(LocalDate.now().plusDays(7).toString()) }
    var agreedFee by remember { mutableStateOf("0") }
    var notes by remember { mutableStateOf("") }

    LaunchedEffect(caseId) {
        if (caseId != null) {
            viewModel.getCaseById(caseId)?.let { existing ->
                title = existing.caseTitle
                caseNumber = existing.caseNumber
                caseYear = existing.caseYear
                cnrNumber = existing.cnrNumber
                courtName = existing.courtName
                courtroom = existing.courtroomNumber
                caseType = existing.caseType
                acts = existing.applicableActs
                stage = existing.caseStage
                status = existing.status
                clientName = existing.clientName
                clientPhone = existing.clientPhone
                opposingParty = existing.opposingParty
                opposingCounsel = existing.opposingCounsel
                filingDate = existing.filingDate
                nextDate = existing.nextHearingDate
                agreedFee = existing.totalAgreedFee.toString()
                notes = existing.notesStrategy
            }
        }
    }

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
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Case Title (e.g. State vs. Ramesh Kumar)") },
                modifier = Modifier.fillMaxWidth()
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = caseNumber,
                    onValueChange = { caseNumber = it },
                    label = { Text("Case No.") },
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = caseYear,
                    onValueChange = { caseYear = it },
                    label = { Text("Year") },
                    modifier = Modifier.weight(0.6f)
                )
            }
            OutlinedTextField(
                value = cnrNumber,
                onValueChange = { cnrNumber = it },
                label = { Text("16-Digit CNR Number") },
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = courtName,
                onValueChange = { courtName = it },
                label = { Text("Court Name") },
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = courtroom,
                onValueChange = { courtroom = it },
                label = { Text("Courtroom / Bench") },
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = caseType,
                onValueChange = { caseType = it },
                label = { Text("Case Type (Criminal, Civil, NI Act Sec 138, Family, Writ)") },
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = acts,
                onValueChange = { acts = it },
                label = { Text("Applicable Acts & Sections (BNS/IPC/NI Act)") },
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = clientName,
                onValueChange = { clientName = it },
                label = { Text("Client Name") },
                modifier = Modifier.fillMaxWidth()
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = clientPhone,
                    onValueChange = { clientPhone = it },
                    label = { Text("Client Phone") },
                    modifier = Modifier.weight(1f)
                )
                IconButton(onClick = {
                    if (clientPhone.isNotBlank()) {
                        context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$clientPhone")))
                    }
                }) {
                    Icon(Icons.Default.Call, contentDescription = "Call Client")
                }
            }

            OutlinedTextField(
                value = opposingParty,
                onValueChange = { opposingParty = it },
                label = { Text("Opposing Party") },
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = opposingCounsel,
                onValueChange = { opposingCounsel = it },
                label = { Text("Opposing Counsel") },
                modifier = Modifier.fillMaxWidth()
            )
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = filingDate,
                    onValueChange = { filingDate = it },
                    label = { Text("Filing Date") },
                    modifier = Modifier.weight(1f)
                )
                OutlinedTextField(
                    value = nextDate,
                    onValueChange = { nextDate = it },
                    label = { Text("Next Hearing") },
                    modifier = Modifier.weight(1f)
                )
            }
            OutlinedTextField(
                value = agreedFee,
                onValueChange = { agreedFee = it },
                label = { Text("Agreed Fee (INR)") },
                modifier = Modifier.fillMaxWidth()
            )
            OutlinedTextField(
                value = notes,
                onValueChange = { notes = it },
                label = { Text("Notes & Litigation Strategy") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth()
            )

            Button(
                onClick = {
                    if (title.isBlank()) return@Button
                    viewModel.saveCase(
                        CaseEntity(
                            id = caseId ?: 0L,
                            caseTitle = title.trim(),
                            caseNumber = caseNumber.trim(),
                            caseYear = caseYear.trim(),
                            cnrNumber = cnrNumber.trim().uppercase(),
                            courtName = courtName.trim(),
                            courtroomNumber = courtroom.trim(),
                            caseType = caseType.trim(),
                            applicableActs = acts.trim(),
                            caseStage = stage,
                            clientName = clientName.trim(),
                            clientPhone = clientPhone.trim(),
                            opposingParty = opposingParty.trim(),
                            opposingCounsel = opposingCounsel.trim(),
                            filingDate = filingDate.trim(),
                            nextHearingDate = nextDate.trim(),
                            status = status,
                            totalAgreedFee = agreedFee.toDoubleOrNull() ?: 0.0,
                            notesStrategy = notes.trim()
                        )
                    ) { onNavigateBack() }
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Save Case Permanently")
            }
        }
    }
}
