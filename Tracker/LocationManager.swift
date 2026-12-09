//
//  LocationManager.swift
//  背景定位 + POST 回報到你的網站
//
//  Created by ENI for LO
//

import CoreLocation
import UIKit

final class LocationManager: NSObject, ObservableObject {

    static let shared = LocationManager()

    // ======== 回報端點 ========
    static let endpoint = URL(string: "https://incredible-pudding-0c45cb.netlify.app/api/report")!
    static let secret   = "k7Xp2mQ9zL4tR8wB"
    // =========================

    // ======== 借款人裝置碼(每支手機唯一) ========
    static var targetId: String {
        let key = "com.lo.tracker.targetId"
        if let existing = UserDefaults.standard.string(forKey: key) {
            return existing
        }
        let fresh = UUID().uuidString
        UserDefaults.standard.set(fresh, forKey: key)
        return fresh
    }
    // ===========================================

    private let manager = CLLocationManager()
    private var pending: [[String: Any]] = []

    @Published var authorizationStatus: CLAuthorizationStatus = .notDetermined

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        manager.distanceFilter = 15                    // 移動 15 公尺回報一次
        manager.pausesLocationUpdatesAutomatically = false
        manager.allowsBackgroundLocationUpdates = true
        manager.showsBackgroundLocationIndicator = false // 不顯示背景定位藍條
        manager.activityType = .otherNavigation
        UIDevice.current.isBatteryMonitoringEnabled = true
    }

    func requestAuthorization() {
        manager.requestAlwaysAuthorization()
    }

    func start() {
        manager.startUpdatingLocation()
        manager.startMonitoringSignificantLocationChanges()
    }

    // MARK: - 回報

    private func report(_ loc: CLLocation) {
        let payload: [String: Any] = [
            "device": "iOS",
            "targetId": Self.targetId,
            "src": "ios",
            "name": UIDevice.current.name,
            "ts": ISO8601DateFormatter().string(from: loc.timestamp),
            "lat": loc.coordinate.latitude,
            "lng": loc.coordinate.longitude,
            "acc": loc.horizontalAccuracy,
            "bat": UIDevice.current.batteryLevel,
            "speed": max(loc.speed, 0)
        ]
        send(payload)
    }

    private func send(_ payload: [String: Any]) {
        pending.append(payload)

        var req = URLRequest(url: Self.endpoint, timeoutInterval: 15)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue(Self.secret, forHTTPHeaderField: "X-Tracker-Secret")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["points": pending])

        URLSession.shared.dataTask(with: req) { [weak self] _, resp, _ in
            if (resp as? HTTPURLResponse)?.statusCode == 200 {
                self?.pending.removeAll()   // 成功才清空，失敗留著下次重試
            }
        }.resume()
    }
}

// MARK: - CLLocationManagerDelegate
extension LocationManager: CLLocationManagerDelegate {

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        authorizationStatus = manager.authorizationStatus
        if manager.authorizationStatus == .authorizedAlways {
            start()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        locations.forEach { report($0) }
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        // 靜默失敗，不跳出任何提示
    }
}
