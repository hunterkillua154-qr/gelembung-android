# Keep Room database entities and relations
-keep class id.agenda.app.data.local.entity.** { *; }
-keep class id.agenda.app.data.local.relation.** { *; }
-keep class id.agenda.app.data.local.model.** { *; }
-keep class * extends androidx.room.RoomDatabase { *; }

# Keep WorkManager workers and BroadcastReceivers
-keep class * extends androidx.work.ListenableWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}
-keep class id.agenda.app.reminder.** { *; }
