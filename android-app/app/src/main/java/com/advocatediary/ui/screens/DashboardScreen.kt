package com.advocatediary.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.Update
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.advocatediary.data.local.entity.CaseEntity
import com.advocatediary.data.local.entity.CaseStage
import com.advocatediary.data.pdf.DiaryPdfGenerator
import com.advocatediary.data.preferences.UserPreferences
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
                actions = {
                    val ctx = LocalContext.current
                    IconButton(
                        onClick = {
                            val name = UserPreferences.getUserName(ctx)
                            DiaryPdfGenerator.generateAndShareDailyDiary(
                                context = ctx,
                                dateIso = LocalDate.now().toString(),
                                advocateName = name,
                                cases = todayCases
                            )
                        }
                    ) {
                        Icon(
                            imageVector = Icons.Default.PictureAsPdf,
                            contentDescription = "Download Today's Diary PDF"
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    titleContentColor = MaterialTheme.colorScheme.onPrimary,
                    actionIconContentColor = MaterialTheme.colorScheme.onPrimary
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
                    text = "Today's Scheduled Matters (${LocalDate.now()})",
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
            Text(
                text = count.toString(),
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = label,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.secondary
            )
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
            Text(
                legalCase.caseTitle,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold
            )
            Text(
                "${legalCase.caseNumber}/${legalCase.caseYear} · ${legalCase.courtName} · ${legalCase.courtroomNumber}",
                style = MaterialTheme.typography.bodySmall
            )
            Text(
                "Stage: ${legalCase.caseStage.label} · Client: ${legalCase.clientName}",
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
    val selectedStage by remember { mutableStateOf(legalCase.caseStage) }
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
}
