import SwiftUI
import WatchKit

extension Color {
    static let forza = Color(red: 1, green: 0.38, blue: 0.18)
}

struct WorkoutScreen: View {
    @EnvironmentObject private var training: WatchTraining
    @State private var page = 0

    var body: some View {
        Group {
            if let workout = training.workout, workout.active {
                TabView(selection: $page) {
                    SetPage(workout: workout).id(workout.id).tag(0)
                    Metrics(workout: workout, values: training.readings).tag(1)
                }
                .tabViewStyle(.page)
                .onChange(of: workout.id, initial: true) { page = 0 }
            } else if training.health == .waiting {
                ProgressView(localized("Guardando", "Saving"))
            } else if training.busy {
                ProgressView(localized("Conectando", "Connecting"))
            } else {
                ScrollView {
                    if let workout = training.workout, !workout.deleted {
                        Label(localized("Completado", "Completed"), systemImage: "checkmark.circle.fill")
                            .font(.headline).foregroundStyle(.green)
                        Metrics(workout: workout, values: training.readings)
                        Text(training.health == .saved
                             ? localized("Guardado en Salud", "Saved to Health")
                             : localized("Guardado en Forza. No se pudo guardar en Salud.",
                                         "Saved in Forza. Couldn't save to Health."))
                            .font(.footnote).foregroundStyle(.secondary)
                    } else {
                        Image(systemName: "dumbbell.fill").font(.largeTitle).foregroundStyle(Color.forza)
                        Text("FORZA").font(.title2.bold().italic())
                        Text(localized("Fuerza", "Strength")).foregroundStyle(.secondary)
                    }
                    Button { training.start() } label: {
                        Label(localized("Empezar", "Start"), systemImage: "play.fill")
                    }
                    .buttonStyle(.borderedProminent).padding(.top, 6)
                }
            }
        }
        .alert("Forza", isPresented: Binding(get: { training.warning != nil },
                                            set: { if !$0 { training.warning = nil } })) {
            Button("OK") { training.warning = nil }
        } message: { Text(training.warning ?? "") }
    }
}

private struct SetPage: View {
    @EnvironmentObject private var training: WatchTraining
    let workout: Workout
    @State private var picking = false
    @State private var confirming = false
    @State private var editing: Field?
    @State private var choosingSet = false
    @State private var replacing: String?
    @State private var kg = 0.0
    @State private var reps = 10.0
    @State private var stopwatch = HoldStopwatch()
    @State private var displayedExercise = ""

    private enum Field: Int, Identifiable {
        case weight, reps
        var id: Int { rawValue }
    }

    var body: some View {
        let exercise = Exercise.byID[training.selected]
        let previous = workout.logged.filter { $0.exercise == training.selected }
        let index = previous.firstIndex { $0.id == replacing }
        ScrollView {
            VStack(spacing: 5) {
                Button { picking = true } label: {
                    HStack {
                        Text(exercise?.name.text ?? localized("Elegir ejercicio", "Choose exercise"))
                            .lineLimit(2).minimumScaleFactor(0.78)
                        Spacer(minLength: 2)
                        Image(systemName: "chevron.down").font(.caption2).foregroundStyle(Color.forza)
                    }
                    .font(.headline).multilineTextAlignment(.leading)
                    .padding(.horizontal, 4).frame(minHeight: 34)
                }
                .buttonStyle(.plain)
                if let exercise {
                    if stopwatch.running {
                        TimelineView(.periodic(from: .now, by: 1)) { context in
                            let now = Int64(context.date.timeIntervalSince1970 * 1000)
                            VStack(spacing: 5) {
                                controls(exercise, index, previous.count, Double(stopwatch.seconds(at: now)))
                            }
                        }
                    } else {
                        controls(exercise, index, previous.count, reps)
                    }
                    if replacing != nil {
                        Button(localized("Cancelar", "Cancel")) {
                            replacing = nil
                            kg = previous.last?.kg ?? 0
                            reps = Double(previous.last?.reps ?? 10)
                        }
                    } else if let last = previous.last {
                        Button { choosingSet = true } label: {
                            Label(exercise.summary(last), systemImage: "pencil")
                                .font(.caption).frame(minHeight: 34)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(localized("Editar series", "Edit sets"))
                    }
                    Button(localized("Nuevo ejercicio", "New exercise")) { picking = true }
                        .font(.footnote)
                }
                Button(localized("Finalizar", "Finish")) { confirming = true }
                    .foregroundStyle(Color.forza)
                    .disabled(training.busy)
            }
            .padding(.bottom, 18)
        }
        .onChange(of: training.selected, initial: true) {
            guard displayedExercise != training.selected else { return }
            displayedExercise = training.selected
            replacing = nil
            stopwatch.reset()
            kg = previous.last?.kg ?? (exercise?.weights == 0 ? 0 : 10)
            reps = Double(previous.last?.reps ?? 10)
        }
        .onChange(of: index) {
            if index == nil { replacing = nil }
        }
        .sheet(isPresented: $choosingSet) {
            List(Array(previous.enumerated()), id: \.element.id) { position, lift in
                Button {
                    stopwatch.reset()
                    kg = lift.kg
                    reps = Double(lift.reps)
                    replacing = lift.id
                    choosingSet = false
                } label: {
                    Text("\(position + 1) · \(exercise?.summary(lift) ?? "")")
                        .font(.body.monospacedDigit())
                }
            }
        }
        .sheet(isPresented: $picking) { ExercisePicker(workout: workout) }
        .sheet(item: $editing) { field in
            if field == .weight {
                NumberPicker(title: exercise?.weights == 0 ? localized("Lastre (kg)", "Load (kg)")
                             : localized("kg por mancuerna", "kg per dumbbell"), value: $kg, step: 0.5, minimum: 0)
            } else if let exercise {
                NumberPicker(title: exercise.countTitle, value: $reps, step: 1, minimum: 1)
            }
        }
        .confirmationDialog(localized("¿Finalizar?", "Finish workout?"), isPresented: $confirming,
                            titleVisibility: .visible) {
            if !workout.logged.isEmpty {
                Button(localized("Guardar", "Save")) { training.finish(discard: false) }
            }
            Button(localized("Descartar", "Discard"), role: .destructive) { training.finish(discard: true) }
            Button(localized("Continuar", "Keep training"), role: .cancel) {}
        }
    }

    @ViewBuilder
    private func controls(_ exercise: Exercise, _ index: Int?, _ count: Int, _ value: Double) -> some View {
        let load = exercise.weights == 0 ? localized("Lastre", "Load") : localized("kg / manc.", "kg / DB")
        HStack(spacing: 5) {
            fieldButton(load, kg, .weight)
            fieldButton(exercise.countLabel, value, .reps)
                .disabled(stopwatch.running)
        }
        if exercise.unit == .seconds && replacing == nil {
            HStack(spacing: 5) {
                Button {
                    let now = Workout.now
                    stopwatch.toggle(at: now)
                    reps = Double(stopwatch.seconds(at: now))
                } label: {
                    Label(stopwatch.running ? localized("Pausar", "Pause")
                          : stopwatch.active ? localized("Continuar", "Resume") : localized("Iniciar", "Start"),
                          systemImage: stopwatch.running ? "pause.fill" : "play.fill")
                        .font(.footnote.bold()).lineLimit(1).minimumScaleFactor(0.7)
                }
                Button {
                    stopwatch.reset()
                    reps = 0
                } label: { Image(systemName: "arrow.counterclockwise") }
                    .frame(width: 44)
                    .accessibilityLabel(localized("Reiniciar cronómetro", "Reset stopwatch"))
            }
        }
        Button {
            let logged = stopwatch.active ? stopwatch.seconds(at: Workout.now) : Int(reps)
            guard logged > 0 else { return }
            training.log(kg: kg, reps: logged, replacing: replacing)
            if stopwatch.active {
                stopwatch.reset()
                reps = Double(logged)
            }
            replacing = nil
        } label: {
            if let index {
                Label(localized("Guardar ", "Save set ") + String(index + 1), systemImage: "checkmark")
            } else {
                Label(localized("Serie ", "Set ") + String(count + 1), systemImage: "plus")
            }
        }
        .font(.headline)
        .buttonStyle(.borderedProminent)
        .disabled(value < 1)
    }

    private func fieldButton(_ label: String, _ value: Double, _ field: Field) -> some View {
        Button {
            if field == .reps {
                stopwatch.reset()
                reps = max(1, reps)
            }
            editing = field
        } label: {
            VStack(spacing: 0) {
                Text(label).font(.caption2).foregroundStyle(.secondary)
                Text(value.formatted()).font(.title3.bold().monospacedDigit())
            }
            .lineLimit(1).minimumScaleFactor(0.7)
            .frame(maxWidth: .infinity, minHeight: 46)
            .background(.white.opacity(0.12), in: RoundedRectangle(cornerRadius: 13))
        }
        .buttonStyle(.plain)
    }
}

private struct NumberPicker: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @GestureState private var pressing = false
    @State private var repeated = false
    let title: String
    @Binding var value: Double
    let step: Double
    let minimum: Double

    var body: some View {
        VStack {
            Text(title).font(.footnote).foregroundStyle(.secondary)
            HStack(spacing: 2) {
                Button { value = max(minimum, value - step) } label: { Image(systemName: "minus") }
                    .accessibilityLabel(localized("Reducir", "Decrease")).frame(width: 40)
                Text(value.formatted()).font(.title2.bold().monospacedDigit())
                    .lineLimit(1).minimumScaleFactor(0.55).frame(maxWidth: .infinity)
                Button {
                    if !repeated { increase() }
                    repeated = false
                } label: { Image(systemName: "plus") }
                .accessibilityLabel(localized("Aumentar", "Increase")).frame(width: 40)
                .simultaneousGesture(
                    LongPressGesture(minimumDuration: .infinity, maximumDistance: 30)
                        .updating($pressing) { down, state, _ in state = down }
                )
                .task(id: pressing && scenePhase == .active) {
                    guard pressing, scenePhase == .active else { return }
                    repeated = false
                    try? await Task.sleep(for: .milliseconds(400))
                    var interval = 250
                    while !Task.isCancelled && value < 9999 {
                        repeated = true
                        increase()
                        try? await Task.sleep(for: .milliseconds(interval))
                        interval = max(100, interval - 25)
                    }
                }
            }
            Button(localized("Listo", "Done")) { dismiss() }.buttonStyle(.borderedProminent)
        }
        .focusable()
        .digitalCrownRotation($value, from: minimum, through: 9999, by: step,
                              sensitivity: .low, isContinuous: false, isHapticFeedbackEnabled: true)
    }

    private func increase() {
        value = min(9999, value + step)
    }
}

private struct ExercisePicker: View {
    @Environment(\.dismiss) private var dismiss
    @EnvironmentObject private var training: WatchTraining
    let workout: Workout
    private let groups = Dictionary(grouping: Exercise.all, by: { $0.group.text })

    var body: some View {
        NavigationStack {
            List {
                if !workout.exercises.isEmpty {
                    Section(localized("En esta sesión", "This workout")) {
                        ForEach(workout.exercises.compactMap { Exercise.byID[$0] }) { row($0) }
                    }
                }
                ForEach(groups.keys.sorted(), id: \.self) { name in
                    NavigationLink(name) {
                        List(groups[name] ?? []) { row($0) }.navigationTitle(name)
                    }
                }
            }
            .navigationTitle(localized("Ejercicios", "Exercises"))
        }
    }

    private func row(_ exercise: Exercise) -> some View {
        Button {
            training.choose(exercise.id)
            dismiss()
        } label: {
            Text(exercise.name.text).multilineTextAlignment(.leading)
        }
    }
}

private struct Metrics: View {
    @EnvironmentObject private var training: WatchTraining
    @Environment(\.dynamicTypeSize) private var textSize
    let workout: Workout
    let values: Readings

    var body: some View {
        TimelineView(.periodic(from: .now, by: workout.active ? 1 : 60)) { context in
            let recent = context.date.timeIntervalSince1970 - Double(values.pulseAt ?? 0) / 1000 < 30
            let pulse = workout.active ? (recent ? values.bpm : nil) : values.average
            let seconds = max(0, Int((workout.endDate ?? context.date).timeIntervalSince(workout.startDate)))
            let remaining = workout.remainingRest(at: Int64(context.date.timeIntervalSince1970 * 1000))
            VStack(spacing: remaining > 0 ? 4 : 6) {
                timers(seconds: seconds, remaining: remaining)
                if remaining > 0, let rest = workout.rest {
                    HStack(spacing: 5) {
                        Button { training.adjustRest(.extend, for: rest.setID) } label: {
                            restLabel("+15 s", color: .mint)
                        }
                        .accessibilityLabel(localized("Añadir 15 segundos", "Add 15 seconds"))
                        Button { training.adjustRest(.skip, for: rest.setID) } label: {
                            restLabel(localized("Omitir", "Skip"), color: .forza)
                        }
                        .accessibilityLabel(localized("Omitir descanso", "Skip rest"))
                    }
                    .buttonStyle(.plain)
                }
                HStack(spacing: 4) {
                    metric(pulse?.formatted() ?? "—", workout.active ? localized("ppm", "bpm")
                           : localized("media", "avg bpm"), "heart.fill", .pink)
                    metric(values.kcal?.formatted() ?? "—", "kcal", "flame.fill", .orange)
                }
                .font((remaining > 0 ? Font.title3 : .title2).bold().monospacedDigit())
                HStack(spacing: 5) {
                    Image(systemName: "dumbbell.fill").foregroundStyle(Color.forza)
                    Text(localized("Volumen", "Volume")).font(.caption2).foregroundStyle(.secondary)
                    Text(workout.volume.formatted(.number.precision(.fractionLength(0...2))) + " kg")
                        .font(.headline.monospacedDigit())
                }
            }
            .lineLimit(1).minimumScaleFactor(0.65)
            .fixedSize(horizontal: false, vertical: remaining > 0 && textSize <= .xLarge)
            .padding(.bottom, workout.active ? (remaining > 0 ? 10 : 16) : 0)
        }
    }

    @ViewBuilder
    private func timers(seconds: Int, remaining: Int) -> some View {
        let duration = Label(elapsed(seconds), systemImage: "timer").foregroundStyle(Color.forza)
        let rest = localized("Descanso", "Rest")
        if remaining > 0 && (WKInterfaceDevice.current().screenBounds.height < 230 || textSize > .xLarge) {
            HStack(spacing: 8) {
                duration
                Label(elapsed(remaining), systemImage: "hourglass").foregroundStyle(.mint)
                    .accessibilityLabel(rest + " " + elapsed(remaining))
            }
            .font(.headline.monospacedDigit())
        } else {
            duration.font(.title3.bold().monospacedDigit())
            if remaining > 0 {
                HStack(spacing: 4) {
                    Label(rest, systemImage: "hourglass").font(.caption)
                    Text(elapsed(remaining)).font(.headline.monospacedDigit())
                }
                .foregroundStyle(.mint)
                .accessibilityElement(children: .combine)
            }
        }
    }

    private func restLabel(_ title: String, color: Color) -> some View {
        Text(title).font(.headline).foregroundStyle(color)
            .frame(maxWidth: .infinity, minHeight: 38)
            .background(color.opacity(0.2), in: Capsule())
    }

    private func elapsed(_ seconds: Int) -> String {
        let minutes = String(format: "%02d:%02d", seconds / 60 % 60, seconds % 60)
        return seconds >= 3600 ? "\(seconds / 3600):" + minutes : minutes
    }

    private func metric(_ value: String, _ unit: String, _ symbol: String, _ color: Color) -> some View {
        VStack(spacing: 2) {
            Label(unit, systemImage: symbol).font(.caption2).foregroundStyle(color)
            Text(value)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 5)
        .background(color.opacity(0.12), in: RoundedRectangle(cornerRadius: 12))
        .accessibilityElement(children: .combine)
    }
}
