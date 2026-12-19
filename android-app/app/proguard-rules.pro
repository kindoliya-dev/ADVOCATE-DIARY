# Preserve Room entities and Gson backup models for JSON serialization/deserialization
-keep class com.advocatediary.data.local.entity.** { *; }
-keep class com.advocatediary.data.backup.DatabaseBackupPayload { *; }
-keepattributes Signature,InnerClasses,EnclosingMethod
-keepclassmembers class * {
    @com.google.gson.annotations.SerializedName <fields>;
}
