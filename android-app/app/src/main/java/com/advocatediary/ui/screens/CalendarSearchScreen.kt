package com.advocatediary.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.advocatediary.data.local.entity.CaseStatus
import com.advocatediary.ui.viewmodel.AdvocateViewModel
import java.time.LocalDate
import java.time.YearMonth

@Composable
fun CalendarSearchScreen(
    viewModel: AdvocateViewModel,
    initialTab: Int,
    onOpenCase: (Long) -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(initialTab) }
    val filter by viewModel.filterState.collectAsStateWithLifecycle()
    val filteredCases by viewModel.filteredCases.collectAsStateWithLifecycle()
    val allCases by viewModel.allCases.collectAsStateWithLifecycle()

    var currentMonth by remember { mutableStateOf(YearMonth.now()) }
    var selectedDate by remember { mutableStateOf(LocalDate.now()) }

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = selectedTab) {
            Tab(selected = selectedTab == 0, onClick = { selectedTab = 0 }, text = { Text("Calendar") })
            Tab(selected = selectedTab == 1, onClick = { selectedTab = 1 }, text = { Text("Search Cases") })
        }

        if (selectedTab == 0) {
            val hearingsByDate = remember(allCases) { allCases.groupBy { it.nextHearingDate } }
            val daysInMonth = currentMonth.lengthOfMonth()
            val selectedDayList = hearingsByDate[selectedDate.toString()].orEmpty()

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("< Prev", modifier = Modifier.clickable { currentMonth = currentMonth.minusMonths(1) })
                    Text(
                        "${currentMonth.month.name} ${currentMonth.year}",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text("Next >", modifier = Modifier.clickable { currentMonth = currentMonth.plusMonths(1) })
                }

                // Week rows
                val firstOffset = currentMonth.atDay(1).dayOfWeek.value % 7
                val totalCells = firstOffset + daysInMonth
                val rows = (totalCells + 6) / 7

                for (r in 0 until rows) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceEvenly
                    ) {
                        for (c in 0 until 7) {
                            val cellIdx = r * 7 + c
                            val dayNum = cellIdx - firstOffset + 1
                            if (dayNum in 1..daysInMonth) {
                                val dateObj = currentMonth.atDay(dayNum)
                                val hasHearings = hearingsByDate.containsKey(dateObj.toString())
                                val isSelected = dateObj == selectedDate
                                Column(
                                    modifier = Modifier
                                        .weight(1f)
                                        .clickable { selectedDate = dateObj }
                                        .padding(vertical = 6.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Text(
                                        text = dayNum.toString(),
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                                        color = if (isSelected) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.onSurface
                                    )
                                    if (hasHearings) {
                                        Box(
                                            modifier = Modifier
                                                .size(6.dp)
                                                .background(MaterialTheme.colorScheme.tertiary, CircleShape)
                                        )
                                    } else {
                                        Spacer(Modifier.height(6.dp))
                                    }
                                }
                            } else {
                                Spacer(Modifier.weight(1f))
                            }
                        }
                    }
                }

                Text(
                    "Hearings on $selectedDate (${selectedDayList.size})",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold
                )
                LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(selectedDayList, key = { it.id }) { item ->
                        OutlinedCard(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOpenCase(item.id) }
                        ) {
                            Column(Modifier.padding(12.dp)) {
                                Text(item.caseTitle, fontWeight = FontWeight.SemiBold)
                                Text("${item.courtName} · ${item.caseStage.label}", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        } else {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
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
                    items(filteredCases, key = { it.id }) { c ->
                        OutlinedCard(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOpenCase(c.id) }
                        ) {
                            Column(Modifier.padding(14.dp)) {
                                Text(c.caseTitle, style = MaterialTheme.typography.titleMedium)
                                Text("${c.courtName} · Next: ${c.nextHearingDate}", style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        }
    }
}
