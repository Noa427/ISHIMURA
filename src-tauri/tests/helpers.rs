//! Shared test utilities for ISHINOMURA integration tests.

use std::collections::HashMap;
use ishinomura_lib::calculations::{DayEntry, Objective, Slot};

/// Returns a temporary directory and the SQLite DB path string.
/// Keep the TempDir alive for the duration of the test.
pub fn temp_db_path() -> (tempfile::TempDir, String) {
    let dir = tempfile::tempdir().expect("failed to create temp dir");
    let path = dir.path().join("test.db").to_string_lossy().to_string();
    (dir, path)
}

/// Builds N days of DayEntry history.
/// `stable_ratio` controls what fraction of objectives are STABLE (0.0–1.0).
/// Days are keyed as "YYYY-MM-DD" strings going back from 2026-04-18.
pub fn make_history(days: usize, stable_ratio: f64) -> HashMap<String, DayEntry> {
    use chrono::{NaiveDate, Duration};
    let base = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
    let mut history = HashMap::new();
    for i in 0..days {
        let date = base - Duration::days(i as i64);
        let key = date.format("%Y-%m-%d").to_string();
        let total = 5usize;
        let stable_count = (total as f64 * stable_ratio).round() as usize;
        let objectives: Vec<Objective> = (0..total)
            .map(|j| Objective {
                status: if j < stable_count { "STABLE".to_string() } else { "ÉCHEC".to_string() },
            })
            .collect();
        history.insert(key, DayEntry {
            slots: vec![Slot { objectives, parameter_statuses: None }],
        });
    }
    history
}
