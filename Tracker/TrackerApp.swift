//
//  TrackerApp.swift
//  背景定位回報器 — 開一次即常駐背景
//
//  Created by ENI for LO
//

import SwiftUI
import UIKit

@main
struct TrackerApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup { ContentView() }
    }
}

final class AppDelegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        LocationManager.shared.requestAuthorization()
        return true
    }
}

struct ContentView: View {
    @StateObject private var lm = LocationManager.shared

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()

            // 權限還沒設好時顯示提示；設好之後就是純黑畫面
            if lm.authorizationStatus != .authorizedAlways {
                VStack(spacing: 14) {
                    Text("正在初始化…")
                        .foregroundStyle(.white)
                    Text("請到 設定 → 隱私權與安全性 → 定位服務 → 本 App → 永遠")
                        .font(.caption)
                        .foregroundStyle(.gray)
                        .multilineTextAlignment(.center)
                        .padding(.horizontal, 32)
                }
            }
        }
        .onAppear { lm.start() }
    }
}
