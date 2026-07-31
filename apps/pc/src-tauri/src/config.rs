use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const CONFIG_FILE: &str = "app-config.json";

#[derive(Debug, Default, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    /// 用户自定义的数据目录。若不存在或无效，则回退到 exe 所在目录下的 data/ 子目录。
    #[serde(rename = "dataDir")]
    pub data_dir: Option<String>,
    /// 用户指定的样本源目录，程序直接读取该目录下的 .jsonl.gz 样本，不复制到数据目录。
    #[serde(rename = "sampleSourceDir")]
    pub sample_source_dir: Option<String>,
}

/// 默认数据目录：exe 所在目录下的 data/ 子目录
fn default_data_dir() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|p| p.to_path_buf()))
        .unwrap_or_else(|| PathBuf::from("."))
        .join("data")
}

fn config_path() -> PathBuf {
    default_data_dir().join(CONFIG_FILE)
}

pub fn load_config(_app: &AppHandle) -> Result<AppConfig, String> {
    let path = config_path();
    if !path.exists() {
        return Ok(AppConfig::default());
    }
    let content = fs::read_to_string(&path).map_err(|e| format!("读取配置失败: {}", e))?;
    serde_json::from_str(&content).map_err(|e| format!("解析配置失败: {}", e))
}

pub fn save_config(_app: &AppHandle, config: &AppConfig) -> Result<(), String> {
    let path = config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("创建配置目录失败: {}", e))?;
    }
    let content = serde_json::to_string_pretty(config).map_err(|e| e.to_string())?;
    fs::write(&path, content).map_err(|e| format!("写入配置失败: {}", e))
}

pub fn effective_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let config = load_config(app)?;
    if let Some(dir) = config.data_dir {
        let p = PathBuf::from(dir);
        if p.exists() {
            return Ok(p);
        }
        if fs::create_dir_all(&p).is_ok() {
            return Ok(p);
        }
    }
    let dir = default_data_dir();
    fs::create_dir_all(&dir).map_err(|e| format!("创建数据目录失败: {}", e))?;
    Ok(dir)
}

/// 获取用户配置的样本源目录。未设置或目录不存在时返回错误。
pub fn sample_source_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let config = load_config(app)?;
    match config.sample_source_dir {
        Some(dir) => {
            let p = PathBuf::from(dir);
            if p.exists() {
                Ok(p)
            } else {
                Err("样本源目录不存在，请重新设置".to_string())
            }
        }
        None => Err("样本源目录未设置".to_string()),
    }
}

#[tauri::command]
pub fn get_sample_source_dir(app: AppHandle) -> Result<Option<String>, String> {
    Ok(load_config(&app)?.sample_source_dir)
}

#[tauri::command]
pub fn set_sample_source_dir(app: AppHandle, source_dir: String) -> Result<(), String> {
    let p = PathBuf::from(&source_dir);
    if !p.exists() {
        return Err("目录不存在".to_string());
    }
    let mut config = load_config(&app)?;
    config.sample_source_dir = Some(source_dir);
    save_config(&app, &config)
}

#[derive(Debug, Serialize)]
pub struct DataDirInfo {
    pub effective_dir: String,
    pub default_dir: String,
    pub custom_dir: Option<String>,
}

#[tauri::command]
pub fn get_data_dir_info(app: AppHandle) -> Result<DataDirInfo, String> {
    let effective = effective_data_dir(&app)?;
    let default = app
        .path()
        .app_local_data_dir()
        .map_err(|e| e.to_string())?;
    let custom_dir = load_config(&app)?.data_dir;
    Ok(DataDirInfo {
        effective_dir: effective.to_string_lossy().to_string(),
        default_dir: default.to_string_lossy().to_string(),
        custom_dir,
    })
}

#[tauri::command]
pub async fn set_data_dir(
    app: AppHandle,
    new_dir: String,
    migrate: bool,
) -> Result<DataDirInfo, String> {
    let new_path = PathBuf::from(&new_dir);
    if !new_path.exists() {
        fs::create_dir_all(&new_path)
            .map_err(|e| format!("无法创建目标目录 {}: {}", new_path.display(), e))?;
    }

    // 校验可写
    let test_file = new_path.join(".write_test");
    if fs::write(&test_file, b"1").is_err() {
        return Err(format!("目标目录不可写: {}", new_path.display()));
    }
    let _ = fs::remove_file(&test_file);

    let old_dir = effective_data_dir(&app)?;

    if migrate && old_dir != new_path {
        // 安全迁移：先关闭数据库连接，再复制文件，最后重新打开
        let old_db = old_dir.join("ziwei.db");
        let new_db = new_path.join("ziwei.db");

        {
            let state = app.state::<crate::db::DbState>();
            let mut guard = state.lock().map_err(|e| e.to_string())?;
            *guard = None; // 关闭旧连接
        }

        if old_db.exists() {
            fs::copy(&old_db, &new_db).map_err(|e| {
                format!("复制数据库失败 {} -> {}: {}", old_db.display(), new_db.display(), e)
            })?;
        }

        // 迁移样本文件
        let old_samples = old_dir.join("samples");
        let new_samples = new_path.join("samples");
        if old_samples.exists() {
            copy_dir_recursively(&old_samples, &new_samples)?;
        }

        // 更新配置
        let mut config = load_config(&app)?;
        config.data_dir = Some(new_dir.clone());
        save_config(&app, &config)?;

        // 重新打开新连接
        {
            let state = app.state::<crate::db::DbState>();
            let mut guard = state.lock().map_err(|e| e.to_string())?;
            *guard = Some(crate::db::open_connection(&new_path)?);
        }
    } else {
        // 不迁移数据，只更新配置；下次启动生效
        let mut config = load_config(&app)?;
        config.data_dir = Some(new_dir);
        save_config(&app, &config)?;
    }

    get_data_dir_info(app)
}

fn copy_dir_recursively(src: &PathBuf, dst: &PathBuf) -> Result<(), String> {
    fs::create_dir_all(dst).map_err(|e| format!("创建目录失败 {}: {}", dst.display(), e))?;
    for entry in fs::read_dir(src).map_err(|e| format!("读取目录失败: {}", e))? {
        let entry = entry.map_err(|e| e.to_string())?;
        let src_path = entry.path();
        let dst_path = dst.join(entry.file_name());
        if src_path.is_dir() {
            copy_dir_recursively(&src_path, &dst_path)?;
        } else {
            fs::copy(&src_path, &dst_path).map_err(|e| {
                format!("复制文件失败 {} -> {}: {}", src_path.display(), dst_path.display(), e)
            })?;
        }
    }
    Ok(())
}
