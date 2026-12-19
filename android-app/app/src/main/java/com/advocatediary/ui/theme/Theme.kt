package com.advocatediary.ui.theme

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
}
