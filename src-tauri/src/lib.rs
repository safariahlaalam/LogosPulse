use tauri::RunEvent;

/// Pure Cloud-Native Tauri Webview Client.
/// Zero local binaries, zero local sidecars, zero local models.
/// All analysis runs strictly over Cloud APIs.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_shell::init())
        .setup(|_app| {
            println!("[LogosPulse] Cloud-Only Desktop Workstation initialized.");
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building LogosPulse Tauri application");

    app.run(|_app_handle, event| {
        if let RunEvent::Exit = event {
            println!("[LogosPulse] Application exiting cleanly.");
        }
    });
}
