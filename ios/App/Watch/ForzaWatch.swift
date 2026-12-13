import HealthKit
import SwiftUI
import WatchKit

@main
struct ForzaWatch: App {
    @WKApplicationDelegateAdaptor(WatchDelegate.self) var delegate
    @StateObject private var training = WatchTraining.shared

    var body: some Scene {
        WindowGroup {
            WorkoutScreen()
                .environmentObject(training)
                .tint(.forza)
                .onAppear { training.recover() }
        }
        .backgroundTask(.watchConnectivity) {
            await WatchTraining.shared.drainTransfers()
        }
    }
}

final class WatchDelegate: NSObject, WKApplicationDelegate {
    func handle(_ workoutConfiguration: HKWorkoutConfiguration) {
        WatchTraining.shared.start(fromPhone: true)
    }

    func handleActiveWorkoutRecovery() {
        WatchTraining.shared.recover()
    }
}
