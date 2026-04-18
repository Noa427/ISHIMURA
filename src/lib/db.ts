// src/lib/db.ts
// SQLite persistence layer for ISHINOMURA via tauri-plugin-sql.
//
// The app's primary data model is a single JSON blob (`ishimura_v2_data`)
// that lives under the `app_data` table (row id=1). Structured tables for
// habits, projects, and weekly pacts are available for future queries/stats.

import Database from '@tauri-apps/plugin-sql'

let db: Database | null = null

async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load('sqlite:ishinomura.db')
  }
  return db
}

export const database = {
  // -------------------------------------------------------------------------
  // Schema init — run once on startup
  // -------------------------------------------------------------------------
  async initSchema(): Promise<void> {
    const d = await getDb()

    // Key-value store for arbitrary preferences and migration flags
    await d.execute(`
      CREATE TABLE IF NOT EXISTS preferences (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    `)

    // Primary data blob (the entire ishimura_v2_data object)
    await d.execute(`
      CREATE TABLE IF NOT EXISTS app_data (
        id        INTEGER PRIMARY KEY CHECK (id = 1),
        data_json TEXT NOT NULL
      )
    `)

    // Structured habit records
    await d.execute(`
      CREATE TABLE IF NOT EXISTS habits (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        date           TEXT NOT NULL UNIQUE,
        completed      INTEGER NOT NULL DEFAULT 0,
        pomodoros_done INTEGER NOT NULL DEFAULT 0,
        notes          TEXT,
        data_json      TEXT
      )
    `)

    // Projects
    await d.execute(`
      CREATE TABLE IF NOT EXISTS projects (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        name       TEXT NOT NULL UNIQUE,
        status     TEXT NOT NULL DEFAULT 'TODO',
        created_at TEXT NOT NULL,
        data_json  TEXT
      )
    `)

    // Weekly pacts
    await d.execute(`
      CREATE TABLE IF NOT EXISTS weekly_pacts (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        week_start   TEXT NOT NULL UNIQUE,
        objectives   TEXT NOT NULL,
        review_notes TEXT
      )
    `)

    // Pomodoro sessions
    await d.execute(`
      CREATE TABLE IF NOT EXISTS pomodoro_sessions (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        started_at TEXT NOT NULL,
        ended_at   TEXT,
        phase      TEXT NOT NULL,
        project_id INTEGER REFERENCES projects(id)
      )
    `)
  },

  // -------------------------------------------------------------------------
  // Primary blob — mirrors localStorage key `ishimura_v2_data`
  // -------------------------------------------------------------------------
  async saveAppData(dataJson: string): Promise<void> {
    const d = await getDb()
    await d.execute(
      'INSERT OR REPLACE INTO app_data (id, data_json) VALUES (1, ?)',
      [dataJson],
    )
  },

  async getAppData(): Promise<string | null> {
    const d = await getDb()
    const rows: { data_json: string }[] = await d.select(
      'SELECT data_json FROM app_data WHERE id = 1',
    )
    return rows[0]?.data_json ?? null
  },

  // -------------------------------------------------------------------------
  // Preferences (key-value)
  // -------------------------------------------------------------------------
  async savePreference(key: string, value: string): Promise<void> {
    const d = await getDb()
    await d.execute(
      'INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)',
      [key, value],
    )
  },

  async getPreference(key: string): Promise<string | null> {
    const d = await getDb()
    const rows: { value: string }[] = await d.select(
      'SELECT value FROM preferences WHERE key = ?',
      [key],
    )
    return rows[0]?.value ?? null
  },

  // -------------------------------------------------------------------------
  // Habits
  // -------------------------------------------------------------------------
  async saveHabit(
    date: string,
    completed: boolean,
    pomodorosDone: number,
    notes?: string,
    dataJson?: string,
  ): Promise<void> {
    const d = await getDb()
    await d.execute(
      'INSERT OR REPLACE INTO habits (date, completed, pomodoros_done, notes, data_json) VALUES (?, ?, ?, ?, ?)',
      [date, completed ? 1 : 0, pomodorosDone, notes ?? null, dataJson ?? null],
    )
  },

  async getHabitHistory(
    days = 90,
  ): Promise<
    {
      date: string
      completed: boolean
      pomodoros_done: number
      data_json: string | null
    }[]
  > {
    const d = await getDb()
    const rows: {
      date: string
      completed: number
      pomodoros_done: number
      data_json: string | null
    }[] = await d.select(
      'SELECT date, completed, pomodoros_done, data_json FROM habits ORDER BY date DESC LIMIT ?',
      [days],
    )
    return rows.map((r) => ({ ...r, completed: r.completed === 1 }))
  },

  // -------------------------------------------------------------------------
  // Projects
  // -------------------------------------------------------------------------
  async saveProject(
    name: string,
    status: string,
    dataJson?: string,
  ): Promise<void> {
    const d = await getDb()
    const now = new Date().toISOString()
    await d.execute(
      'INSERT OR REPLACE INTO projects (name, status, created_at, data_json) VALUES (?, ?, ?, ?)',
      [name, status, now, dataJson ?? null],
    )
  },

  async getProjects(): Promise<
    { id: number; name: string; status: string; data_json: string | null }[]
  > {
    const d = await getDb()
    return d.select(
      'SELECT id, name, status, data_json FROM projects ORDER BY name',
    )
  },

  // -------------------------------------------------------------------------
  // Weekly pacts
  // -------------------------------------------------------------------------
  async saveWeeklyPact(
    weekStart: string,
    objectives: string,
    reviewNotes?: string,
  ): Promise<void> {
    const d = await getDb()
    await d.execute(
      'INSERT OR REPLACE INTO weekly_pacts (week_start, objectives, review_notes) VALUES (?, ?, ?)',
      [weekStart, objectives, reviewNotes ?? null],
    )
  },

  async getWeeklyPact(weekStart: string): Promise<{
    week_start: string
    objectives: string
    review_notes: string | null
  } | null> {
    const d = await getDb()
    const rows: {
      week_start: string
      objectives: string
      review_notes: string | null
    }[] = await d.select(
      'SELECT week_start, objectives, review_notes FROM weekly_pacts WHERE week_start = ?',
      [weekStart],
    )
    return rows[0] ?? null
  },
}
