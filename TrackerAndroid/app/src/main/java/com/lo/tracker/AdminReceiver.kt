package com.lo.tracker

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent

/**
 * 裝置管理員接收器：解除安裝防護。
 * 借款人刪除 app 前必須先停用裝置管理員，
 * 停用時系統會顯示 onDisableRequested 回傳的違約警告。
 */
class AdminReceiver : DeviceAdminReceiver() {

    override fun onDisableRequested(context: Context, intent: Intent): CharSequence {
        return "停用本服務將視同違約：依借款契約，未經貸方同意移除定位裝置，借款視為立即到期，應一次清償全部本息。如需協助請聯繫您的貸款專員。"
    }

    override fun onDisabled(context: Context, intent: Intent) {
        super.onDisabled(context, intent)
        // 停用後仍保留服務：TrackerService 為前景服務，持續回報直到 app 被移除為止
    }
}
