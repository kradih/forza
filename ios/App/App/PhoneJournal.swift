import Foundation

// Retain the last snapshot for each incoming workout until IndexedDB confirms its write.
// A token prevents a slow acknowledgement from removing a newer set.
struct PhoneJournal: Codable {
    struct Incoming: Codable {
        var token = UUID().uuidString
        var workout: Workout
    }

    var inbox: [String: Incoming] = [:]
    var reports: [String: WorkoutReport] = [:]
    var current: Workout?
    // Older journals have no outbox. Only keep the newest unsent copy per workout.
    private(set) var outbox: [String: WorkoutPacket]?

    mutating func flush(_ publish: (WorkoutPacket) -> Bool) {
        guard let pending = outbox else { return }
        for (id, packet) in pending where publish(packet) { outbox?[id] = nil }
        if outbox?.isEmpty == true { outbox = nil }
    }

    mutating func claim() -> Workout? {
        guard let current, current.active else { return nil }
        reports[current.id]?.state = .watch
        return current
    }

    mutating func acknowledge(id: String, token: String) {
        if inbox[id]?.token == token { inbox[id] = nil }
    }

    mutating func receive(_ packet: WorkoutPacket) {
        let incoming = packet.workout
        let id = incoming.id
        if !incoming.active { outbox?[id] = nil }
        if let status = reports[id]?.state {
            if status == .discarded || status == .saved || status == .failed { return }
            if incoming.active && status == .waiting { return }
        }
        let prior = current?.id == id ? current : inbox[id]?.workout
        let merged = prior?.merging(incoming) ?? incoming
        if merged.active {
            if current == nil || current?.id == id { current = merged }
        } else if current?.id == id {
            current = nil
        }
        var report = packet.report
        if let latest = reports[id]?.readings, incoming.active,
           (latest.pulseAt ?? 0) > (report.readings.pulseAt ?? 0) {
            report.readings = latest
        }
        if merged.deleted { report = WorkoutReport(state: .discarded) }
        reports[id] = report
        if outbox?[id] != nil { outbox?[id] = WorkoutPacket(workout: merged, report: report) }
        inbox[id] = Incoming(workout: merged)
    }

    mutating func update(_ workout: Workout) -> WorkoutPacket? {
        let id = workout.id
        var report = reports[id] ?? WorkoutReport(state: .phone)
        guard report.state == .watch || report.state == .phone else { return nil }
        let onWatch = report.state == .watch
        var merged = workout
        if let current, current.id == id { merged = current.merging(workout) }
        if merged.active {
            current = merged
        } else {
            if current?.id == id { current = nil }
            if merged.deleted {
                report = WorkoutReport(state: .discarded)
                inbox[id] = nil
            } else {
                report.state = .waiting
            }
        }
        reports[id] = report
        let packet = WorkoutPacket(workout: merged, report: report)
        if onWatch {
            if outbox == nil { outbox = [:] }
            outbox?[id] = packet
        }
        return packet
    }
}
