use serde::{Deserialize, Serialize};
use tauri::AppHandle;

use std::fs::File;
use std::io::{BufRead, BufReader};
use flate2::read::GzDecoder;
use tauri_plugin_dialog::DialogExt;
use base64::Engine;

/// 获取应用版本号
#[tauri::command]
pub fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
pub fn get_data_dir(app: AppHandle) -> Result<String, String> {
    crate::config::effective_data_dir(&app)
        .map(|p| p.to_string_lossy().to_string())
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn pick_directory(app: AppHandle, title: Option<String>) -> Result<Option<String>, String> {
    let mut builder = app.dialog().file();
    if let Some(t) = title {
        builder = builder.set_title(t);
    }
    Ok(builder.blocking_pick_folder().map(|p| p.to_string()))
}

/// 弹出系统保存对话框，将文本内容写入用户选择的路径（用于导出 JSON）。
/// 返回保存路径；用户取消返回 None。
#[tauri::command]
pub async fn save_chart_file(
    app: AppHandle,
    content: String,
    default_name: String,
) -> Result<Option<String>, String> {
    let path = app
        .dialog()
        .file()
        .add_filter("JSON", &["json"])
        .set_file_name(&default_name)
        .blocking_save_file();
    match path {
        Some(file_path) => {
            let p = file_path.as_path().ok_or("无效的文件路径")?;
            std::fs::write(p, &content).map_err(|e| e.to_string())?;
            Ok(Some(p.to_string_lossy().to_string()))
        }
        None => Ok(None), // 用户取消保存
    }
}

/// 弹出系统保存对话框，将 base64 编码的图片写入用户选择的路径（用于导出分享图）。
/// base64_data 不含 data: 前缀。
#[tauri::command]
pub async fn save_image_file(
    app: AppHandle,
    base64_data: String,
    default_name: String,
) -> Result<Option<String>, String> {
    let path = app
        .dialog()
        .file()
        .add_filter("PNG", &["png"])
        .set_file_name(&default_name)
        .blocking_save_file();
    match path {
        Some(file_path) => {
            let p = file_path.as_path().ok_or("无效的文件路径")?;
            let bytes = base64::engine::general_purpose::STANDARD
                .decode(base64_data.trim())
                .map_err(|e| e.to_string())?;
            std::fs::write(p, &bytes).map_err(|e| e.to_string())?;
            Ok(Some(p.to_string_lossy().to_string()))
        }
        None => Ok(None),
    }
}

#[derive(Debug, Deserialize)]
pub struct SampleQuery {
    pub year_stem: Option<String>,
    pub year_branch: Option<String>,
    pub month: Option<i32>,
    pub day: Option<i32>,
    pub hour: Option<i32>,
    pub gender: Option<String>,
    pub limit: Option<i32>,
}

#[derive(Debug, Serialize)]
pub struct SampleRecord {
    pub id: i64,
    pub year_stem: String,
    pub year_branch: String,
    pub month: i32,
    pub day: i32,
    pub hour: i32,
    pub gender: String,
    pub note: Option<String>,
}

#[tauri::command]
pub async fn query_samples(
    state: tauri::State<'_, crate::db::DbState>,
    query: SampleQuery,
) -> Result<Vec<SampleRecord>, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| crate::db::query_samples(conn, query))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn check_samples_dir(source_dir: String) -> Result<crate::samples::DirCheckResult, String> {
    crate::samples::check_samples_dir(source_dir)
}

#[derive(Debug, Serialize)]
pub struct SampleIndexStats {
    pub count: i64,
    pub source_dir: Option<String>,
}

#[tauri::command]
pub async fn import_samples(
    source_dir: String,
    app_handle: AppHandle,
    on_progress: tauri::ipc::Channel<crate::samples::ImportProgress>,
) -> Result<crate::samples::ImportStats, String> {
    let result = crate::samples::import_samples_from_dir(source_dir.clone(), app_handle.clone(), on_progress).await?;
    crate::config::set_sample_source_dir(app_handle, source_dir)?;
    Ok(result)
}

#[tauri::command]
pub async fn get_sample_index_stats(
    app: AppHandle,
    state: tauri::State<'_, crate::db::DbState>,
) -> Result<SampleIndexStats, String> {
    let state = state.inner().clone();
    let count = tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, crate::db::get_sample_count)
    })
    .await
    .map_err(|e| e.to_string())??;

    let source_dir = crate::config::load_config(&app)?.sample_source_dir;

    Ok(SampleIndexStats {
        count,
        source_dir,
    })
}

#[tauri::command]
pub async fn get_sample_detail(
    app_handle: AppHandle,
    file_path: String,
    offset: i64,
) -> Result<String, String> {
    let source_dir = crate::config::sample_source_dir(&app_handle)?;
    let full_path = source_dir.join(&file_path);

    tokio::task::spawn_blocking(move || {
        let file = File::open(&full_path).map_err(|e| format!("打开失败: {}", e))?;
        let decoder = GzDecoder::new(file);
        let mut reader = BufReader::new(decoder);
        let mut line = String::new();
        let mut current_offset: i64 = 0;

        loop {
            line.clear();
            let n = reader.read_line(&mut line).map_err(|e| e.to_string())?;
            if n == 0 {
                return Err("未找到指定 offset 的样本".to_string());
            }
            if current_offset == offset {
                return Ok(line.trim().to_string());
            }
            current_offset += n as i64;
        }
    })
    .await
    .map_err(|e| e.to_string())?
}

// ─── 样本 RAG 检索 ─────────────────────────────────────────────

const JIAZI_STEMS: [&str; 10] = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const JIAZI_BRANCHES: [&str; 12] = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

/// 甲子年换算：把任意年份换算到 1924-1983 同甲子年
/// 1924 年是甲子年（甲子循环起点）
/// 返回 (year_stem, year_branch)
fn to_jiazi_stem_branch(year: i32) -> (&'static str, &'static str) {
    let offset = ((year - 1924) % 60 + 60) % 60;
    let stem = JIAZI_STEMS[(offset % 10) as usize];
    let branch = JIAZI_BRANCHES[(offset % 12) as usize];
    (stem, branch)
}

#[tauri::command]
pub async fn get_sample_by_birth(
    state: tauri::State<'_, crate::db::DbState>,
    app_handle: AppHandle,
    year: i32,
    month: i32,
    day: i32,
    hour: i32,
    gender: String,
) -> Result<Option<std::collections::HashMap<String, String>>, String> {
    // 1. 甲子年换算
    let (year_stem, year_branch) = to_jiazi_stem_branch(year);

    // 2. 查 sample_index
    let state_clone = state.inner().clone();
    let location = tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state_clone, |conn| {
            crate::db::query_sample_by_birth(
                conn, year_stem, year_branch, month, day, hour, &gender,
            )
        })
    })
    .await
    .map_err(|e| e.to_string())??;

    // 3. 读 .jsonl.gz 取 topics
    match location {
        Some((file_path, offset)) => {
            let source_dir = crate::config::sample_source_dir(&app_handle)?;
            crate::samples::read_sample_topics(&source_dir, &file_path, offset)
        }
        None => Ok(None),
    }
}

// ─── 收藏（favorites）命令 ───────────────────────────────────

#[tauri::command]
pub async fn list_favorites(
    state: tauri::State<'_, crate::db::DbState>,
) -> Result<Vec<crate::db::FavoriteRecord>, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, crate::db::list_favorites)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn add_favorite(
    state: tauri::State<'_, crate::db::DbState>,
    name: Option<String>,
    birth_info: String,
    chart: String,
    note: Option<String>,
) -> Result<i64, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| {
            crate::db::add_favorite(conn, name, birth_info, chart, note)
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn remove_favorite(
    state: tauri::State<'_, crate::db::DbState>,
    id: i64,
) -> Result<usize, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| crate::db::remove_favorite(conn, id))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn is_favorited(
    state: tauri::State<'_, crate::db::DbState>,
    birth_info: String,
) -> Result<bool, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| crate::db::is_favorited(conn, &birth_info))
    })
    .await
    .map_err(|e| e.to_string())?
}

// ─── AI 缓存（ai_cache）命令 ─────────────────────────────────

#[tauri::command]
pub async fn get_ai_cache(
    state: tauri::State<'_, crate::db::DbState>,
    cache_key: String,
) -> Result<Option<String>, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| crate::db::get_ai_cache(conn, &cache_key))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn set_ai_cache(
    state: tauri::State<'_, crate::db::DbState>,
    cache_key: String,
    prompt: String,
    response: String,
    model: Option<String>,
) -> Result<(), String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| {
            crate::db::set_ai_cache(conn, cache_key, prompt, response, model)
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn clear_ai_cache(
    state: tauri::State<'_, crate::db::DbState>,
) -> Result<usize, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, crate::db::clear_ai_cache)
    })
    .await
    .map_err(|e| e.to_string())?
}

// ─── 历史记录（history）命令 ─────────────────────────────────

#[tauri::command]
pub async fn list_history(
    state: tauri::State<'_, crate::db::DbState>,
    limit: Option<i64>,
) -> Result<Vec<crate::db::HistoryRecord>, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| {
            crate::db::list_history_records(conn, limit.unwrap_or(50))
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn add_history(
    state: tauri::State<'_, crate::db::DbState>,
    name: Option<String>,
    year: String,
    month: String,
    day: String,
    hour: String,
    gender: String,
    chart: Option<String>,
) -> Result<i64, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| {
            crate::db::add_history_record(conn, name, year, month, day, hour, gender, chart)
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn remove_history(
    state: tauri::State<'_, crate::db::DbState>,
    profile_id: i64,
) -> Result<usize, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| {
            crate::db::remove_history_record(conn, profile_id)
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn clear_history(
    state: tauri::State<'_, crate::db::DbState>,
) -> Result<usize, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, crate::db::clear_history_records)
    })
    .await
    .map_err(|e| e.to_string())?
}

// ─── 嫁娶择日存档（jiaqu_records）命令 ────────────────────────

#[tauri::command]
pub async fn list_jiaqu_records(
    state: tauri::State<'_, crate::db::DbState>,
) -> Result<Vec<crate::db::JiaquRecord>, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, crate::db::list_jiaqu_records)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn add_jiaqu_record(
    state: tauri::State<'_, crate::db::DbState>,
    name: Option<String>,
    input: String,
    result: String,
    note: Option<String>,
) -> Result<i64, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| {
            crate::db::add_jiaqu_record(conn, name, input, result, note)
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn remove_jiaqu_record(
    state: tauri::State<'_, crate::db::DbState>,
    id: i64,
) -> Result<usize, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| crate::db::remove_jiaqu_record(conn, id))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn clear_jiaqu_records(
    state: tauri::State<'_, crate::db::DbState>,
) -> Result<usize, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, crate::db::clear_jiaqu_records)
    })
    .await
    .map_err(|e| e.to_string())?
}

// ─── HTTP 代理（绕过 WebView2 网络限制） ──────────────

#[derive(Deserialize)]
pub struct HttpFetchArgs {
    pub url: String,
    pub method: String,
    #[serde(default)]
    pub headers: std::collections::HashMap<String, String>,
    #[serde(default)]
    pub body: Option<String>,
    #[serde(default = "default_timeout")]
    pub timeout_ms: u64,
}

fn default_timeout() -> u64 { 15_000 }

#[derive(Serialize)]
pub struct HttpFetchResult {
    pub status: u16,
    pub headers: std::collections::HashMap<String, String>,
    pub body: String,
}

#[tauri::command]
pub async fn http_fetch(args: HttpFetchArgs) -> Result<HttpFetchResult, String> {
    let client = reqwest::Client::builder()
        .no_proxy()
        .timeout(std::time::Duration::from_millis(args.timeout_ms))
        .danger_accept_invalid_certs(false)
        .build()
        .map_err(|e| format!("创建 HTTP 客户端失败: {}", e))?;

    let method = reqwest::Method::from_bytes(args.method.as_bytes())
        .map_err(|e| format!("无效的 HTTP 方法: {}", e))?;

    let mut req = client.request(method, &args.url);
    for (k, v) in &args.headers {
        req = req.header(k.as_str(), v.as_str());
    }
    if let Some(body) = &args.body {
        req = req.body(body.clone());
    }

    let resp = req.send().await.map_err(|e| {
        if e.is_timeout() {
            format!("请求超时（{}s），请检查网络或代理设置", args.timeout_ms / 1000)
        } else if e.is_connect() {
            "网络连接失败，请检查网络或代理设置".to_string()
        } else {
            format!("网络请求失败: {}", e)
        }
    })?;

    let status = resp.status().as_u16();
    let resp_headers: std::collections::HashMap<String, String> = resp
        .headers()
        .iter()
        .filter_map(|(k, v)| v.to_str().ok().map(|v| (k.to_string(), v.to_string())))
        .collect();

    let body = resp.text().await.map_err(|e| format!("读取响应失败: {}", e))?;

    Ok(HttpFetchResult {
        status,
        headers: resp_headers,
        body,
    })
}

// ─── HTTP SSE 流式代理 ─────────────────────────────────

#[derive(Deserialize)]
pub struct HttpStreamArgs {
    pub url: String,
    pub method: String,
    #[serde(default)]
    pub headers: std::collections::HashMap<String, String>,
    #[serde(default)]
    pub body: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct SseEvent {
    pub event: String,
    pub data: String,
}

#[tauri::command]
pub async fn http_fetch_stream(
    args: HttpStreamArgs,
    on_event: tauri::ipc::Channel<SseEvent>,
) -> Result<(), String> {
    use futures_util::StreamExt;

    let client = reqwest::Client::builder()
        .no_proxy()
        .connect_timeout(std::time::Duration::from_secs(30))
        .timeout(std::time::Duration::from_secs(180))
        .danger_accept_invalid_certs(false)
        .build()
        .map_err(|e| format!("创建 HTTP 客户端失败: {}", e))?;

    let method = reqwest::Method::from_bytes(args.method.as_bytes())
        .map_err(|e| format!("无效的 HTTP 方法: {}", e))?;

    let mut req = client.request(method, &args.url);
    for (k, v) in &args.headers {
        req = req.header(k.as_str(), v.as_str());
    }
    if let Some(body) = &args.body {
        req = req.body(body.clone());
    }

    let resp = req.send().await.map_err(|e| {
        if e.is_timeout() {
            format!("请求超时，请检查网络或代理设置")
        } else if e.is_connect() {
            "网络连接失败，请检查网络或代理设置".to_string()
        } else {
            format!("网络请求失败: {}", e)
        }
    })?;

    if !resp.status().is_success() {
        let status = resp.status().as_u16();
        let text = resp.text().await.unwrap_or_default();
        let detail: String = if let Ok(data) = serde_json::from_str::<serde_json::Value>(&text) {
            data.get("detail").and_then(|d| d.as_str()).unwrap_or(&text).to_string()
        } else {
            text
        };
        // 发送 error 事件让前端处理
        let _ = on_event.send(SseEvent {
            event: "error".to_string(),
            data: serde_json::json!({ "status": status, "detail": detail }).to_string(),
        });
        return Ok(());
    }

    let _ = on_event.send(SseEvent {
        event: "start".to_string(),
        data: String::new(),
    });

    let mut stream = resp.bytes_stream();
    let mut buf: Vec<u8> = Vec::new();

    while let Some(chunk) = stream.next().await {
        let chunk = match chunk {
            Ok(c) => c,
            Err(e) => {
                let _ = on_event.send(SseEvent {
                    event: "error".to_string(),
                    data: serde_json::json!({ "status": 0, "detail": format!("流读取失败: {}", e) }).to_string(),
                });
                return Ok(());
            }
        };
        buf.extend_from_slice(&chunk);

        let valid_len = match std::str::from_utf8(&buf) {
            Ok(_) => buf.len(),
            Err(e) => e.valid_up_to(),
        };
        if valid_len == 0 {
            continue;
        }

        let text = std::str::from_utf8(&buf[..valid_len]).unwrap();
        let Some(last_newline) = text.rfind('\n') else {
            continue;
        };
        let process_text = &text[..=last_newline];

        for line in process_text.lines() {
            let line = line.trim();
            if !line.starts_with("data: ") {
                continue;
            }
            let data = &line[6..];
            if data == "[DONE]" {
                let _ = on_event.send(SseEvent {
                    event: "done".to_string(),
                    data: String::new(),
                });
                return Ok(());
            }

            // 透传 SSE data 给前端，由前端解析
            let _ = on_event.send(SseEvent {
                event: "chunk".to_string(),
                data: data.to_string(),
            });
        }

        let processed_bytes = process_text.len();
        buf.copy_within(processed_bytes.., 0);
        buf.truncate(buf.len() - processed_bytes);
    }

    let _ = on_event.send(SseEvent {
        event: "done".to_string(),
        data: String::new(),
    });

    Ok(())
}

// ─── 合婚存档（hehun_records）命令 ────────────────────────

#[tauri::command]
pub async fn list_hehun_records(
    state: tauri::State<'_, crate::db::DbState>,
) -> Result<Vec<crate::db::HehunRecord>, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, crate::db::list_hehun_records)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn add_hehun_record(
    state: tauri::State<'_, crate::db::DbState>,
    name: Option<String>,
    r#type: String,
    input: String,
    result: String,
    note: Option<String>,
) -> Result<i64, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| {
            crate::db::add_hehun_record(conn, name, r#type, input, result, note)
        })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub async fn remove_hehun_record(
    state: tauri::State<'_, crate::db::DbState>,
    id: i64,
) -> Result<usize, String> {
    let state = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        crate::db::with_conn(&state, |conn| crate::db::remove_hehun_record(conn, id))
    })
    .await
    .map_err(|e| e.to_string())?
}
