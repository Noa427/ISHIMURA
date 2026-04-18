//! Aggregates habit and parameter statistics into a unified payload for the StatsView.
//! Computes success rates, stability counts, and overall performance metrics from daily history.

use crate::calculations::{get_habit_stats, DayEntry, HabitStats};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// A global parameter defined by the user (e.g. Sleep, Exercise, Hydration).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct GlobalParameter {
    /// Unique identifier for the parameter.
    pub id: String,
    /// Display name of the parameter.
    pub text: String,
}

/// Per-parameter statistics: total occurrences, stable count, and success rate.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct PerParamStat {
    /// Unique identifier for the parameter.
    pub id: String,
    /// Display name of the parameter.
    pub text: String,
    /// Total times this parameter was tracked.
    pub total: u32,
    /// Count of times the parameter was marked as STABLE.
    pub stable: u32,
    /// Percentage of times marked as STABLE (0-100).
    pub rate: u32,
}

/// Unified statistics payload combining habit-level and parameter-level metrics.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct StatsPayload {
    /// Overall habit statistics (success rate, streak, momentum, focus points, dilation).
    pub habit_stats: HabitStats,
    /// Per-parameter performance stats, sorted by success rate (descending).
    pub param_stats: Vec<PerParamStat>,
}

/// Builds a complete stats payload by aggregating history and computing metrics.
/// Returns both overall habit stats and per-parameter stability rates, sorted by performance.
pub fn build_stats_payload(
    history: &HashMap<String, DayEntry>,
    today: &str,
    global_parameters: &[GlobalParameter],
) -> StatsPayload {
    use chrono::NaiveDate;
    let today_date = NaiveDate::parse_from_str(today, "%Y-%m-%d")
        .unwrap_or_else(|_| chrono::Local::now().date_naive());

    let habit_stats = get_habit_stats(history, today_date);

    // Per-parameter stats (mirrors JS getHabitStats)
    let mut stats_map: HashMap<String, (String, u32, u32)> = global_parameters
        .iter()
        .map(|p| (p.id.clone(), (p.text.clone(), 0u32, 0u32)))
        .collect();

    for day in history.values() {
        for slot in &day.slots {
            if let Some(param_statuses) = &slot.parameter_statuses {
                for (id, status) in param_statuses {
                    if let Some(entry) = stats_map.get_mut(id) {
                        entry.1 += 1; // total
                        if status == "STABLE" {
                            entry.2 += 1; // stable
                        }
                    }
                }
            }
        }
    }

    let mut param_stats: Vec<PerParamStat> = stats_map
        .into_iter()
        .map(|(id, (text, total, stable))| {
            let rate = if total > 0 {
                ((stable as f64 / total as f64) * 100.0).round() as u32
            } else {
                0
            };
            PerParamStat { id, text, total, stable, rate }
        })
        .collect();

    // Sort by rate descending (mirrors JS sort)
    param_stats.sort_by(|a, b| b.rate.cmp(&a.rate));

    StatsPayload { habit_stats, param_stats }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;
    use crate::calculations::{DayEntry, Slot, Objective};

    fn make_stable_day() -> DayEntry {
        let mut param_statuses = HashMap::new();
        param_statuses.insert("p1".to_string(), "STABLE".to_string());
        DayEntry {
            slots: vec![Slot {
                objectives: vec![
                    Objective { status: "STABLE".to_string() },
                    Objective { status: "STABLE".to_string() },
                ],
                parameter_statuses: Some(param_statuses),
            }],
        }
    }

    fn make_failed_day() -> DayEntry {
        let mut param_statuses = HashMap::new();
        param_statuses.insert("p1".to_string(), "ÉCHEC".to_string());
        DayEntry {
            slots: vec![Slot {
                objectives: vec![
                    Objective { status: "ÉCHEC".to_string() },
                    Objective { status: "STABLE".to_string() },
                ],
                parameter_statuses: Some(param_statuses),
            }],
        }
    }

    fn default_params() -> Vec<GlobalParameter> {
        vec![GlobalParameter { id: "p1".to_string(), text: "Sleep".to_string() }]
    }

    #[test]
    fn test_build_stats_payload_basic() {
        let mut history = HashMap::new();
        history.insert("2026-04-18".to_string(), make_stable_day());
        let payload = build_stats_payload(&history, "2026-04-18", &default_params());
        assert_eq!(payload.habit_stats.total_days, 1);
        assert_eq!(payload.habit_stats.completed_days, 1);
        assert_eq!(payload.param_stats.len(), 1);
        assert_eq!(payload.param_stats[0].stable, 1);
        assert_eq!(payload.param_stats[0].total, 1);
        assert_eq!(payload.param_stats[0].rate, 100);
    }

    #[test]
    fn test_empty_history() {
        let history = HashMap::new();
        let payload = build_stats_payload(&history, "2026-04-18", &default_params());
        assert_eq!(payload.habit_stats.total_days, 0);
        assert_eq!(payload.habit_stats.completed_days, 0);
        assert!((payload.habit_stats.success_rate - 0.0).abs() < 0.01);
        assert_eq!(payload.param_stats[0].total, 0);
        assert_eq!(payload.param_stats[0].rate, 0);
    }

    #[test]
    fn test_param_stats_rate_calculation() {
        let mut history = HashMap::new();
        history.insert("2026-04-17".to_string(), make_stable_day());
        history.insert("2026-04-18".to_string(), make_failed_day());
        let payload = build_stats_payload(&history, "2026-04-18", &default_params());
        // p1: 1 stable out of 2 total = 50%
        assert_eq!(payload.param_stats[0].total, 2);
        assert_eq!(payload.param_stats[0].stable, 1);
        assert_eq!(payload.param_stats[0].rate, 50);
    }

    #[test]
    fn test_empty_global_parameters() {
        let mut history = HashMap::new();
        history.insert("2026-04-18".to_string(), make_stable_day());
        let payload = build_stats_payload(&history, "2026-04-18", &[]);
        assert!(payload.param_stats.is_empty());
        assert_eq!(payload.habit_stats.total_days, 1);
    }

    #[test]
    fn test_invalid_today_falls_back() {
        let history = HashMap::new();
        // Should not panic with invalid date string
        let payload = build_stats_payload(&history, "not-a-date", &[]);
        assert_eq!(payload.habit_stats.total_days, 0);
    }
}
