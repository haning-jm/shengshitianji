use crate::commands::{SampleQuery, SampleRecord};
use rusqlite::{types::Value, Connection};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tauri::AppHandle;

pub type DbState = Arc<Mutex<Option<Connection>>>;

pub fn open_connection(data_dir: &PathBuf) -> Result<Connection, String> {
    let db_path = data_dir.join("ziwei.db");
    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let conn = Connection::open(&db_path).map_err(|e| e.to_string())?;
    // P2-17 修复：所有连接均需启用外键约束（PRAGMA foreign_keys 是连接级状态）
    conn.execute_batch("PRAGMA foreign_keys = ON;")
        .map_err(|e| e.to_string())?;
    Ok(conn)
}

pub fn init_db(handle: &AppHandle) -> Result<Connection, String> {
    let data_dir = crate::config::effective_data_dir(handle)?;
    let db_path = data_dir.join("ziwei.db");

    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }

    let conn = Connection::open(&db_path).map_err(|e| e.to_string())?;

    // P2-17 修复：启用 SQLite 外键约束（默认关闭，FOREIGN KEY 子句静默失效）
    // 每次连接都必须显式开启——SQLite 的 PRAGMA foreign_keys 是连接级状态。
    conn.execute_batch("PRAGMA foreign_keys = ON;")
        .map_err(|e| e.to_string())?;

    // P3-23 修复：DB schema 版本管理（user_version）
    // 当前最新 schema 版本号。任何 CREATE/ALTER 操作必须递增此版本号，
    // 并在下方 migrate_user_version 中追加对应迁移分支。
    // v4：新增 jiaqu_records 表（嫁娶择日存档，替代已删的 hepan_records）
    const CURRENT_DB_VERSION: i32 = 4;
    let current_version: i32 = conn
        .query_row("PRAGMA user_version", [], |row| row.get(0))
        .unwrap_or(0);
    if current_version < CURRENT_DB_VERSION {
        migrate_user_version(&conn, current_version, CURRENT_DB_VERSION)?;
        conn.execute_batch(&format!("PRAGMA user_version = {};", CURRENT_DB_VERSION))
            .map_err(|e| e.to_string())?;
    }

    // Schema migration: recreate sample_index if it predates sample_hash/note columns.
    let needs_recreate: bool = {
        let mut stmt = conn
            .prepare("PRAGMA table_info(sample_index)")
            .map_err(|e| e.to_string())?;
        let columns: Result<Vec<String>, _> = stmt
            .query_map([], |row| row.get::<_, String>("name"))
            .map_err(|e| e.to_string())?
            .collect();
        columns
            .map(|cols| !cols.contains(&"sample_hash".to_string()))
            .unwrap_or(true)
    };
    if needs_recreate {
        conn.execute("DROP TABLE IF EXISTS sample_index", [])
            .map_err(|e| e.to_string())?;
    }

    conn.execute_batch(
        r#"
            CREATE TABLE IF NOT EXISTS profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                year TEXT NOT NULL,
                month TEXT NOT NULL,
                day TEXT NOT NULL,
                hour TEXT NOT NULL,
                minute TEXT,
                gender TEXT NOT NULL,
                province TEXT,
                city TEXT,
                longitude REAL,
                note TEXT,
                chart TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                profile_id INTEGER,
                viewed_at TEXT NOT NULL,
                FOREIGN KEY (profile_id) REFERENCES profiles(id)
            );

            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sample_index (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                year_stem TEXT NOT NULL,
                year_branch TEXT NOT NULL,
                month INTEGER NOT NULL,
                day INTEGER NOT NULL,
                hour INTEGER NOT NULL,
                gender TEXT NOT NULL,
                file_path TEXT NOT NULL,
                offset INTEGER NOT NULL,
                sample_hash TEXT UNIQUE NOT NULL,
                note TEXT
            );

            CREATE INDEX IF NOT EXISTS idx_sample_lookup
            ON sample_index(year_stem, year_branch, month, day, hour, gender);

            CREATE INDEX IF NOT EXISTS idx_sample_hash
            ON sample_index(sample_hash);

            CREATE TABLE IF NOT EXISTS favorites (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                birth_info TEXT NOT NULL,
                chart TEXT NOT NULL,
                note TEXT,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_favorites_created
            ON favorites(created_at);

            CREATE TABLE IF NOT EXISTS ai_cache (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                cache_key TEXT UNIQUE NOT NULL,
                prompt TEXT NOT NULL,
                response TEXT NOT NULL,
                model TEXT,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_ai_cache_key
            ON ai_cache(cache_key);

            CREATE TABLE IF NOT EXISTS jiaqu_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                input TEXT NOT NULL,
                result TEXT NOT NULL,
                note TEXT,
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_jiaqu_records_created
            ON jiaqu_records(created_at);

            CREATE TABLE IF NOT EXISTS hehun_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT,
                type TEXT NOT NULL DEFAULT 'simple',
                input TEXT NOT NULL,
                result TEXT NOT NULL,
                note TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
            );

            CREATE INDEX IF NOT EXISTS idx_hehun_records_created
            ON hehun_records(created_at);
        "#,
    )
    .map_err(|e| e.to_string())?;

    // profiles 表迁移：为旧表添加 chart 字段（新表已在 CREATE TABLE 中包含）
    {
        let mut stmt = conn
            .prepare("PRAGMA table_info(profiles)")
            .map_err(|e| e.to_string())?;
        let columns: Result<Vec<String>, _> = stmt
            .query_map([], |row| row.get::<_, String>("name"))
            .map_err(|e| e.to_string())?
            .collect();
        let has_chart = columns
            .map(|cols| cols.contains(&"chart".to_string()))
            .unwrap_or(false);
        if !has_chart {
            let _ = conn.execute("ALTER TABLE profiles ADD COLUMN chart TEXT", []);
        }
    }

    // hehun_records 表迁移：为旧表添加 note 字段（新表已在 CREATE TABLE 中包含）
    {
        let mut stmt = conn
            .prepare("PRAGMA table_info(hehun_records)")
            .map_err(|e| e.to_string())?;
        let columns: Result<Vec<String>, _> = stmt
            .query_map([], |row| row.get::<_, String>("name"))
            .map_err(|e| e.to_string())?
            .collect();
        let has_note = columns
            .map(|cols| cols.contains(&"note".to_string()))
            .unwrap_or(false);
        if !has_note {
            let _ = conn.execute("ALTER TABLE hehun_records ADD COLUMN note TEXT", []);
        }
    }

    Ok(conn)
}

/// P3-23 修复：增量 schema 迁移函数。
/// from→to 的版本区间依次执行各版本的迁移语句。
/// 当前 v2：仅打基础（CREATE TABLE IF NOT EXISTS 已在 init_db 主流程保证幂等），
/// 未来 ALTER TABLE 追加新列/新索引时，按版本号递增新分支即可。
fn migrate_user_version(conn: &Connection, from: i32, to: i32) -> Result<(), String> {
    // v2→v3：删除已废弃的合盘（hepan_records）表
    if from < 3 && to >= 3 {
        conn.execute("DROP TABLE IF EXISTS hepan_records", [])
            .map_err(|e| e.to_string())?;
    }
    // v3→v4：新增 jiaqu_records 表（嫁娶择日存档）
    // CREATE TABLE IF NOT EXISTS 已在 init_db 主流程保证幂等，此处无需额外语句。
    // 保留分支占位，便于未来 ALTER TABLE 追加列时扩展。
    if from < 4 && to >= 4 {
        // no-op: jiaqu_records 表由 init_db 的 CREATE TABLE IF NOT EXISTS 创建
    }
    Ok(())
}

pub fn with_conn<F, R>(state: &DbState, f: F) -> Result<R, String>
where
    F: FnOnce(&Connection) -> Result<R, String>,
{
    let guard = state.lock().map_err(|e| e.to_string())?;
    let conn = guard.as_ref().ok_or("数据库未初始化")?;
    f(conn)
}

pub fn with_conn_mut<F, R>(state: &DbState, f: F) -> Result<R, String>
where
    F: FnOnce(&mut Connection) -> Result<R, String>,
{
    let mut guard = state.lock().map_err(|e| e.to_string())?;
    let conn = guard.as_mut().ok_or("数据库未初始化")?;
    f(conn)
}

pub fn query_samples(conn: &Connection, query: SampleQuery) -> Result<Vec<SampleRecord>, String> {
    let mut sql = "SELECT id, year_stem, year_branch, month, day, hour, gender, note FROM sample_index WHERE 1=1".to_string();
    let mut params: Vec<Value> = Vec::new();

    if let Some(v) = query.year_stem {
        sql.push_str(" AND year_stem = ?");
        params.push(Value::Text(v));
    }
    if let Some(v) = query.year_branch {
        sql.push_str(" AND year_branch = ?");
        params.push(Value::Text(v));
    }
    if let Some(v) = query.month {
        sql.push_str(" AND month = ?");
        params.push(Value::Integer(i64::from(v)));
    }
    if let Some(v) = query.day {
        sql.push_str(" AND day = ?");
        params.push(Value::Integer(i64::from(v)));
    }
    if let Some(v) = query.hour {
        sql.push_str(" AND hour = ?");
        params.push(Value::Integer(i64::from(v)));
    }
    if let Some(v) = query.gender {
        sql.push_str(" AND gender = ?");
        params.push(Value::Text(v));
    }

    sql.push_str(" LIMIT ?");
    params.push(Value::Integer(i64::from(query.limit.unwrap_or(100))));

    let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(rusqlite::params_from_iter(params.iter()), |row| {
            Ok(SampleRecord {
                id: row.get(0)?,
                year_stem: row.get(1)?,
                year_branch: row.get(2)?,
                month: row.get(3)?,
                day: row.get(4)?,
                hour: row.get(5)?,
                gender: row.get(6)?,
                note: row.get(7)?,
            })
        })
        .map_err(|e| e.to_string())?;

    let mut records = Vec::new();
    for row in rows {
        records.push(row.map_err(|e| e.to_string())?);
    }

    Ok(records)
}

pub fn clear_sample_index(conn: &Connection) -> Result<usize, String> {
    conn.execute("DELETE FROM sample_index", [])
        .map_err(|e| e.to_string())
}

#[derive(Debug)]
pub struct SampleIndexRow {
    pub year_stem: String,
    pub year_branch: String,
    pub month: i32,
    pub day: i32,
    pub hour: i32,
    pub gender: String,
    pub file_path: String,
    pub offset: i64,
    pub sample_hash: String,
    pub note: Option<String>,
}

pub fn insert_sample_batch(
    conn: &mut Connection,
    rows: &[SampleIndexRow],
) -> Result<usize, String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    {
        let mut stmt = tx
            .prepare(
                "INSERT OR IGNORE INTO sample_index
                 (year_stem, year_branch, month, day, hour, gender, file_path, offset, sample_hash, note)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            )
            .map_err(|e| e.to_string())?;
        for row in rows {
            stmt.execute(rusqlite::params![
                row.year_stem,
                row.year_branch,
                row.month,
                row.day,
                row.hour,
                row.gender,
                row.file_path,
                row.offset,
                row.sample_hash,
                row.note,
            ])
            .map_err(|e| e.to_string())?;
        }
    }
    tx.commit().map_err(|e| e.to_string())?;
    Ok(rows.len())
}

pub fn get_sample_count(conn: &Connection) -> Result<i64, String> {
    conn.query_row("SELECT COUNT(*) FROM sample_index", [], |row| row.get(0))
        .map_err(|e| e.to_string())
}

// ─── 收藏（favorites）CRUD ───────────────────────────────────

#[derive(Debug, serde::Serialize, serde::Deserialize, Clone)]
pub struct FavoriteRecord {
    pub id: i64,
    pub name: Option<String>,
    pub birth_info: String,
    pub chart: String,
    pub note: Option<String>,
    pub created_at: String,
}

pub fn list_favorites(conn: &Connection) -> Result<Vec<FavoriteRecord>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, name, birth_info, chart, note, created_at FROM favorites ORDER BY created_at DESC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(FavoriteRecord {
                id: row.get(0)?,
                name: row.get(1)?,
                birth_info: row.get(2)?,
                chart: row.get(3)?,
                note: row.get(4)?,
                created_at: row.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut records = Vec::new();
    for row in rows {
        records.push(row.map_err(|e| e.to_string())?);
    }
    Ok(records)
}

pub fn add_favorite(
    conn: &Connection,
    name: Option<String>,
    birth_info: String,
    chart: String,
    note: Option<String>,
) -> Result<i64, String> {
    let created_at = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO favorites (name, birth_info, chart, note, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
        rusqlite::params![name, birth_info, chart, note, created_at],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

pub fn remove_favorite(conn: &Connection, id: i64) -> Result<usize, String> {
    conn.execute("DELETE FROM favorites WHERE id = ?1", rusqlite::params![id])
        .map_err(|e| e.to_string())
}

pub fn is_favorited(conn: &Connection, birth_info: &str) -> Result<bool, String> {
    let count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM favorites WHERE birth_info = ?1",
            rusqlite::params![birth_info],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;
    Ok(count > 0)
}

// ─── AI 缓存（ai_cache）CRUD ─────────────────────────────────

pub fn get_ai_cache(conn: &Connection, cache_key: &str) -> Result<Option<String>, String> {
    let result: Result<Option<String>, _> = conn.query_row(
        "SELECT response FROM ai_cache WHERE cache_key = ?1",
        rusqlite::params![cache_key],
        |row| row.get(0),
    );
    match result {
        Ok(response) => Ok(response),
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

pub fn set_ai_cache(
    conn: &Connection,
    cache_key: String,
    prompt: String,
    response: String,
    model: Option<String>,
) -> Result<(), String> {
    let created_at = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "INSERT OR REPLACE INTO ai_cache (cache_key, prompt, response, model, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
        rusqlite::params![cache_key, prompt, response, model, created_at],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn clear_ai_cache(conn: &Connection) -> Result<usize, String> {
    conn.execute("DELETE FROM ai_cache", [])
        .map_err(|e| e.to_string())
}

// ─── 历史记录（profiles + history）CRUD ──────────────────────

#[derive(Debug, serde::Serialize, serde::Deserialize, Clone)]
pub struct HistoryRecord {
    pub id: i64,
    pub name: Option<String>,
    pub year: String,
    pub month: String,
    pub day: String,
    pub hour: String,
    pub gender: String,
    pub chart: Option<String>,
    pub created_at: String,
}

pub fn add_history_record(
    conn: &Connection,
    name: Option<String>,
    year: String,
    month: String,
    day: String,
    hour: String,
    gender: String,
    chart: Option<String>,
) -> Result<i64, String> {
    let created_at = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO profiles (name, year, month, day, hour, gender, chart, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        rusqlite::params![name, year, month, day, hour, gender, chart, created_at],
    )
    .map_err(|e| e.to_string())?;
    let profile_id = conn.last_insert_rowid();
    conn.execute(
        "INSERT INTO history (profile_id, viewed_at) VALUES (?1, ?2)",
        rusqlite::params![profile_id, created_at],
    )
    .map_err(|e| e.to_string())?;
    Ok(profile_id)
}

pub fn list_history_records(conn: &Connection, limit: i64) -> Result<Vec<HistoryRecord>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT p.id, p.name, p.year, p.month, p.day, p.hour, p.gender, p.chart, p.created_at
             FROM profiles p
             INNER JOIN history h ON h.profile_id = p.id
             ORDER BY h.viewed_at DESC
             LIMIT ?1",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(rusqlite::params![limit], |row| {
            Ok(HistoryRecord {
                id: row.get(0)?,
                name: row.get(1)?,
                year: row.get(2)?,
                month: row.get(3)?,
                day: row.get(4)?,
                hour: row.get(5)?,
                gender: row.get(6)?,
                chart: row.get(7)?,
                created_at: row.get(8)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut records = Vec::new();
    for row in rows {
        records.push(row.map_err(|e| e.to_string())?);
    }
    Ok(records)
}

pub fn remove_history_record(conn: &Connection, profile_id: i64) -> Result<usize, String> {
    conn.execute(
        "DELETE FROM history WHERE profile_id = ?1",
        rusqlite::params![profile_id],
    )
    .map_err(|e| e.to_string())?;
    conn.execute(
        "DELETE FROM profiles WHERE id = ?1",
        rusqlite::params![profile_id],
    )
    .map_err(|e| e.to_string())
}

pub fn clear_history_records(conn: &Connection) -> Result<usize, String> {
    conn.execute("DELETE FROM history", [])
        .map_err(|e| e.to_string())?;
    conn.execute("DELETE FROM profiles", [])
        .map_err(|e| e.to_string())
}

/// 按出生条件精确查询单条样本的位置（file_path + offset）
/// 用于 RAG 检索：根据用户出生信息找到同盘样本
pub fn query_sample_by_birth(
    conn: &Connection,
    year_stem: &str,
    year_branch: &str,
    month: i32,
    day: i32,
    hour: i32,
    gender: &str,
) -> Result<Option<(String, i64)>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT file_path, offset FROM sample_index
             WHERE year_stem = ?1 AND year_branch = ?2
               AND month = ?3 AND day = ?4 AND hour = ?5 AND gender = ?6
             LIMIT 1",
        )
        .map_err(|e| e.to_string())?;

    let mut rows = stmt
        .query_map(
            rusqlite::params![year_stem, year_branch, month, day, hour, gender],
            |row| Ok((row.get::<_, String>(0)?, row.get::<_, i64>(1)?)),
        )
        .map_err(|e| e.to_string())?;

    match rows.next() {
        Some(Ok(loc)) => Ok(Some(loc)),
        Some(Err(e)) => Err(e.to_string()),
        None => Ok(None),
    }
}

// ─── 嫁娶择日存档（jiaqu_records）CRUD ────────────────────────

#[derive(Debug, serde::Serialize, serde::Deserialize, Clone)]
pub struct JiaquRecord {
    pub id: i64,
    pub name: Option<String>,
    /// JSON 序列化的 JiaquInput
    pub input: String,
    /// JSON 序列化的 JiaquResult
    pub result: String,
    pub note: Option<String>,
    pub created_at: String,
}

pub fn list_jiaqu_records(conn: &Connection) -> Result<Vec<JiaquRecord>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, name, input, result, note, created_at FROM jiaqu_records ORDER BY created_at DESC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(JiaquRecord {
                id: row.get(0)?,
                name: row.get(1)?,
                input: row.get(2)?,
                result: row.get(3)?,
                note: row.get(4)?,
                created_at: row.get(5)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut records = Vec::new();
    for row in rows {
        records.push(row.map_err(|e| e.to_string())?);
    }
    Ok(records)
}

pub fn add_jiaqu_record(
    conn: &Connection,
    name: Option<String>,
    input: String,
    result: String,
    note: Option<String>,
) -> Result<i64, String> {
    let created_at = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO jiaqu_records (name, input, result, note, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
        rusqlite::params![name, input, result, note, created_at],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

pub fn remove_jiaqu_record(conn: &Connection, id: i64) -> Result<usize, String> {
    conn.execute(
        "DELETE FROM jiaqu_records WHERE id = ?1",
        rusqlite::params![id],
    )
    .map_err(|e| e.to_string())
}

pub fn clear_jiaqu_records(conn: &Connection) -> Result<usize, String> {
    conn.execute("DELETE FROM jiaqu_records", [])
        .map_err(|e| e.to_string())
}

// ─── 合婚存档（hehun_records）CRUD ────────────────────────

#[derive(Debug, serde::Serialize, serde::Deserialize, Clone)]
pub struct HehunRecord {
    pub id: i64,
    pub name: Option<String>,
    pub r#type: String,
    pub input: String,
    pub result: String,
    pub note: Option<String>,
    pub created_at: String,
}

pub fn list_hehun_records(conn: &Connection) -> Result<Vec<HehunRecord>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, name, type, input, result, note, created_at FROM hehun_records ORDER BY created_at DESC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| {
            Ok(HehunRecord {
                id: row.get(0)?,
                name: row.get(1)?,
                r#type: row.get(2)?,
                input: row.get(3)?,
                result: row.get(4)?,
                note: row.get(5)?,
                created_at: row.get(6)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut records = Vec::new();
    for row in rows {
        records.push(row.map_err(|e| e.to_string())?);
    }
    Ok(records)
}

pub fn add_hehun_record(
    conn: &Connection,
    name: Option<String>,
    record_type: String,
    input: String,
    result: String,
    note: Option<String>,
) -> Result<i64, String> {
    let created_at = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO hehun_records (name, type, input, result, note, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        rusqlite::params![name, record_type, input, result, note, created_at],
    )
    .map_err(|e| e.to_string())?;
    Ok(conn.last_insert_rowid())
}

pub fn remove_hehun_record(conn: &Connection, id: i64) -> Result<usize, String> {
    conn.execute(
        "DELETE FROM hehun_records WHERE id = ?1",
        rusqlite::params![id],
    )
    .map_err(|e| e.to_string())
}
