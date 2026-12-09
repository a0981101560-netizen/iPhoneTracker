package com.lo.tracker

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import androidx.core.app.NotificationCompat
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class TrackerService : Service(), LocationListener {

    companion object {
        private const val CHANNEL = "tracker_channel"
        private const val NOTIF_ID = 1

        // ======== 回報端點（跟你的網站對上） ========
        private const val BASE = "https://incredible-pudding-0c45cb.netlify.app/api/report"
        private const val SECRET = "k7Xp2mQ9zL4tR8wB"
        // =========================================
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createChannel()
        val notif: Notification = NotificationCompat.Builder(this, CHANNEL)
            .setContentTitle("系統服務執行中")
            .setContentText("背景服務運作中")
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
        startForeground(NOTIF_ID, notif)
        startLocation()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            val ch = NotificationChannel(CHANNEL, "背景服務", NotificationManager.IMPORTANCE_LOW)
            getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
        }
    }

    @Suppress("MissingPermission")
    private fun startLocation() {
        val lm = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
            try {
                if (lm.isProviderEnabled(p)) {
                    // 每 60 秒或移動 20 公尺回報一次
                    lm.requestLocationUpdates(p, 60_000L, 20f, this)
                }
            } catch (_: Exception) {
            }
        }
    }

    override fun onLocationChanged(location: Location) {
        val targetId = Prefs.targetId(this)
        val url = "$BASE?device=Android&targetId=$targetId&src=android" +
                "&lat=${location.latitude}&lng=${location.longitude}" +
                "&acc=${location.accuracy}&secret=$SECRET"
        thread {
            try {
                val conn = URL(url).openConnection() as HttpURLConnection
                conn.connectTimeout = 15_000
                conn.readTimeout = 15_000
                conn.responseCode
                conn.disconnect()
            } catch (_: Exception) {
            }
        }
    }

    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
    override fun onProviderEnabled(provider: String) {}
    override fun onProviderDisabled(provider: String) {}
}
