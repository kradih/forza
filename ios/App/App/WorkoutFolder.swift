import Capacitor
import UIKit
import UniformTypeIdentifiers

@objc(WorkoutFolder)
final class WorkoutFolder: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    let identifier = "WorkoutFolder"
    let jsName = "WorkoutFolder"
    let pluginMethods: [CAPPluginMethod] = ["choose", "status", "forget", "read", "write", "exportBackup"].map {
        CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise)
    }
    private var pending: CAPPluginCall?
    private var exportDirectory: URL?
    private let bookmark = "forza-folder"
    private let queue = DispatchQueue(label: "app.forza.files", qos: .utility)
    private let pattern = #"^forza-[0-9a-f-]{36}\.json$"#

    @objc func choose(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.pending == nil, let host = self.bridge?.viewController else {
                call.reject("Selector no disponible")
                return
            }
            self.pending = call
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.folder])
            picker.delegate = self
            picker.allowsMultipleSelection = false
            host.present(picker, animated: true)
        }
    }

    @objc func exportBackup(_ call: CAPPluginCall) {
        guard let data = call.getString("data") else {
            call.reject("Copia no válida")
            return
        }
        DispatchQueue.main.async {
            guard self.pending == nil, let host = self.bridge?.viewController else {
                call.reject("Selector no disponible")
                return
            }
            let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            let filename = call.getString("language") == "es" ? "forza-copia.json" : "forza-backup.json"
            let file = directory.appendingPathComponent(filename)
            do {
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
                try data.write(to: file, atomically: true, encoding: .utf8)
                self.exportDirectory = directory
                self.pending = call
                let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
                picker.delegate = self
                host.present(picker, animated: true)
            } catch {
                try? FileManager.default.removeItem(at: directory)
                call.reject(error.localizedDescription)
            }
        }
    }

    private func finishPicker() {
        if let directory = exportDirectory {
            try? FileManager.default.removeItem(at: directory)
            exportDirectory = nil
        }
        pending = nil
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        pending?.reject("Selección cancelada", "CANCELLED")
        finishPicker()
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        defer { finishPicker() }
        if exportDirectory != nil {
            pending?.resolve()
            return
        }
        guard let url = urls.first, url.startAccessingSecurityScopedResource() else {
            pending?.reject("Carpeta sin acceso")
            return
        }
        defer { url.stopAccessingSecurityScopedResource() }
        do {
            try remember(url)
            pending?.resolve(["name": url.lastPathComponent])
        } catch { pending?.reject(error.localizedDescription) }
    }

    private func remember(_ url: URL) throws {
        let data = try url.bookmarkData(options: .minimalBookmark, includingResourceValuesForKeys: nil, relativeTo: nil)
        UserDefaults.standard.set(data, forKey: bookmark)
        UserDefaults.standard.set(url.lastPathComponent, forKey: bookmark + "-name")
    }

    @objc func status(_ call: CAPPluginCall) {
        call.resolve(["name": UserDefaults.standard.string(forKey: bookmark + "-name") ?? ""])
    }

    @objc func forget(_ call: CAPPluginCall) {
        UserDefaults.standard.removeObject(forKey: bookmark)
        UserDefaults.standard.removeObject(forKey: bookmark + "-name")
        call.resolve()
    }

    private func access(_ call: CAPPluginCall, work: @escaping (URL) throws -> [String: Any]) {
        queue.async {
            do {
                guard let data = UserDefaults.standard.data(forKey: self.bookmark) else {
                    throw CocoaError(.fileReadNoPermission)
                }
                var stale = false
                let url = try URL(resolvingBookmarkData: data, bookmarkDataIsStale: &stale)
                guard url.startAccessingSecurityScopedResource() else { throw CocoaError(.fileReadNoPermission) }
                defer { url.stopAccessingSecurityScopedResource() }
                if stale { try self.remember(url) }
                call.resolve(try work(url))
            } catch { call.reject(error.localizedDescription) }
        }
    }

    private func coordinated<T>(_ url: URL, _ block: @escaping (URL) throws -> T) throws -> T {
        var problem: NSError?
        var result: Result<T, Error>?
        NSFileCoordinator().coordinate(readingItemAt: url, error: &problem) { source in
            result = Result { try block(source) }
        }
        if let problem { throw problem }
        guard let value = result else { throw CocoaError(.fileReadUnknown) }
        return try value.get()
    }

    @objc func read(_ call: CAPPluginCall) {
        access(call) { folder in
            let urls = try self.coordinated(folder) { root in
                try FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: [.isRegularFileKey])
            }
            var files = [String:String]()
            for url in urls {
                let name = url.lastPathComponent
                guard name.range(of: self.pattern, options: .regularExpression) != nil,
                      try url.resourceValues(forKeys: [.isRegularFileKey]).isRegularFile == true else { continue }
                files[name] = try self.coordinated(url) { try String(contentsOf: $0, encoding: .utf8) }
            }
            return ["files": files]
        }
    }

    @objc func write(_ call: CAPPluginCall) {
        guard let name = call.getString("name"), let data = call.getString("data"),
              name.range(of: pattern, options: .regularExpression) != nil else {
            call.reject("Archivo no válido")
            return
        }
        access(call) { folder in
            var problem: NSError?
            var failed: Error?
            let target = folder.appendingPathComponent(name)
            NSFileCoordinator().coordinate(writingItemAt: target, options: .forReplacing, error: &problem) { url in
                do { try data.write(to: url, atomically: true, encoding: .utf8) }
                catch { failed = error }
            }
            if let problem { throw problem }
            if let failed { throw failed }
            return [:]
        }
    }
}
