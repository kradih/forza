mod storage;

use std::collections::BTreeMap;
use storage::LinkedFolder;
use tauri::{Manager, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

fn file_error(error: std::io::Error) -> String {
    error.to_string()
}

#[tauri::command]
async fn choose_folder(
    language: String,
    window: WebviewWindow,
    folder: State<'_, LinkedFolder>,
) -> Result<Option<String>, String> {
    let selected = window
        .dialog()
        .file()
        .set_parent(&window)
        .set_title(if language == "es" {
            "Elige la carpeta de Forza"
        } else {
            "Choose your Forza folder"
        })
        .blocking_pick_folder();
    let Some(path) = selected else {
        return Ok(None);
    };
    let path = path.into_path().map_err(|e| e.to_string())?;
    folder.select(&path).map(Some).map_err(file_error)
}

#[tauri::command]
async fn folder_status(folder: State<'_, LinkedFolder>) -> Result<Option<String>, String> {
    folder.status().map_err(file_error)
}

#[tauri::command]
async fn forget_folder(folder: State<'_, LinkedFolder>) -> Result<(), String> {
    folder.forget().map_err(file_error)
}

#[tauri::command]
async fn read_snapshots(
    folder: State<'_, LinkedFolder>,
) -> Result<BTreeMap<String, String>, String> {
    folder.read().map_err(file_error)
}

#[tauri::command]
async fn write_snapshot(
    folder: State<'_, LinkedFolder>,
    name: String,
    data: String,
) -> Result<(), String> {
    folder.write(&name, &data).map_err(file_error)
}

#[tauri::command]
async fn export_backup(
    window: WebviewWindow,
    data: String,
    language: String,
) -> Result<(), String> {
    let (title, filter, filename) = if language == "es" {
        ("Exportar copia de Forza", "Copia JSON", "forza-copia.json")
    } else {
        ("Export Forza backup", "JSON backup", "forza-backup.json")
    };
    let file = window
        .dialog()
        .file()
        .set_parent(&window)
        .set_title(title)
        .add_filter(filter, &["json"])
        .set_file_name(filename)
        .blocking_save_file();
    if let Some(file) = file {
        let path = file.into_path().map_err(|e| e.to_string())?;
        storage::replace(&path, data.as_bytes()).map_err(file_error)?;
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            app.manage(LinkedFolder::new(&app.path().app_config_dir()?));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            choose_folder,
            folder_status,
            forget_folder,
            read_snapshots,
            write_snapshot,
            export_backup
        ])
        .run(tauri::generate_context!())
        .expect("Failed to start Forza");
}
