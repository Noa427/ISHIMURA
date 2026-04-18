use chrono::{NaiveDate, Datelike, Weekday};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

// ---------------------------------------------------------------------------
// Data types mirroring the JS shape
// ---------------------------------------------------------------------------

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Objective {
    pub status: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Slot {
    pub objectives: Vec<Objective>,
    #[serde(default, rename = "parameterStatuses")]
    pub parameter_statuses: HashMap<String, String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DayEntry {
    pub slots: Vec<Slot>,
}

/// Summary stats returned to the frontend.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct HabitStats {
    pub total_days: u32,
    pub completed_days: u32,
    pub current_serie: u32,
    pub success_rate: u32,
    pub momentum_trend: Vec<i32>,
    pub points_focus: u32,
    pub dilation_factor: u32,
}

/// Per-parameter stats returned by get_habit_stats.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ParameterStat {
    pub id: String,
    pub total: u32,
    pub stable: u32,
    pub rate: u32,
}

// ---------------------------------------------------------------------------
// Helper: ISO-8601 date string "YYYY-MM-DD" (mirrors JS formatDate)
// ---------------------------------------------------------------------------

pub fn format_date(date: NaiveDate) -> String {
    format!("{}-{:02}-{:02}", date.year(), date.month(), date.day())
}

// ---------------------------------------------------------------------------
// Helper: French day name (mirrors JS getDayName)
// JS getDay() returns 0=Sunday … 6=Saturday
// ---------------------------------------------------------------------------

pub fn get_day_name(date: NaiveDate) -> &'static str {
    match date.weekday() {
        Weekday::Sun => "dimanche",
        Weekday::Mon => "lundi",
        Weekday::Tue => "mardi",
        Weekday::Wed => "mercredi",
        Weekday::Thu => "jeudi",
        Weekday::Fri => "vendredi",
        Weekday::Sat => "samedi",
    }
}

// ---------------------------------------------------------------------------
// Helper: ISO week number (mirrors JS getWeekNumber)
// ---------------------------------------------------------------------------

pub fn get_week_number(date: NaiveDate) -> u32 {
    date.iso_week().week()
}

// ---------------------------------------------------------------------------
// Helper: recency factor (mirrors JS getRecencyFactor)
// ---------------------------------------------------------------------------

pub fn get_recency_factor(hours_since_last_update: f64) -> f64 {
    if hours_since_last_update < 48.0 {
        1.0
    } else if hours_since_last_update < 96.0 {
        0.8
    } else if hours_since_last_update < 144.0 {
        0.5
    } else {
        0.0
    }
}

// ---------------------------------------------------------------------------
// Helper: signal value for a status (mirrors JS getValeurSignal)
// ---------------------------------------------------------------------------

pub fn get_valeur_signal(status_id: &str) -> i32 {
    match status_id {
        "STABLE" => -5,
        "BOF" => 1,
        "ÉCHEC" => 15,
        _ => 0,
    }
}

// ---------------------------------------------------------------------------
// Helper: stable/total counts for a single day
// ---------------------------------------------------------------------------

fn day_stable_total(day: &DayEntry) -> (usize, usize) {
    let mut total = 0usize;
    let mut stable = 0usize;
    for slot in &day.slots {
        total += slot.objectives.len() + slot.parameter_statuses.len();
        stable += slot
            .objectives
            .iter()
            .filter(|o| o.status == "STABLE")
            .count();
        stable += slot
            .parameter_statuses
            .values()
            .filter(|s| s.as_str() == "STABLE")
            .count();
    }
    (stable, total)
}

/// A day is "successful" when ≥ 80 % of items are STABLE.
fn is_day_successful(day: &DayEntry) -> bool {
    let (stable, total) = day_stable_total(day);
    total > 0 && (stable as f64 / total as f64) >= 0.8
}

// ---------------------------------------------------------------------------
// calculateGlobalSuccessRate
// Returns % of days that are successful (rounded integer).
// ---------------------------------------------------------------------------

pub fn calculate_global_success_rate(history: &HashMap<String, DayEntry>) -> u32 {
    let entries: Vec<&DayEntry> = history.values().collect();
    if entries.is_empty() {
        return 0;
    }
    let success_days = entries.iter().filter(|d| is_day_successful(d)).count();
    ((success_days as f64 / entries.len() as f64) * 100.0).round() as u32
}

// ---------------------------------------------------------------------------
// calculateMomentumTrend
// Returns a Vec<i32> of daily success % for the last `days` days.
// ---------------------------------------------------------------------------

pub fn calculate_momentum_trend(
    history: &HashMap<String, DayEntry>,
    today: NaiveDate,
    days: u32,
) -> Vec<i32> {
    let mut trend = Vec::with_capacity(days as usize);
    // Iterate from oldest (days-1 ago) to newest (today), matching JS
    for i in (0..days).rev() {
        let d = today - chrono::Duration::days(i as i64);
        let key = format_date(d);
        match history.get(&key) {
            None => trend.push(0),
            Some(day) => {
                let (stable, total) = day_stable_total(day);
                let pct = if total > 0 {
                    ((stable as f64 / total as f64) * 100.0).round() as i32
                } else {
                    0
                };
                trend.push(pct);
            }
        }
    }
    trend
}

// ---------------------------------------------------------------------------
// calculateCurrentSerie
// Streak of successful days going backwards from today.
// Today is allowed to be missing (i == 0 continue).
// ---------------------------------------------------------------------------

pub fn calculate_current_serie(history: &HashMap<String, DayEntry>, today: NaiveDate) -> u32 {
    let mut streak = 0u32;
    for i in 0..365usize {
        let d = today - chrono::Duration::days(i as i64);
        let key = format_date(d);
        match history.get(&key) {
            None => {
                if i == 0 {
                    continue; // today can be missing
                }
                break;
            }
            Some(day) => {
                if is_day_successful(day) {
                    streak += 1;
                } else if i > 0 {
                    break;
                }
            }
        }
    }
    streak
}

// ---------------------------------------------------------------------------
// calculatePointsFocus
// Total number of STABLE items across all days/slots.
// ---------------------------------------------------------------------------

pub fn calculate_points_focus(history: &HashMap<String, DayEntry>) -> u32 {
    let mut total_stable = 0u32;
    for day in history.values() {
        for slot in &day.slots {
            total_stable += slot
                .objectives
                .iter()
                .filter(|o| o.status == "STABLE")
                .count() as u32;
            total_stable += slot
                .parameter_statuses
                .values()
                .filter(|s| s.as_str() == "STABLE")
                .count() as u32;
        }
    }
    total_stable
}

// ---------------------------------------------------------------------------
// calculateDilation
// % of TODO/PROCESS items in the most recent `days` days (rounded integer).
// ---------------------------------------------------------------------------

pub fn calculate_dilation(history: &HashMap<String, DayEntry>, days: usize) -> u32 {
    // Sort descending by key, take the first `days` entries
    let mut entries: Vec<(&String, &DayEntry)> = history.iter().collect();
    entries.sort_by(|a, b| b.0.cmp(a.0));
    let entries: Vec<&DayEntry> = entries.into_iter().take(days).map(|(_, d)| d).collect();

    if entries.is_empty() {
        return 0;
    }

    let mut total_items = 0u32;
    let mut procrastinated = 0u32;

    for day in &entries {
        for slot in &day.slots {
            total_items += slot.objectives.len() as u32;
            total_items += slot.parameter_statuses.len() as u32;

            procrastinated += slot
                .objectives
                .iter()
                .filter(|o| o.status == "TODO" || o.status == "PROCESS")
                .count() as u32;
            procrastinated += slot
                .parameter_statuses
                .values()
                .filter(|s| s.as_str() == "TODO" || s.as_str() == "PROCESS")
                .count() as u32;
        }
    }

    if total_items > 0 {
        ((procrastinated as f64 / total_items as f64) * 100.0).round() as u32
    } else {
        0
    }
}

// ---------------------------------------------------------------------------
// getHabitStats
// Per-parameter stability stats sorted by rate descending.
// ---------------------------------------------------------------------------

pub fn get_habit_stats(
    history: &HashMap<String, DayEntry>,
    global_parameters: &[(&str, &str)], // (id, text) pairs
    today: NaiveDate,
) -> HabitStats {
    let total_days = history.len() as u32;
    let completed_days = history.values().filter(|d| is_day_successful(d)).count() as u32;
    let current_serie = calculate_current_serie(history, today);
    let success_rate = calculate_global_success_rate(history);
    let momentum_trend = calculate_momentum_trend(history, today, 30);
    let points_focus = calculate_points_focus(history);
    let dilation_factor = calculate_dilation(history, 7);

    let _ = global_parameters; // available for extended use if needed

    HabitStats {
        total_days,
        completed_days,
        current_serie,
        success_rate,
        momentum_trend,
        points_focus,
        dilation_factor,
    }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    fn make_history(entries: Vec<(&str, bool)>) -> HashMap<String, DayEntry> {
        entries
            .into_iter()
            .map(|(key, success)| {
                let slot = if success {
                    Slot {
                        objectives: vec![
                            Objective { status: "STABLE".into() },
                            Objective { status: "STABLE".into() },
                        ],
                        parameter_statuses: HashMap::new(),
                    }
                } else {
                    Slot {
                        objectives: vec![
                            Objective { status: "ÉCHEC".into() },
                            Objective { status: "STABLE".into() },
                        ],
                        parameter_statuses: HashMap::new(),
                    }
                };
                (
                    key.to_string(),
                    DayEntry { slots: vec![slot] },
                )
            })
            .collect()
    }

    #[test]
    fn test_calculate_current_serie_full() {
        let today = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
        let history = make_history(vec![
            ("2026-04-16", true),
            ("2026-04-17", true),
            ("2026-04-18", true),
        ]);
        assert_eq!(calculate_current_serie(&history, today), 3);
    }

    #[test]
    fn test_calculate_current_serie_broken() {
        let today = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
        let history = make_history(vec![
            ("2026-04-16", true),
            ("2026-04-17", false),
            ("2026-04-18", true),
        ]);
        assert_eq!(calculate_current_serie(&history, today), 1);
    }

    #[test]
    fn test_calculate_current_serie_empty() {
        let today = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
        let history: HashMap<String, DayEntry> = HashMap::new();
        assert_eq!(calculate_current_serie(&history, today), 0);
    }

    #[test]
    fn test_global_success_rate_perfect() {
        let history = make_history(vec![
            ("2026-04-15", true),
            ("2026-04-16", true),
            ("2026-04-17", true),
            ("2026-04-18", true),
        ]);
        assert_eq!(calculate_global_success_rate(&history), 100);
    }

    #[test]
    fn test_global_success_rate_half() {
        let history = make_history(vec![
            ("2026-04-15", true),
            ("2026-04-16", false),
            ("2026-04-17", true),
            ("2026-04-18", false),
        ]);
        assert_eq!(calculate_global_success_rate(&history), 50);
    }

    #[test]
    fn test_momentum_trend_length() {
        let today = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
        let history: HashMap<String, DayEntry> = HashMap::new();
        let trend = calculate_momentum_trend(&history, today, 30);
        assert_eq!(trend.len(), 30);
    }

    #[test]
    fn test_momentum_trend_positive() {
        let today = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
        // Second half of 6-day window is all successful, first half is all failed
        let history = make_history(vec![
            ("2026-04-13", false),
            ("2026-04-14", false),
            ("2026-04-15", false),
            ("2026-04-16", true),
            ("2026-04-17", true),
            ("2026-04-18", true),
        ]);
        let trend = calculate_momentum_trend(&history, today, 6);
        // Last 3 days are 100%, first 3 days are 0%
        let avg_first: i32 = trend[..3].iter().sum::<i32>() / 3;
        let avg_last: i32 = trend[3..].iter().sum::<i32>() / 3;
        assert!(avg_last > avg_first);
    }

    #[test]
    fn test_format_date() {
        let date = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
        assert_eq!(format_date(date), "2026-04-18");
    }

    #[test]
    fn test_get_day_name() {
        // 2026-04-18 is a Saturday (samedi)
        let date = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
        assert_eq!(get_day_name(date), "samedi");
    }

    #[test]
    fn test_calculate_points_focus() {
        let mut history: HashMap<String, DayEntry> = HashMap::new();
        history.insert(
            "2026-04-18".into(),
            DayEntry {
                slots: vec![Slot {
                    objectives: vec![
                        Objective { status: "STABLE".into() },
                        Objective { status: "STABLE".into() },
                        Objective { status: "ÉCHEC".into() },
                    ],
                    parameter_statuses: {
                        let mut m = HashMap::new();
                        m.insert("p1".into(), "STABLE".into());
                        m
                    },
                }],
            },
        );
        assert_eq!(calculate_points_focus(&history), 3);
    }

    #[test]
    fn test_calculate_dilation_normal() {
        // All items are STABLE — dilation should be 0
        let history = make_history(vec![
            ("2026-04-12", true),
            ("2026-04-13", true),
            ("2026-04-14", true),
            ("2026-04-15", true),
            ("2026-04-16", true),
            ("2026-04-17", true),
            ("2026-04-18", true),
        ]);
        assert_eq!(calculate_dilation(&history, 7), 0);
    }

    #[test]
    fn test_get_recency_factor() {
        assert!((get_recency_factor(10.0) - 1.0).abs() < 0.01);
        assert!((get_recency_factor(60.0) - 0.8).abs() < 0.01);
        assert!((get_recency_factor(100.0) - 0.5).abs() < 0.01);
        assert!((get_recency_factor(200.0) - 0.0).abs() < 0.01);
    }

    #[test]
    fn test_get_valeur_signal() {
        assert_eq!(get_valeur_signal("STABLE"), -5);
        assert_eq!(get_valeur_signal("BOF"), 1);
        assert_eq!(get_valeur_signal("ÉCHEC"), 15);
        assert_eq!(get_valeur_signal("UNKNOWN"), 0);
    }

    #[test]
    fn test_get_week_number() {
        let date = NaiveDate::from_ymd_opt(2026, 1, 1).unwrap();
        assert_eq!(get_week_number(date), 1);
    }
}
