# AdvocateDiary (Android — Kotlin / Jetpack Compose / Room)

Offline-first Android application for advocates and lawyers to manage daily cause lists, court cases, chronological hearing timelines, attached legal documents, case fees/expenses, eCourts backups, and 7:00 PM WorkManager reminders.

## Architecture
- **UI**: Jetpack Compose + Material Design 3 (`com.advocatediary.ui.*`)
- **State & Navigation**: `AndroidViewModel` + `StateFlow` + `Navigation Compose`
- **Offline Storage**: Room SQLite (`AdvocateDatabase`, `AdvocateDao`, `Entities.kt`)
- **Documents & Backups**: Storage Access Framework (`BackupManager.kt`) + scoped `FileProvider` (`res/xml/file_paths.xml`)
- **Reminders**: `WorkManager` (`EveningReminderWorker`) scheduled daily at 19:00

## Security Protections
- `android:allowBackup="false"` in `AndroidManifest.xml` prevents unintended unencrypted cloud/ADB auto-backup of confidential client briefs.
- SAF document imports sanitize incoming display names before writing to `context.filesDir/case_docs/{caseId}/`.
- `FileProvider` is non-exported and restricted strictly to `case_docs/`.
- Release signing credentials are read solely from environment variables (`KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`) and never committed to source control.

## Build, Test & Release Commands
Run inside `android-app/` (requires JDK 17, Gradle, and Android SDK 35):

```bash
# Build Debug APK
gradle assembleDebug

# Run Unit Tests & Android Lint
gradle testDebugUnitTest lintDebug

# Build Release APK (signed when KEYSTORE_* env vars are set)
gradle assembleRelease
```

The GitHub Actions workflow at `/.github/workflows/android-release.yml` automates unit tests, lint checks, debug/release APK builds, and GitHub Release publishing on `v*` tags.
