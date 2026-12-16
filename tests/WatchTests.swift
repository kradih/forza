import Foundation

@main
struct WatchTests {
    static func testStopwatch() {
        var timer = HoldStopwatch()
        precondition(!timer.active && timer.seconds(at: 0) == 0)
        timer.toggle(at: 1000)
        precondition(timer.running && timer.seconds(at: 1999) == 0)
        timer.toggle(at: 3750)
        precondition(!timer.running && timer.seconds(at: 30_000) == 2)
        timer.toggle(at: 40_000)
        precondition(timer.seconds(at: 40_250) == 3)
        precondition(timer.seconds(at: 12_000_000) == 9999)
        timer.reset()
        precondition(!timer.active && timer.seconds(at: 50_000) == 0)
    }

    static func testRest() throws {
        let start = Workout.now - 1000
        var workout = Workout(name: "Rest", start: start, updated: start)
        precondition(workout.remainingRest(at: start) == 0)
        workout.log("ruso", kg: 8, reps: 12, restSeconds: 135)
        let first = workout.logged[0]
        let deadline = first.at + 135_000
        precondition(workout.remainingRest(at: first.at) == 135)
        precondition(workout.remainingRest(at: deadline - 1) == 1)
        precondition(workout.remainingRest(at: deadline) == 0)
        workout.log("ruso", kg: 10, reps: 10, replacing: first.id)
        workout.select("press")
        precondition(workout.rest?.until == deadline)

        var phone = PhoneJournal()
        phone.receive(WorkoutPacket(workout: workout, report: WorkoutReport(state: .watch)))
        var edit = phone.claim()!
        edit.rest = RestTimer(setID: first.id, until: deadline + 15_000, updated: first.at + 5000)
        let extended = phone.update(edit)!.workout
        precondition(workout.merging(extended).remainingRest(at: deadline) == 15)
        let data = try JSONEncoder().encode(extended)
        let restored = try JSONDecoder().decode(Workout.self, from: data)
        precondition(restored.remainingRest(at: first.at + 30_000) == 120)
        edit.rest = RestTimer(setID: first.id, until: 0, updated: first.at + 6000)
        let skipped = phone.update(edit)!.workout
        precondition(skipped.merging(extended).remainingRest(at: first.at + 6100) == 0)
        precondition(extended.merging(skipped).rest?.until == 0)

        // The watch can edit the same countdown without editing the set or workout.
        var watch = extended
        let tap = first.at + 8000
        precondition(watch.adjustRest(.extend, for: first.id, at: tap))
        precondition(watch.adjustRest(.extend, for: first.id, at: tap))
        precondition(watch.rest?.updated == tap + 1 && watch.rest?.until == deadline + 45_000)
        precondition(watch.sets == extended.sets && watch.updated == extended.updated)
        let packet = WorkoutPacket(workout: watch, report: WorkoutReport(state: .watch))
        phone.receive(packet)
        precondition(phone.inbox[watch.id]?.workout.rest == watch.rest)
        var simultaneous = watch
        precondition(simultaneous.adjustRest(.extend, for: first.id, at: tap + 2))
        precondition(watch.adjustRest(.skip, for: first.id, at: tap + 2))
        precondition(simultaneous.merging(watch).rest == watch.merging(simultaneous).rest)
        precondition(simultaneous.merging(watch).rest?.until == 0)
        precondition(!watch.adjustRest(.extend, for: first.id, at: tap + 3))
        phone.receive(WorkoutPacket(workout: watch, report: packet.report))
        phone.receive(packet)
        precondition(phone.current?.rest?.until == 0 && phone.inbox[watch.id]?.workout.rest?.until == 0)
        precondition(!workout.adjustRest(.extend, for: first.id, at: deadline))

        workout.log("press", kg: 10, reps: 8, restSeconds: 0)
        precondition(!workout.adjustRest(.extend, for: workout.logged.last!.id))
        precondition(workout.merging(extended).remainingRest(at: workout.logged.last!.at) == 0)
        workout.log("press", kg: 10, reps: 8)
        let last = workout.logged.last!
        precondition(!workout.adjustRest(.skip, for: first.id))
        precondition(skipped.merging(workout).remainingRest(at: last.at) == 90)
        var removed = workout
        removed.sets[2].deleted = true
        removed.rest = nil
        precondition(workout.merging(removed).rest == nil)
        workout.finish(discard: false)
        precondition(!workout.adjustRest(.extend, for: last.id))
        precondition(workout.merging(extended).remainingRest(at: last.at) == 0)
    }

    static func main() throws {
        try testRest()
        testStopwatch()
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
