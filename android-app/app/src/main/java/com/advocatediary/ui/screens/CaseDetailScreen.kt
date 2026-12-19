package com.advocatediary.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.Button
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.advocatediary.ui.viewmodel.AdvocateViewModel
import java.io.File
import java.time.LocalDate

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
    var feeInput by remember { mutableStateOf("") }
    var feeNote by remember { mutableStateOf("") }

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
                Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }, text = { Text("Docs (${record.documents.size})") })
                Tab(selected = selectedTab == 2, onClick = { selectedTab = 2 }, text = { Text("Fees") })
            }

            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("${c.caseNumber}/${c.caseYear} · CNR: ${c.cnrNumber}", fontWeight = FontWeight.SemiBold)
                            Text("${c.courtName} · ${c.courtroomNumber}")
                            Text("Acts: ${c.applicableActs}")
                            if (c.clientPhone.isNotBlank()) {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    OutlinedButton(onClick = {
                                        context.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:${c.clientPhone}")))
                                    }) {
                                        Icon(Icons.Default.Call, contentDescription = null)
                                        Spacer(Modifier.width(4.dp))
                                        Text("Call Client")
                                    }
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
                                    Text("${h.hearingDate} · ${h.stageAtHearing.label}", fontWeight = FontWeight.Bold)
                                    Text(h.proceedingSummary)
                                    if (h.judgeRemark.isNotBlank()) {
                                        Text("Order: ${h.judgeRemark}", color = MaterialTheme.colorScheme.tertiary)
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
                                supportingContent = { Text("${doc.category} · ${doc.fileSizeBytes / 1024} KB") },
                                modifier = Modifier.clickable {
                                    val file = File(doc.localFilePath)
                                    if (file.exists()) {
                                        val contentUri = FileProvider.getUriForFile(
                                            context,
                                            "${context.packageName}.fileprovider",
                                            file
                                        )
                                        val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                                            setDataAndType(contentUri, doc.mimeType)
                                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                                        }
                                        runCatching { context.startActivity(viewIntent) }
                                    }
                                }
                            )
                        }
                    }
                    2 -> {
                        item {
                            ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Text("Agreed Fee: ₹${c.totalAgreedFee}")
                                    Text("Received: ₹$totalReceived")
                                    Text("Expenses: ₹$totalExpenses")
                                    Text("Balance Due: ₹$balanceDue", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                        item {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = feeInput,
                                    onValueChange = { feeInput = it },
                                    label = { Text("Amount (₹)") },
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = feeNote,
                                    onValueChange = { feeNote = it },
                                    label = { Text("Note") },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Button(
                                onClick = {
                                    val amt = feeInput.toDoubleOrNull() ?: return@Button
                                    viewModel.addFeePayment(
                                        caseId = caseId,
                                        amount = amt,
                                        dateIso = LocalDate.now().toString(),
                                        mode = "UPI",
                                        note = feeNote.ifBlank { "Installment" }
                                    )
                                    feeInput = ""
                                    feeNote = ""
                                },
                                modifier = Modifier.padding(top = 6.dp)
                            ) {
                                Text("Record Fee Payment")
                            }
                        }
                        items(record.feePayments) { pay ->
                            ListItem(
                                headlineContent = { Text("₹${pay.amount} via ${pay.paymentMode}") },
                                supportingContent = { Text("${pay.paymentDate} · ${pay.referenceNote}") }
                            )
                        }
                    }
                }
            }
        }
    }
}
