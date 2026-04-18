//! SQLite schema and migrations for persistent app data storage.
//! Mirrors the current localStorage structure to enable incremental migration from JSON to relational schema.

/// Initial SQLite schema with tables for preferences, app data, habits, projects, weekly pacts, and sessions.
pub const MIGRATION_001: &str = r#"
CREATE TABLE IF NOT EXISTS preferences (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS app_data (
    id         INTEGER PRIMARY KEY CHECK (id = 1),
    data_json  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS habits (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    date           TEXT NOT NULL UNIQUE,
    completed      INTEGER NOT NULL DEFAULT 0,
    pomodoros_done INTEGER NOT NULL DEFAULT 0,
    notes          TEXT,
    data_json      TEXT
);

CREATE TABLE IF NOT EXISTS projects (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL UNIQUE,
    status     TEXT NOT NULL DEFAULT 'TODO',
    created_at TEXT NOT NULL,
    data_json  TEXT
);

CREATE TABLE IF NOT EXISTS weekly_pacts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    week_start   TEXT NOT NULL UNIQUE,
    objectives   TEXT NOT NULL,
    review_notes TEXT
);

CREATE TABLE IF NOT EXISTS pomodoro_sessions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    ended_at   TEXT,
    phase      TEXT NOT NULL,
    project_id INTEGER REFERENCES projects(id)
);
"#;
