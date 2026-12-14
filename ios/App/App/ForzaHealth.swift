import Capacitor
import HealthKit

// The native delegate is active before the WebView opens, including background deliveries.
final class PhoneWorkouts {
    static let shared = PhoneWorkouts()
    private let link = WorkoutLink()
    private let file = DeviceFile<PhoneJournal>("watch-journal.json")
    private(set) var journal = PhoneJournal()
    var changed: (() -> Void)?
    var live: ((String, Readings) -> Void)?
    private(set) var storageError = false
    private var launch: Task<Void, Never>?
    private enum LaunchState: String { case ready, permission, offline }
    private var launchState = LaunchState.ready

    var watchStatus: String {
        guard link.paired else { return "unpaired" }
        if launch != nil { return "connecting" }
        if !link.connected && launchState == .offline { return "missing" }
        return launchState.rawValue
    }

    func activate() {
        journal = file.read() ?? PhoneJournal()
        link.claim = { [weak self] in
            guard let self, let current = self.journal.claim() else { return nil }
            self.cancelLaunch()
            self.persist()
            return current
        }
        link.availabilityChanged = { [weak self] in
            guard let self else { return }
            self.link.shareRest()
            if self.link.connected, self.journal.outbox != nil {
                self.journal.flush(self.link.publish)
                self.persist()
            } else {
                self.changed?()
            }
        }
        link.receive = { [weak self] packet in
            guard let self else { return }
            self.journal.receive(packet)
            if self.journal.current?.id == packet.workout.id || self.journal.current == nil {
                self.cancelLaunch()
            }
            self.persist()
        }
        link.readings = { [weak self] id, readings in
            guard let self, self.journal.reports[id]?.state == .watch else { return }
            self.journal.reports[id]?.readings = readings
            self.live?(id, readings)
        }
        link.activate()
    }

    private func persist(notify: Bool = true) {
        do {
            try file.write(journal)
            storageError = false
        } catch { storageError = true }
        if notify { changed?() }
    }

    func acknowledge(id: String, token: String) {
        journal.acknowledge(id: id, token: token)
        persist(notify: false)
    }

    func setRest(_ seconds: Int) {
        link.setRest(seconds)
    }

    private func cancelLaunch() {
        launch?.cancel()
        launch = nil
        launchState = .ready
    }

    private func connectWatch(id: String) {
        guard launch == nil else { return }
        launch = Task { @MainActor in
            defer {
                if !Task.isCancelled {
                    self.launch = nil
                    self.changed?()
                }
            }
            // After an update the installation flag can be stale. HealthKit can
            // still wake the paired watch, even before live transfers are available.
            for _ in 0..<16 where !self.link.paired {
                do { try await Task.sleep(for: .milliseconds(250)) } catch { return }
            }
            guard self.link.paired, self.canLaunch(id) else { return }
            self.launchState = .permission
            guard (try? await StrengthHealth.authorize()) == true, self.canLaunch(id) else { return }
            self.launchState = .offline
            // Build 2 on the watch can fail its first request before WCSession becomes
            // reachable. Wake it once more only if this exact workout is still unclaimed.
            for attempt in 0...1 {
                guard self.canLaunch(id), self.link.paired else { return }
                do {
                    try await StrengthHealth.store.startWatchApp(toHandle: StrengthHealth.configuration())
                } catch {
                    if !self.link.reachable { return }
                }
                for tick in 1...24 {
                    do { try await Task.sleep(for: .milliseconds(250)) } catch { return }
                    guard self.canLaunch(id) else { return }
                    if attempt == 0 && tick >= 8 && self.link.reachable { break }
                }
            }
        }
        changed?()
    }

    private func canLaunch(_ id: String) -> Bool {
        !Task.isCancelled && journal.current?.id == id && journal.reports[id]?.state == .phone
    }

    func submit(_ workout: Workout, start: Bool, kcal: Double?) {
        let id = workout.id
        let onWatch = journal.reports[id]?.state == .watch
        let previous = journal.current?.id
        guard let packet = journal.update(workout) else { return }
        if previous != journal.current?.id { cancelLaunch() }
        if onWatch {
            journal.flush(link.publish)
            persist()
            return
        }
        persist()
        if start && workout.active {
            connectWatch(id: id)
        } else if !workout.active && !workout.deleted {
            Task { @MainActor in
                let saved = (try? await StrengthHealth.save(packet.workout, kcal: kcal)) == true
                self.journal.reports[id]?.state = saved ? .saved : .failed
                self.persist()
            }
        }
    }
}

@objc(ForzaHealth)
final class ForzaHealth: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ForzaHealth"
    let jsName = "ForzaHealth"
    let pluginMethods: [CAPPluginMethod] = ["submit", "snapshot", "acknowledge", "setRest"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private let workouts = PhoneWorkouts.shared

    override func load() {
        workouts.changed = { [weak self] in self?.notifyListeners("changed", data: [:]) }
        workouts.live = { [weak self] id, readings in
            guard let data = try? JSONEncoder().encode(readings) else { return }
            self?.notifyListeners("readings", data: ["id": id, "json": String(decoding: data, as: UTF8.self)])
        }
    }

    @objc func setRest(_ call: CAPPluginCall) {
        guard let seconds = call.getInt("seconds"), (0...3599).contains(seconds) else {
            call.reject("Invalid rest time")
            return
        }
        DispatchQueue.main.async {
            self.workouts.setRest(seconds)
            call.resolve()
        }
    }

    @objc func submit(_ call: CAPPluginCall) {
        guard let json = call.getString("json"),
              let entry = try? JSONDecoder().decode(Workout.self, from: Data(json.utf8)) else {
            call.reject("Invalid session")
            return
        }
        DispatchQueue.main.async {
            self.workouts.submit(entry, start: call.getBool("start") == true, kcal: call.getDouble("kcal"))
            call.resolve()
        }
    }

    @objc func snapshot(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            do {
                let data = try JSONEncoder().encode(self.workouts.journal)
                call.resolve(["json": String(decoding: data, as: UTF8.self),
                              "storageError": self.workouts.storageError,
                              "watchStatus": self.workouts.watchStatus])
            } catch { call.reject(error.localizedDescription) }
        }
    }

    @objc func acknowledge(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let token = call.getString("token") else {
            call.reject("Invalid receipt")
            return
        }
        DispatchQueue.main.async {
            self.workouts.acknowledge(id: id, token: token)
            call.resolve()
        }
    }
}
