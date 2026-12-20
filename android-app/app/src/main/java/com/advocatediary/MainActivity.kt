package com.advocatediary

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import androidx.lifecycle.viewmodel.compose.viewModel
import com.advocatediary.data.preferences.UserPreferences
import com.advocatediary.ui.navigation.AdvocateNavGraph
import com.advocatediary.ui.screens.SplashScreen
import com.advocatediary.ui.theme.AdvocateDiaryTheme
import com.advocatediary.ui.viewmodel.AdvocateViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            AdvocateDiaryTheme {
                var storedName by remember { mutableStateOf(UserPreferences.getUserName(this@MainActivity)) }
                var showSplash by rememberSaveable { mutableStateOf(true) }
                var showNamePrompt by rememberSaveable { mutableStateOf(false) }
                var nameInput by rememberSaveable { mutableStateOf(storedName) }

                val permissionLauncher = rememberLauncherForActivityResult(
                    contract = ActivityResultContracts.RequestPermission()
                ) {}

                LaunchedEffect(showSplash) {
                    if (!showSplash) {
                        if (storedName.isBlank()) {
                            showNamePrompt = true
                        }
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                            val granted = ContextCompat.checkSelfPermission(
                                this@MainActivity,
                                Manifest.permission.POST_NOTIFICATIONS
                            ) == PackageManager.PERMISSION_GRANTED
                            if (!granted) {
                                permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                            }
                        }
                    }
                }

                val vm: AdvocateViewModel = viewModel()

                Crossfade(
                    targetState = showSplash,
                    animationSpec = tween(durationMillis = 350),
                    label = "splash_to_app"
                ) { isSplash ->
                    if (isSplash) {
                        SplashScreen(
                            greeting = UserPreferences.getSplashGreeting(storedName),
                            durationMillis = 3000L,
                            onFinished = { showSplash = false }
                        )
                    } else {
                        AdvocateNavGraph(viewModel = vm)
                    }
                }

                if (showNamePrompt) {
                    AlertDialog(
                        onDismissRequest = {},
                        title = { Text("May I Know Your Name Please?") },
                        text = {
                            OutlinedTextField(
                                value = nameInput,
                                onValueChange = { nameInput = it },
                                label = { Text("Your Name") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth()
                            )
                        },
                        confirmButton = {
                            Button(
                                onClick = {
                                    val cleaned = nameInput.trim()
                                    if (cleaned.isNotEmpty()) {
                                        storedName = UserPreferences.saveUserName(this@MainActivity, cleaned)
                                        showNamePrompt = false
                                    }
                                }
                            ) {
                                Text("Save & Continue")
                            }
                        }
                    )
                }
            }
        }
    }
}
