import Foundation
import WatchConnectivity

// Only explicit requests can start a workout. Background delivery can be delayed by hours.
final class WorkoutLink: NSObject, WCSessionDelegate {
    var receive: ((WorkoutPacket) -> Void)?
    var readings: ((String, Readings) -> Void)?
    var claim: (() -> Workout?)?
    var availabilityChanged: (() -> Void)?
    private var waiting: [() -> Void] = []

    func activate() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    var connected: Bool {
        guard WCSession.isSupported(), WCSession.default.activationState == .activated else { return false }
        #if os(iOS)
        return WCSession.default.isPaired && (WCSession.default.isWatchAppInstalled || WCSession.default.isReachable)
        #else
        return true
        #endif
    }

    var reachable: Bool { connected && WCSession.default.isReachable }

    // The phone owns the preference. The watch keeps its last value for offline starts.
    var restSeconds: Int { UserDefaults.standard.object(forKey: "restSeconds") as? Int ?? 90 }

    func setRest(_ seconds: Int) {
        guard (0...3599).contains(seconds) else { return }
        UserDefaults.standard.set(seconds, forKey: "restSeconds")
        #if os(iOS)
        shareRest()
        #endif
    }

    #if os(iOS)
    func shareRest() {
        guard connected else { return }
        let session = WCSession.default
        var context = session.applicationContext
        guard context["restSeconds"] as? Int != restSeconds else { return }
        context["restSeconds"] = restSeconds
        try? session.updateApplicationContext(context)
        if session.isReachable {
            session.sendMessage(["restSeconds": restSeconds], replyHandler: nil, errorHandler: nil)
        }
    }

    var paired: Bool {
        WCSession.isSupported() && WCSession.default.activationState == .activated && WCSession.default.isPaired
    }
    #endif

    func whenActivated(_ action: @escaping () -> Void) {
        if WCSession.isSupported(), WCSession.default.activationState != .activated {
            waiting.append(action)
        } else {
            action()
        }
    }

    @discardableResult
    func publish(_ packet: WorkoutPacket) -> Bool {
        guard connected, let data = try? JSONEncoder().encode(packet) else { return false }
        let session = WCSession.default
        let payload = ["workout": data]
        // Latest state replaces previous live updates. Keep each final result in the
        // delivery queue even if the user starts another workout while out of range.
        var context: [String: Any] = payload
        #if os(iOS)
        context["restSeconds"] = restSeconds
        #endif
        let queued = (try? session.updateApplicationContext(context)) != nil
        if !packet.workout.active { session.transferUserInfo(payload) }
        if session.isReachable { session.sendMessage(payload, replyHandler: nil, errorHandler: nil) }
        return queued || !packet.workout.active
    }

    func sendReadings(_ values: Readings, id: String) {
        guard connected, WCSession.default.isReachable,
              let data = try? JSONEncoder().encode(values) else { return }
        WCSession.default.sendMessage(["id": id, "readings": data], replyHandler: nil, errorHandler: nil)
    }

    #if os(watchOS)
    // On a cold launch WCSession can activate before the iPhone is reachable.
    // A reply without a workout is conclusive. A transport failure is transient.
    private var request: ((Workout?) -> Void)?
    private var requestID = UUID()
    private var sending = false

    func requestCurrent(fromPhone: Bool, reply: @escaping (Workout?) -> Void) {
        guard request == nil else { return }
        let id = UUID()
        requestID = id
        request = reply
        // A standalone start should remain quick out of range. Once a message is in
        // flight give the phone time to wake and answer, just as on a remote start.
        if !fromPhone {
            DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
                if !self.sending { self.completeRequest(id, workout: nil) }
            }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 12) {
            self.completeRequest(id, workout: nil)
        }
        sendRequestIfReady()
    }

    private func sendRequestIfReady() {
        guard request != nil, !sending, reachable else { return }
        let id = requestID
        sending = true
        WCSession.default.sendMessage(["claim": true], replyHandler: { message in
            let workout = (message["current"] as? Data).flatMap { try? JSONDecoder().decode(Workout.self, from: $0) }
            let seconds = message["restSeconds"] as? Int
            DispatchQueue.main.async {
                if let seconds { self.setRest(seconds) }
                self.completeRequest(id, workout: workout)
            }
        }, errorHandler: { _ in
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                guard self.requestID == id else { return }
                self.sending = false
                self.sendRequestIfReady()
            }
        })
    }

    private func completeRequest(_ id: UUID, workout: Workout?) {
        guard requestID == id, let reply = request else { return }
        request = nil
        sending = false
        reply(workout)
    }
    #endif

    func sessionReachabilityDidChange(_ session: WCSession) {
        DispatchQueue.main.async {
            #if os(watchOS)
            self.sendRequestIfReady()
            #endif
            self.availabilityChanged?()
        }
    }

    func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async {
            let actions = self.waiting
            self.waiting.removeAll()
            actions.forEach { $0() }
            #if os(watchOS)
            self.sendRequestIfReady()
            #endif
            self.availabilityChanged?()
        }
    }

    #if os(iOS)
    func sessionWatchStateDidChange(_ session: WCSession) {
        DispatchQueue.main.async { self.availabilityChanged?() }
    }
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }
    #endif

    func session(_ session: WCSession, didReceiveMessage message: [String: Any],
                 replyHandler: @escaping ([String: Any]) -> Void) {
        DispatchQueue.main.async {
            guard message["claim"] as? Bool == true else { replyHandler([:]); return }
            var reply: [String: Any] = ["restSeconds": self.restSeconds]
            if let workout = self.claim?(), let data = try? JSONEncoder().encode(workout) {
                reply["current"] = data
            }
            replyHandler(reply)
        }
    }

    func session(_ session: WCSession, didReceiveMessage message: [String: Any]) { decode(message) }
    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any]) { decode(userInfo) }
    func session(_ session: WCSession, didReceiveApplicationContext context: [String: Any]) { decode(context) }

    private func decode(_ payload: [String: Any]) {
        #if os(watchOS)
        if let seconds = payload["restSeconds"] as? Int {
            DispatchQueue.main.async { self.setRest(seconds) }
        }
        #endif
        if let data = payload["workout"] as? Data,
           let packet = try? JSONDecoder().decode(WorkoutPacket.self, from: data) {
            DispatchQueue.main.async { self.receive?(packet) }
        } else if let id = payload["id"] as? String, let data = payload["readings"] as? Data,
                  let values = try? JSONDecoder().decode(Readings.self, from: data) {
            DispatchQueue.main.async { self.readings?(id, values) }
        }
    }
}
