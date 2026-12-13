import Foundation

struct Exercise: Decodable, Identifiable {
    struct Translation: Decodable {
        let en: String
        let es: String
        var text: String { spanish ? es : en }
    }

    let id: String
    let name: Translation
    let group: Translation
    let weights: Int
    let perSide: Bool

    static let all: [Exercise] = {
        guard let url = Bundle.main.url(forResource: "Exercises", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let entries = try? JSONDecoder().decode([Exercise].self, from: data) else { return [] }
        return entries
    }()
    static let byID = Dictionary(uniqueKeysWithValues: all.map { ($0.id, $0) })

    func volume(_ lift: Lift) -> Double {
        let load = lift.kg * Double(lift.reps * max(weights, 1) * (perSide ? 2 : 1))
        return (load * 100).rounded() / 100
    }
}

let spanish = Locale.preferredLanguages.first?.hasPrefix("es") == true

func localized(_ es: String, _ en: String) -> String {
    spanish ? es : en
}

extension Workout {
    var volume: Double {
        logged.reduce(0) { $0 + (Exercise.byID[$1.exercise]?.volume($1) ?? 0) }
    }
}
