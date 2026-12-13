import HealthKit

enum StrengthHealth {
    static let store = HKHealthStore()
    static let energy = HKQuantityType(.activeEnergyBurned)
    static let pulse = HKQuantityType(.heartRate)

    static func configuration() -> HKWorkoutConfiguration {
        let config = HKWorkoutConfiguration()
        config.activityType = .traditionalStrengthTraining
        config.locationType = .indoor
        return config
    }

    static func metadata(_ id: String) -> [String: Any] {
        [HKMetadataKeySyncIdentifier: "forza-\(id)", HKMetadataKeySyncVersion: 1]
    }

    static func authorize() async throws -> Bool {
        guard HKHealthStore.isHealthDataAvailable() else { return false }
        let workout = HKObjectType.workoutType()
        #if os(watchOS)
        try await store.requestAuthorization(toShare: [workout], read: [energy, pulse])
        #else
        try await store.requestAuthorization(toShare: [workout, energy], read: [])
        #endif
        return store.authorizationStatus(for: workout) == .sharingAuthorized
    }

    #if os(iOS)
    // Only the iPhone writes a phone-only workout. Never add estimated energy to a Watch workout.
    static func save(_ workout: Workout, kcal: Double?) async throws -> Bool {
        guard let end = workout.endDate, !workout.deleted, try await authorize() else { return false }
        let builder = HKWorkoutBuilder(healthStore: store, configuration: configuration(), device: .local())
        do {
            try await builder.beginCollection(at: workout.startDate)
            try await builder.addMetadata(metadata(workout.id))
            if let kcal, kcal > 0, store.authorizationStatus(for: energy) == .sharingAuthorized {
                let quantity = HKQuantity(unit: .kilocalorie(), doubleValue: kcal)
                let sample = HKQuantitySample(type: energy, quantity: quantity, start: workout.startDate, end: end)
                try await builder.addSamples([sample])
            }
            try await builder.endCollection(at: end)
            return try await builder.finishWorkout() != nil
        } catch {
            builder.discardWorkout()
            throw error
        }
    }
    #endif
}
