use tauri::RunEvent;

/// Pure Cloud-Native Tauri Desktop Client.
/// Zero local binaries, zero local sidecars, zero local models.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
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
