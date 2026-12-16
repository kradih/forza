import Foundation

// Same stable exercise and set identifiers as the Forza journal. Dates are Unix milliseconds.
struct Lift: Codable, Equatable, Identifiable {
    var id = UUID().uuidString
    var exercise: String
    var at: Int64
    var updated: Int64
    var deleted = false
    var kg: Double
    var reps: Int
    var rir: Int?
}

// A deadline survives delayed delivery, a suspended screen and a restart.
// An explicit zero keeps a skipped rest from reappearing after a merge.
struct RestTimer: Codable, Equatable {
    let setID: String
    let until: Int64
    let updated: Int64
}

struct Workout: Codable, Equatable, Identifiable {
    var id = UUID().uuidString
    var name: String
    var nameKey: String? = "freeWorkout"
    var exercises: [String] = []
    var sets: [Lift] = []
    var start: Int64
    var end: Int64?
    var updated: Int64
    var deleted = false
    var effort: Int?
    var feeling: String?
    var rest: RestTimer?

    static var now: Int64 { Int64(Date().timeIntervalSince1970 * 1000) }
    var startDate: Date { Date(timeIntervalSince1970: Double(start) / 1000) }
    var endDate: Date? { end.map { Date(timeIntervalSince1970: Double($0) / 1000) } }
    var active: Bool { end == nil && !deleted }
    var logged: [Lift] { sets.filter { !$0.deleted } }

    func remainingRest(at now: Int64) -> Int {
        guard active, let rest, rest.until > now else { return 0 }
        return Int((rest.until - now + 999) / 1000)
    }

    enum RestAction { case extend, skip }

    mutating func adjustRest(_ action: RestAction, for setID: String, at now: Int64 = Self.now) -> Bool {
        guard active, let rest, rest.setID == setID, rest.until > now,
              sets.last(where: { !$0.deleted })?.id == setID else { return false }
        let until = action == .extend ? rest.until + 15_000 : 0
        self.rest = RestTimer(setID: setID, until: until, updated: max(now, rest.updated + 1))
        return true
    }

    mutating func select(_ exercise: String) {
        guard active, !exercises.contains(exercise) else { return }
        exercises.append(exercise)
        updated = max(updated + 1, Self.now)
    }

    mutating func log(_ exercise: String, kg: Double, reps: Int, replacing id: String? = nil,
                      restSeconds: Int = 90) {
        guard active, (0...9999).contains(kg), (1...9999).contains(reps) else { return }
        if let id {
            guard let index = sets.firstIndex(where: { $0.id == id && !$0.deleted && $0.exercise == exercise })
            else { return }
            updated = max(Self.now, updated + 1, sets[index].updated + 1)
            sets[index].kg = kg
            sets[index].reps = reps
            sets[index].updated = updated
            return
        }
        select(exercise)
        let at = max(Self.now, start, (sets.last?.at ?? 0) + 1)
        updated = max(updated + 1, at)
        let lift = Lift(exercise: exercise, at: at, updated: updated, kg: kg, reps: reps)
        sets.append(lift)
        let until = restSeconds > 0 ? at + Int64(restSeconds) * 1000 : 0
        rest = RestTimer(setID: lift.id, until: until, updated: at)
    }

    mutating func finish(discard: Bool) {
        guard active, discard || !logged.isEmpty else { return }
        updated = max(updated + 1, Self.now, sets.last?.at ?? start)
        deleted = discard
        rest = nil
        if !discard { end = updated }
    }

    // Phone and watch may both log sets before either receives the other device's last edit.
    // Finish and discard are terminal even when a queued update arrives out of order.
    func merging(_ other: Workout) -> Workout {
        guard id == other.id, start == other.start else { return self }
        var result = other.updated > updated ? other : self
        var rows: [String: Lift] = [:]
        for row in sets + other.sets {
            if let old = rows[row.id], old.updated > row.updated ||
                (old.updated == row.updated && old.deleted) { continue }
            rows[row.id] = row
        }
        result.sets = rows.values.sorted { $0.at == $1.at ? $0.id < $1.id : $0.at < $1.at }
        for row in result.logged where !result.exercises.contains(row.exercise) {
            result.exercises.append(row.exercise)
        }
        result.deleted = deleted || other.deleted
        if end != nil || other.end != nil {
            result.end = max(end ?? 0, other.end ?? 0, result.sets.last?.at ?? start)
        }
        // A timer change and a workout edit can arrive in either order.
        // If both devices edit in the same millisecond, prefer the earlier deadline (skip wins).
        let lastID = result.sets.last(where: { !$0.deleted })?.id
        result.rest = result.active ? [rest, other.rest].compactMap { $0 }
            .filter { $0.setID == lastID }
            .max { $0.updated == $1.updated ? $0.until > $1.until : $0.updated < $1.updated } : nil
        return result
    }
}

struct Readings: Codable, Equatable {
    var bpm: Int?
    var average: Int?
    var peak: Int?
    var kcal: Int?
    var pulseAt: Int64?
}

enum HealthState: String, Codable {
    case phone, watch, waiting, saved, failed, discarded
}

struct WorkoutReport: Codable {
    var state: HealthState
    var readings = Readings()
}

struct WorkoutPacket: Codable {
    var workout: Workout
    var report: WorkoutReport
}

// Keep sensor readings out of folder exports, WebView storage and device backups.
struct DeviceFile<Value: Codable> {
    private let url: URL

    init(_ name: String) {
        url = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent(name)
    }

    func read() -> Value? {
        guard let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(Value.self, from: data)
    }

    func write(_ value: Value) throws {
        let directory = url.deletingLastPathComponent()
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        let data = try JSONEncoder().encode(value)
        try data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        var file = url
        var attributes = URLResourceValues()
        attributes.isExcludedFromBackup = true
        try file.setResourceValues(attributes)
    }
}
