package com.advocatediary.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.advocatediary.ui.viewmodel.AdvocateViewModel
import com.advocatediary.worker.EveningReminderWorker
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BackupSettingsScreen(viewModel: AdvocateViewModel) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var statusText by remember { mutableStateOf("") }

    val exportJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/json")
    ) { uri ->
        if (uri != null) {
            scope.launch {
                val res = viewModel.backupManager.exportToJsonUri(uri)
                statusText = res.fold(
                    onSuccess = { "Exported $it cases to JSON backup." },
                    onFailure = { "Export failed: ${it.message}" }
                )
            }
        }
    }

    val importJsonLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            scope.launch {
                val res = viewModel.backupManager.importFromJsonUri(uri, replaceExisting = false)
                statusText = res.fold(
                    onSuccess = { "Restored $it cases from JSON backup." },
                    onFailure = { "Restore failed: ${it.message}" }
                )
            }
        }
    }

    val exportCsvLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("text/csv")
    ) { uri ->
        if (uri != null) {
            scope.launch {
                val res = viewModel.backupManager.exportCasesToCsvUri(uri)
                statusText = res.fold(
                    onSuccess = { "Exported $it cases to CSV." },
                    onFailure = { "CSV export failed: ${it.message}" }
                )
            }
        }
    }

    val importEcourtsLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            scope.launch {
                val res = viewModel.backupManager.importFromEcourtsBackupUri(uri)
                statusText = res.fold(
                    onSuccess = { "Imported $it cases from eCourts backup." },
                    onFailure = { "eCourts import failed: ${it.message}" }
                )
            }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("Backup, eCourts & Reminders", fontWeight = FontWeight.Bold) })
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (statusText.isNotBlank()) {
                ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = statusText,
                        modifier = Modifier.padding(14.dp),
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }

            Button(
                onClick = { exportJsonLauncher.launch("AdvocateDiary_Backup.json") },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Export Full JSON Backup")
            }

            OutlinedButton(
                onClick = { importJsonLauncher.launch(arrayOf("application/json")) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Restore from JSON Backup")
            }

            OutlinedButton(
                onClick = { exportCsvLauncher.launch("AdvocateDiary_Cases.csv") },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Export Case Register CSV")
            }

            OutlinedButton(
                onClick = { importEcourtsLauncher.launch(arrayOf("application/json", "text/plain")) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Import from eCourts App Backup")
            }

            OutlinedButton(
                onClick = {
                    EveningReminderWorker.scheduleDailyAt7Pm(context)
                    statusText = "Scheduled daily 7:00 PM WorkManager reminder."
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Schedule 7:00 PM Evening Cause List Reminder")
            }
        }
    }
}
