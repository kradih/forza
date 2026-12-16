import HealthKit
import SwiftUI
import WatchKit
import WatchConnectivity

@MainActor
final class WatchTraining: NSObject, ObservableObject {
    static let shared = WatchTraining()
    @Published private(set) var workout: Workout?
    @Published private(set) var readings = Readings()
    @Published private(set) var busy = false
    @Published private(set) var health: HealthState = .watch
    @Published var warning: String?
    @Published var selected = ""

    private let link = WorkoutLink()
    private let file = DeviceFile<WorkoutPacket>("current.json")
    private var session: HKWorkoutSession?
    private var builder: HKLiveWorkoutBuilder?
    private var recovering = false
    private var pendingStop = false

    private override init() {
        super.init()
        if let packet = file.read(), packet.workout.active || packet.report.state == .waiting {
            workout = packet.workout
            health = packet.report.state
            readings = packet.report.readings
            selected = packet.workout.logged.last?.exercise ?? packet.workout.exercises.first ?? ""
        }
        link.receive = { [weak self] in self?.receive($0) }
        link.activate()
    }

    func start(fromPhone: Bool = false) {
        guard !busy, workout?.active != true else { return }
        busy = true
        warning = nil
        // A manual start also joins an existing phone workout if one is reachable.
        link.requestCurrent(fromPhone: fromPhone) { [weak self] current in
            guard let self else { return }
            if fromPhone && current == nil {
                self.busy = false
                self.warning = localized("No se pudo conectar al iPhone.", "Couldn't connect to iPhone.")
                return
            }
            let now = Workout.now
            let entry = current ?? Workout(name: localized("Entrenamiento libre", "Free workout"),
                                           start: now, updated: now)
            self.workout = entry
            self.selected = entry.logged.last?.exercise ?? entry.exercises.first ?? ""
            self.readings = Readings()
            self.health = .watch
            self.commit()
            Task { await self.beginHealth(entry) }
        }
    }

    private func beginHealth(_ entry: Workout) async {
        defer {
            busy = false
            if pendingStop { stop() }
        }
        do {
            guard try await StrengthHealth.authorize() else {
                sensorFailure()
                return
            }
            guard workout?.id == entry.id, workout?.active == true else { return }
            let config = StrengthHealth.configuration()
            let session = try HKWorkoutSession(healthStore: StrengthHealth.store, configuration: config)
            let builder = configure(session)
            session.startActivity(with: entry.startDate)
            try await builder.beginCollection(at: entry.startDate)
            try await builder.addMetadata(StrengthHealth.metadata(entry.id))
        } catch { sensorFailure() }
    }

    private func configure(_ session: HKWorkoutSession) -> HKLiveWorkoutBuilder {
        let builder = session.associatedWorkoutBuilder()
        builder.dataSource = HKLiveWorkoutDataSource(healthStore: StrengthHealth.store,
                                                     workoutConfiguration: session.workoutConfiguration)
        session.delegate = self
        builder.delegate = self
        self.session = session
        self.builder = builder
        return builder
    }

    // Give Watch Connectivity time to deliver queued edits when watchOS wakes us.
    func drainTransfers() async {
        recover()
        let connection = WCSession.default
        while !Task.isCancelled && (connection.activationState != .activated || connection.hasContentPending || recovering || health == .waiting) {
            try? await Task.sleep(for: .milliseconds(150))
        }
    }

    func recover() {
        guard (workout?.active == true || health == .waiting), session == nil, !recovering, !busy else { return }
        recovering = true
        Task {
            defer {
                recovering = false
                if pendingStop { stop() }
            }
            guard let live = try? await StrengthHealth.store.recoverActiveWorkoutSession() else {
                sensorFailure()
                return
            }
            read(configure(live))
            if health == .waiting, let end = workout?.endDate {
                if live.state == .stopped { await saveHealth(end: end) }
                else { live.stopActivity(with: end) }
            }
        }
    }

    private func sensorFailure() {
        builder?.discardWorkout()
        clearSession()
        if workout?.active == true {
            warning = localized("Sin sensores. Puedes seguir anotando series.",
                                "Sensors unavailable. You can still log sets.")
        } else if health == .waiting {
            complete(.failed)
        }
    }

    func choose(_ id: String) {
        guard Exercise.byID[id] != nil, workout?.active == true else { return }
        selected = id
        workout?.select(id)
        commit()
    }

    func log(kg: Double, reps: Int, replacing id: String?) {
        guard Exercise.byID[selected] != nil, workout?.active == true else { return }
        workout?.log(selected, kg: kg, reps: reps, replacing: id, restSeconds: link.restSeconds)
        commit()
        WKInterfaceDevice.current().play(.success)
    }

    func adjustRest(_ action: Workout.RestAction, for setID: String) {
        guard var entry = workout, entry.adjustRest(action, for: setID) else { return }
        workout = entry
        commit()
        WKInterfaceDevice.current().play(.click)
    }

    private func receive(_ packet: WorkoutPacket) {
        guard let current = workout, current.active, packet.workout.id == current.id else { return }
        let merged = current.merging(packet.workout)
        workout = merged
        if !merged.exercises.contains(selected) {
            selected = merged.logged.last?.exercise ?? merged.exercises.first ?? ""
        }
        if merged.active {
            commit(send: merged != packet.workout)
        } else {
            stop()
        }
    }

    private func commit(send: Bool = true) {
        guard let workout else { return }
        let packet = WorkoutPacket(workout: workout, report: WorkoutReport(state: health, readings: readings))
        do { try file.write(packet) }
        catch { warning = localized("No se guardó la copia local.", "Local copy could not be saved.") }
        if send { link.whenActivated { self.link.publish(packet) } }
    }

    func finish(discard: Bool) {
        guard var entry = workout, entry.active else { return }
        entry.finish(discard: discard)
        guard !entry.active else { return }
        workout = entry
        stop()
    }

    private func stop() {
        // The iPhone may finish while watchOS is still showing its permission sheet.
        if busy || recovering {
            pendingStop = true
            return
        }
        pendingStop = false
        if workout?.deleted == true {
            builder?.discardWorkout()
            complete(.discarded)
        } else if let session, let end = workout?.endDate {
            health = .waiting
            busy = true
            commit()
            session.stopActivity(with: end)
        } else {
            complete(.failed)
        }
    }

    private func saveHealth(end: Date) async {
        guard let builder, health == .waiting else { return }
        do {
            try await builder.endCollection(at: end)
            read(builder)
            let result = try await builder.finishWorkout()
            complete(result == nil ? .failed : .saved)
        } catch { sensorFailure() }
    }

    private func clearSession() {
        let old = session
        session = nil
        builder = nil
        old?.end()
    }

    private func complete(_ state: HealthState) {
        clearSession()
        health = state
        if state == .discarded { readings = Readings() }
        busy = false
        commit()
        if state == .discarded { workout = nil }
    }

    private func read(_ builder: HKLiveWorkoutBuilder) {
        guard builder === self.builder, let workout else { return }
        let unit = HKUnit.count().unitDivided(by: .minute())
        let pulse = builder.statistics(for: StrengthHealth.pulse)
        let energy = builder.statistics(for: StrengthHealth.energy)
        var values = Readings()
        values.bpm = pulse?.mostRecentQuantity().map { Int($0.doubleValue(for: unit).rounded()) }
        values.pulseAt = pulse?.mostRecentQuantityDateInterval().map { Int64($0.end.timeIntervalSince1970 * 1000) }
        values.average = pulse?.averageQuantity().map { Int($0.doubleValue(for: unit).rounded()) }
        values.peak = pulse?.maximumQuantity().map { Int($0.doubleValue(for: unit).rounded()) }
        values.kcal = energy?.sumQuantity().map { Int($0.doubleValue(for: .kilocalorie()).rounded()) }
        guard values != readings else { return }
        readings = values
        link.sendReadings(values, id: workout.id)
    }
}

extension WatchTraining: HKWorkoutSessionDelegate, HKLiveWorkoutBuilderDelegate {
    nonisolated func workoutSession(_ session: HKWorkoutSession, didChangeTo state: HKWorkoutSessionState,
                                    from oldState: HKWorkoutSessionState, date: Date) {
        Task { @MainActor in
            guard session === self.session else { return }
            if state == .stopped { await self.saveHealth(end: date) }
            else if state == .ended { self.sensorFailure() }
        }
    }

    nonisolated func workoutSession(_ session: HKWorkoutSession, didFailWithError error: Error) {
        Task { @MainActor in
            if session === self.session { self.sensorFailure() }
        }
    }

    nonisolated func workoutBuilder(_ builder: HKLiveWorkoutBuilder, didCollectDataOf types: Set<HKSampleType>) {
        Task { @MainActor in self.read(builder) }
    }

    nonisolated func workoutBuilderDidCollectEvent(_ workoutBuilder: HKLiveWorkoutBuilder) {}
}
