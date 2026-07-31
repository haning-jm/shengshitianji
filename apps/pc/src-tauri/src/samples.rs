use flate2::read::GzDecoder;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::fs::File;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager};
use walkdir::WalkDir;

use crate::db::{clear_sample_index, insert_sample_batch, SampleIndexRow};

#[derive(Clone, serde::Serialize)]
pub struct DirCheckResult {
    pub exists: bool,
    pub file_count: usize,
    pub first_line_preview: Option<String>,
    pub sample_out_exists: bool,
    pub message: String,
}

pub fn check_samples_dir(source_dir: String) -> Result<DirCheckResult, String> {
    let source = PathBuf::from(source_dir);
    if !source.exists() {
        return Ok(DirCheckResult {
            exists: false,
            file_count: 0,
            first_line_preview: None,
            sample_out_exists: false,
            message: "源目录不存在".to_string(),
        });
    }

    let samples_out = source.join("samples-out");
    let sample_out_exists = samples_out.exists();
    let root = if sample_out_exists { samples_out.as_path() } else { source.as_path() };
    let files = scan_source_files(root);
    let file_count = files.len();

    let first_line_preview = files.first().and_then(|path| {
        let file = File::open(path).ok()?;
        let decoder = GzDecoder::new(file);
        let mut reader = BufReader::new(decoder);
        let mut line = String::new();
        reader.read_line(&mut line).ok()?;
        Some(line.trim().to_string())
    });

    let message = if file_count == 0 {
        "未找到 .jsonl.gz 样本文件，请确认目录正确".to_string()
    } else {
        format!("找到 {} 个样本分片文件", file_count)
    };

    Ok(DirCheckResult {
        exists: true,
        file_count,
        first_line_preview,
        sample_out_exists,
        message,
    })
}

#[derive(Clone, serde::Serialize)]
pub struct ImportProgress {
    pub stage: String,
    pub current: u64,
    pub total: u64,
    pub message: String,
}

#[derive(Clone, serde::Serialize)]
pub struct ImportStats {
    pub files_scanned: usize,
    pub files_copied: usize,
    pub samples_indexed: usize,
    pub samples_skipped: usize,
    pub errors: Vec<String>,
}

#[derive(Debug, Deserialize)]
#[allow(dead_code)]
struct BirthInfo {
    year: i32,
    month: i32,
    day: i32,
    hour: i32,
    gender: String,
}

#[derive(Debug, Deserialize)]
struct LunarInfo {
    #[serde(rename = "yearStem")]
    year_stem: i32,
    #[serde(rename = "yearBranch")]
    year_branch: i32,
}

#[derive(Debug, Deserialize)]
struct SampleChart {
    #[serde(rename = "lunarInfo")]
    lunar_info: LunarInfo,
}

#[derive(Debug, Deserialize)]
struct SampleLine {
    #[serde(rename = "birthInfo")]
    birth_info: BirthInfo,
    chart: SampleChart,
}

const STEMS: [&str; 10] = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const BRANCHES: [&str; 12] = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

fn send_progress(channel: &Channel<ImportProgress>, stage: &str, current: u64, total: u64, message: &str) {
    let _ = channel.send(ImportProgress {
        stage: stage.to_string(),
        current,
        total,
        message: message.to_string(),
    });
}

fn scan_source_files(source_dir: &Path) -> Vec<PathBuf> {
    let samples_out = source_dir.join("samples-out");
    let root = if samples_out.exists() { samples_out.as_path() } else { source_dir };

    WalkDir::new(root)
        .into_iter()
        .filter_map(|e| e.ok())
        .filter(|e| e.file_type().is_file())
        .filter(|e| {
            e.path()
                .extension()
                .and_then(|ext| ext.to_str())
                .map(|ext| ext.eq_ignore_ascii_case("gz"))
                .unwrap_or(false)
                && e.path()
                    .file_stem()
                    .and_then(|s| s.to_str())
                    .map(|s| s.ends_with(".jsonl"))
                    .unwrap_or(false)
        })
        .map(|e| e.path().to_path_buf())
        .collect()
}

pub async fn import_samples_from_dir(
    source_dir: String,
    app_handle: AppHandle,
    on_progress: Channel<ImportProgress>,
) -> Result<ImportStats, String> {
    let source = PathBuf::from(source_dir);
    if !source.exists() {
        return Err(format!("源目录不存在: {}", source.display()));
    }

    send_progress(&on_progress, "scanning", 0, 0, "正在扫描样本文件...");
    let source_files = scan_source_files(&source);
    let total_files = source_files.len() as u64;
    if total_files == 0 {
        return Err("未找到任何 .jsonl.gz 样本文件".to_string());
    }

    send_progress(
        &on_progress,
        "indexing",
        0,
        total_files,
        &format!("发现 {} 个分片文件，直接建立索引", total_files),
    );

    let db_state = app_handle.state::<crate::db::DbState>();
    let db = db_state.inner().clone();

    let progress = on_progress.clone();
    let source_clone = source.clone();

    let (indexed, skipped, index_errors) = tokio::task::spawn_blocking(move || {
        crate::db::with_conn_mut(&db, |conn| clear_sample_index(conn))?;

        let mut indexed_total: usize = 0;
        let mut skipped_total: usize = 0;
        let mut errors: Vec<String> = Vec::new();
        let mut batch: Vec<SampleIndexRow> = Vec::with_capacity(5000);

        for (file_idx, path) in source_files.iter().enumerate() {
            send_progress(
                &progress,
                "indexing",
                file_idx as u64,
                total_files,
                &format!(
                    "正在索引 {} ({}/{})",
                    path.file_name().and_then(|n| n.to_str()).unwrap_or("unknown"),
                    file_idx + 1,
                    total_files
                ),
            );

            let file = match File::open(path) {
                Ok(f) => f,
                Err(e) => {
                    errors.push(format!("打开失败 {}: {}", path.display(), e));
                    continue;
                }
            };

            let decoder = GzDecoder::new(file);
            let mut reader = BufReader::new(decoder);
            let mut line = String::new();
            let mut offset: i64 = 0;

            loop {
                line.clear();
                let n = match reader.read_line(&mut line) {
                    Ok(0) => break,
                    Ok(n) => n,
                    Err(e) => {
                        errors.push(format!("读取失败 {}: {}", path.display(), e));
                        break;
                    }
                };

                if line.trim().is_empty() {
                    offset += n as i64;
                    continue;
                }

                let hash = format!("{:x}", Sha256::digest(line.as_bytes()));
                let sample: SampleLine = match serde_json::from_str(&line) {
                    Ok(s) => s,
                    Err(e) => {
                        errors.push(format!(
                            "JSON 解析失败 {}@{}: {}",
                            path.display(),
                            offset,
                            e
                        ));
                        offset += n as i64;
                        continue;
                    }
                };

                let rel_path = path
                    .strip_prefix(&source_clone)
                    .map(|p| p.to_string_lossy().to_string())
                    .unwrap_or_else(|_| path.to_string_lossy().to_string());

                batch.push(SampleIndexRow {
                    year_stem: STEMS
                        .get(sample.chart.lunar_info.year_stem as usize)
                        .unwrap_or(&"")
                        .to_string(),
                    year_branch: BRANCHES
                        .get(sample.chart.lunar_info.year_branch as usize)
                        .unwrap_or(&"")
                        .to_string(),
                    month: sample.birth_info.month,
                    day: sample.birth_info.day,
                    hour: sample.birth_info.hour,
                    gender: sample.birth_info.gender.clone(),
                    file_path: rel_path,
                    offset,
                    sample_hash: hash,
                    note: None,
                });

                if batch.len() >= 5000 {
                    let before = indexed_total;
                    match crate::db::with_conn_mut(&db, |conn| insert_sample_batch(conn, &batch)) {
                        Ok(n) => indexed_total += n,
                        Err(e) => errors.push(format!("批量写入失败: {}", e)),
                    }
                    skipped_total += batch.len() - (indexed_total - before);
                    batch.clear();
                }

                offset += n as i64;
            }
        }

        if !batch.is_empty() {
            let before = indexed_total;
            match crate::db::with_conn_mut(&db, |conn| insert_sample_batch(conn, &batch)) {
                Ok(n) => indexed_total += n,
                Err(e) => errors.push(format!("批量写入失败: {}", e)),
            }
            skipped_total += batch.len() - (indexed_total - before);
        }

        Ok::<_, String>((indexed_total, skipped_total, errors))
    })
    .await
    .map_err(|e| e.to_string())??;

    send_progress(
        &on_progress,
        "done",
        100,
        100,
        &format!("索引完成：共 {} 条样本", indexed),
    );

    Ok(ImportStats {
        files_scanned: total_files as usize,
        files_copied: 0,
        samples_indexed: indexed,
        samples_skipped: skipped,
        errors: index_errors,
    })
}

/// 读取 .jsonl.gz 文件中指定 offset 的样本，提取 topics 字段（13 主题解读）
/// 用于 RAG 检索：返回同盘样本的 13 主题解读文本
pub fn read_sample_topics(
    samples_dir: &std::path::Path,
    file_path: &str,
    offset: i64,
) -> Result<Option<HashMap<String, String>>, String> {
    let full_path = samples_dir.join(file_path);
    if !full_path.exists() {
        return Ok(None);
    }

    let file = std::fs::File::open(&full_path).map_err(|e| format!("打开失败: {}", e))?;
    let decoder = flate2::read::GzDecoder::new(file);
    let mut reader = std::io::BufReader::new(decoder);
    let mut line = String::new();
    let mut current_offset: i64 = 0;

    loop {
        line.clear();
        let n = reader.read_line(&mut line).map_err(|e| e.to_string())?;
        if n == 0 {
            return Ok(None);
        }
        if current_offset == offset {
            let trimmed = line.trim();
            // 解析 JSON，提取 topics 字段
            let parsed: serde_json::Value = serde_json::from_str(trimmed)
                .map_err(|e| format!("JSON 解析失败: {}", e))?;
            let topics_val = parsed.get("topics");
            if let Some(topics_obj) = topics_val.and_then(|v| v.as_object()) {
                let mut topics: HashMap<String, String> = HashMap::new();
                for (key, val) in topics_obj {
                    if let Some(s) = val.as_str() {
                        topics.insert(key.clone(), s.to_string());
                    }
                }
                return Ok(Some(topics));
            }
            return Ok(None);
        }
        current_offset += n as i64;
    }
}
