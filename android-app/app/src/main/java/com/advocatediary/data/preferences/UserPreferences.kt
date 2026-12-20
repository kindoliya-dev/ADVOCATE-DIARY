package com.advocatediary.data.preferences

import android.content.Context

object UserPreferences {
    private const val PREFS_NAME = "advocate_diary_prefs"
    private const val KEY_USER_NAME = "user_name"

    fun getUserName(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getString(KEY_USER_NAME, "")?.trim().orEmpty()
    }

    fun saveUserName(context: Context, name: String): String {
        val cleaned = name.trim()
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_USER_NAME, cleaned).apply()
        return cleaned
    }

    fun getSplashGreeting(storedName: String): String {
        val cleaned = storedName.trim()
        return if (cleaned.isEmpty()) "Welcome Sir" else "Welcome $cleaned Sir"
    }
}
