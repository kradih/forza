import Foundation

@main
struct WatchTests {
    static func main() throws {
        let start = Workout.now - 1000
        var session = Workout(name: "Free workout", start: start, updated: start)
        let id = session.id
        var phone = PhoneJournal()
        precondition(phone.update(session)?.report.state == .phone)
        var watch = phone.claim()!
        precondition(watch.id == id && phone.reports[id]?.state == .watch)
        watch.finish(discard: false)
        precondition(watch.active)
        watch.log("press", kg: -1, reps: 10)
        watch.log("press", kg: 5, reps: 0)
        precondition(watch.logged.isEmpty)
        watch.log("press", kg: 12.5, reps: 10)
        watch.log("bulgara", kg: 12, reps: 10)
        watch.log("flexion", kg: 0, reps: 10)
        precondition(Exercise.all.count == 60)
        var core = Workout(name: "Core", start: start, updated: start)
        core.log("plancha-lateral", kg: 5, reps: 45)
        let sidePlank = Exercise.byID["plancha-lateral"]!
        precondition(sidePlank.unit == .seconds && sidePlank.perSide)
        precondition(sidePlank.summary(core.logged[0]).hasPrefix("45 s / "))
        precondition(core.volume == 0)
        core.log("crunch-lateral", kg: 5, reps: 8)
        precondition(core.volume == 80)
        core.log("ruso", kg: 12, reps: 10)
        precondition(core.volume == 200)
        precondition(watch.volume == 730)
        precondition(watch.exercises == ["press", "bulgara", "flexion"])

        session.log("remo1", kg: 15, reps: 10)
        _ = phone.update(session)
        let first = WorkoutPacket(workout: watch, report: WorkoutReport(state: .watch))
        phone.receive(first)
        let receipt = phone.inbox[id]!.token
        precondition(phone.current?.volume == 1030)
        // A watch can register with iOS after the session starts. Keep pending
        // edits across restarts and send only the final merged snapshot.
        var reconnect = phone
        reconnect.flush { _ in false }
        let pending = try JSONEncoder().encode(reconnect)
        reconnect = try JSONDecoder().decode(PhoneJournal.self, from: pending)
        precondition(reconnect.outbox?[id]?.workout.volume == 1030)
        var closed = reconnect.current!
        closed.finish(discard: false)
        precondition(reconnect.update(closed)?.report.state == .waiting)
        reconnect.receive(first)
        var sends = 0
        reconnect.flush { packet in
            precondition(packet.workout == closed)
            sends += 1
            return true
        }
        reconnect.flush { _ in preconditionFailure("Session was sent twice") }
        precondition(sends == 1 && reconnect.current == nil && reconnect.outbox == nil)
        watch = watch.merging(phone.current!)
        let original = watch.sets[0]
        watch.log("press", kg: 14, reps: 8, replacing: original.id)
        precondition(watch.sets.count == 4 && watch.sets[0].at == original.at)
        precondition(watch.sets[0].updated > original.updated && watch.volume == 1004)
        precondition(phone.current!.merging(watch).volume == watch.volume)
        watch.log("press", kg: 15, reps: 12)
        watch.finish(discard: false)
        let saved = WorkoutPacket(workout: watch, report: WorkoutReport(state: .saved, readings: Readings(kcal: 138)))
        phone.receive(saved)
        phone.acknowledge(id: id, token: receipt)
        precondition(phone.current == nil && phone.inbox[id]?.workout.logged.count == 5)
        let data = try JSONEncoder().encode(phone)
        var reloaded = try JSONDecoder().decode(PhoneJournal.self, from: data)
        reloaded.acknowledge(id: id, token: reloaded.inbox[id]!.token)
        reloaded.receive(first)
        reloaded.receive(saved)
        precondition(reloaded.inbox.isEmpty && reloaded.current == nil)
        precondition(reloaded.reports[id]?.readings.kcal == 138)
        precondition(reloaded.update(watch) == nil)

        var discard = PhoneJournal()
        discard.receive(first)
        session.finish(discard: true)
        precondition(discard.update(session)?.report.state == .discarded)
        discard.receive(first)
        precondition(discard.current == nil && discard.reports[id]?.state == .discarded)
        print("Watch workout, volume, merging, persistence and delivery checks passed.")
    }
}
