mod storage;

use std::collections::BTreeMap;
use storage::LinkedFolder;
use tauri::{Manager, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

fn file_error(error: std::io::Error) -> String {
    format!("Comprueba la carpeta y sus permisos. {error}")
}

#[tauri::command]
async fn choose_folder(
    window: WebviewWindow,
    folder: State<'_, LinkedFolder>,
) -> Result<Option<String>, String> {
    let selected = window
        .dialog()
        .file()
        .set_parent(&window)
        .set_title("Elige la carpeta de Forza")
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
async fn export_backup(window: WebviewWindow, data: String) -> Result<(), String> {
    let file = window
        .dialog()
        .file()
        .set_parent(&window)
        .set_title("Exportar copia de Forza")
        .add_filter("Copia JSON", &["json"])
        .set_file_name("forza-copia.json")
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
        .expect("Error al iniciar Forza");
}
