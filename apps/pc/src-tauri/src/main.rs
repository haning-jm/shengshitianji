#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod config;
mod db;
mod samples;

use std::sync::Mutex;
use tauri::Manager;

/// 单实例检测：尝试绑定一个固定的本地端口。
/// 端口被占用 → 已有实例在运行 → 返回 false
fn acquire_single_instance() -> bool {
    match std::net::TcpListener::bind("127.0.0.1:19876") {
        Ok(listener) => {
            // 保持 listener 存活，进程退出时 OS 自动释放端口
            std::mem::forget(listener);
            true
        }
        Err(e) => {
            eprintln!("[STARTUP] 检测到已有实例在运行: {}", e);
            false
        }
    }
}

fn main() {
    // 捕获 panic 并输出到文件，方便调试
    std::panic::set_hook(Box::new(|info| {
        let msg = format!("PANIC: {}", info);
        eprintln!("{}", msg);
        let _ = std::fs::write("ziwei-crash.log", &msg);
    }));

    // 单实例检测
    if !acquire_single_instance() {
        eprintln!("[STARTUP] 程序已在运行，阻止多开");
        // Windows: 弹窗提示后退出
        #[cfg(target_os = "windows")]
        {
            let _ = std::process::Command::new("msg")
                .args(["*", "盛世天机 已在运行中，请勿重复打开。"])
                .output();
        }
        std::process::exit(0);
    }

    eprintln!("[STARTUP] Tauri 应用启动开始");

    let result = tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            eprintln!("[STARTUP] setup 开始");
            let handle = app.handle().clone();
            match db::init_db(&handle) {
                Ok(conn) => {
                    eprintln!("[STARTUP] 数据库初始化成功");
                    app.manage(db::DbState::new(Mutex::new(Some(conn))));
                }
                Err(e) => {
                    eprintln!("[STARTUP] 数据库初始化失败: {}", e);
                    app.manage(db::DbState::new(Mutex::new(None)));
                }
            }
            eprintln!("[STARTUP] setup 完成");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_app_version,
            commands::get_data_dir,
            commands::pick_directory,
            commands::save_chart_file,
            commands::save_image_file,
            commands::query_samples,
            commands::import_samples,
            commands::get_sample_index_stats,
            commands::get_sample_detail,
            commands::get_sample_by_birth,
            commands::check_samples_dir,
            commands::list_favorites,
            commands::add_favorite,
            commands::remove_favorite,
            commands::is_favorited,
            commands::get_ai_cache,
            commands::set_ai_cache,
            commands::clear_ai_cache,
            commands::list_history,
            commands::add_history,
            commands::remove_history,
            commands::clear_history,
            commands::list_jiaqu_records,
            commands::add_jiaqu_record,
            commands::remove_jiaqu_record,
            commands::clear_jiaqu_records,
            commands::list_hehun_records,
            commands::add_hehun_record,
            commands::remove_hehun_record,
            commands::http_fetch,
            commands::http_fetch_stream,
            config::get_data_dir_info,
            config::set_data_dir,
            config::get_sample_source_dir,
            config::set_sample_source_dir,
        ])
        .build(tauri::generate_context!());

    match result {
        Ok(app) => {
            eprintln!("[STARTUP] 应用构建成功，开始运行");
            app.run(|_app_handle, event| {
                if let tauri::RunEvent::Exit = event {
                    eprintln!("[STARTUP] 应用退出");
                }
            });
        }
        Err(e) => {
            eprintln!("[STARTUP] 应用构建失败: {}", e);
            let _ = std::fs::write("ziwei-crash.log", format!("BUILD ERROR: {}", e));
        }
    }
}
