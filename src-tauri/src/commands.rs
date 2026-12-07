// The app's Rust commands. Each is `#[tauri::command]`, takes owned/serde
// arguments, and returns a serde type or `Result<T, String>` (the Err string
// becomes the Error that src/backend.ts throws). Register it in
// `generate_handler!` in lib.rs and call it with `call("name")` from the
// frontend. Long work belongs on a thread or an async fn, with progress as
// events (docs/BACKEND.md).
use serde::Serialize;

#[derive(Serialize)]
pub struct AppInfo {
    name: String,
    version: String,
}

#[tauri::command]
pub fn app_info() -> AppInfo {
    AppInfo {
        name: env!("CARGO_PKG_NAME").into(),
        version: env!("CARGO_PKG_VERSION").into(),
    }
}
