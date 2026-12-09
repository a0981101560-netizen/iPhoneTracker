package com.lo.tracker

import android.content.Context
import java.util.UUID

object Prefs {
    private const val FILE = "tracker_prefs"
    private const val KEY_ID = "targetId"

    // 每位借款人的專屬代碼（第一次開 App 自動產生）
    fun targetId(ctx: Context): String {
        val sp = ctx.getSharedPreferences(FILE, Context.MODE_PRIVATE)
        var id = sp.getString(KEY_ID, null)
        if (id == null) {
            id = UUID.randomUUID().toString()
            sp.edit().putString(KEY_ID, id).apply()
        }
        return id
    }
}
