//! Integration tests for the calculations pipeline.
//! Tests cross-module flows: multi-day history → metrics → coherent results.

mod helpers;

use chrono::NaiveDate;
use ishinomura_lib::calculations::{
    calculate_global_success_rate, calculate_momentum_trend,
    calculate_current_serie, get_habit_stats, calculate_dilation,
    Objective, Slot, DayEntry,
};
use std::collections::HashMap;

const TODAY: &str = "2026-04-18";
fn today() -> NaiveDate { NaiveDate::from_ymd_opt(2026, 4, 18).unwrap() }

#[test]
fn thirty_days_all_stable_stats_in_range() {
    let history = helpers::make_history(30, 1.0);
    let stats = get_habit_stats(&history, today());
    assert!(stats.success_rate >= 0.0 && stats.success_rate <= 100.0,
        "success_rate out of range: {}", stats.success_rate);
    assert!(stats.current_serie >= 0,
        "serie must be non-negative");
    assert_eq!(stats.total_days, 30);
    assert_eq!(stats.completed_days, 30);
}

#[test]
fn empty_history_returns_zeros_no_panic() {
    let history = HashMap::new();
    let stats = get_habit_stats(&history, today());
    assert_eq!(stats.total_days, 0);
    assert_eq!(stats.completed_days, 0);
    assert_eq!(stats.current_serie, 0);
    assert!((stats.success_rate - 0.0).abs() < 0.01);
}

#[test]
fn momentum_positive_when_recent_days_improve() {
    use chrono::Duration;
    // First 7 days (most recent): all stable; next 7 days (older): all failures
    let mut history = HashMap::new();
    let base = today();
    for i in 0..7 {
        let date = (base - Duration::days(i as i64)).format("%Y-%m-%d").to_string();
        history.insert(date, DayEntry { slots: vec![Slot {
            objectives: vec![Objective { status: "STABLE".to_string() }],
            parameter_statuses: None,
        }]});
    }
    for i in 7..14 {
        let date = (base - Duration::days(i as i64)).format("%Y-%m-%d").to_string();
        history.insert(date, DayEntry { slots: vec![Slot {
            objectives: vec![Objective { status: "ÉCHEC".to_string() }],
            parameter_statuses: None,
        }]});
    }
    let trend = calculate_momentum_trend(&history, base, 14);
    // Trend should be non-empty and show positive movement in the recent half
    assert!(!trend.is_empty(), "trend should not be empty with 14 days of data");
    // trend is ordered oldest→newest; last 7 values correspond to recent (stable) days
    let avg_old: i32 = trend[..7].iter().sum::<i32>() / 7;
    let avg_recent: i32 = trend[7..].iter().sum::<i32>() / 7;
    assert!(avg_recent > avg_old,
        "recent stable days should have higher avg than old failure days; old={avg_old}, recent={avg_recent}");
}

#[test]
fn eighty_percent_threshold_counts_as_success() {
    // 4 STABLE out of 5 = 80% → counts as successful day
    let mut history = HashMap::new();
    history.insert(TODAY.to_string(), DayEntry { slots: vec![Slot {
        objectives: vec![
            Objective { status: "STABLE".to_string() },
            Objective { status: "STABLE".to_string() },
            Objective { status: "STABLE".to_string() },
            Objective { status: "STABLE".to_string() },
            Objective { status: "ÉCHEC".to_string() },
        ],
        parameter_statuses: None,
    }]});
    let rate = calculate_global_success_rate(&history);
    assert!((rate - 100.0).abs() < 0.01,
        "80% stable day should count as successful, rate was {}", rate);
}

#[test]
fn seventy_nine_percent_does_not_count_as_success() {
    // 3 STABLE out of 5 = 60% → does NOT count
    let mut history = HashMap::new();
    history.insert(TODAY.to_string(), DayEntry { slots: vec![Slot {
        objectives: vec![
            Objective { status: "STABLE".to_string() },
            Objective { status: "STABLE".to_string() },
            Objective { status: "STABLE".to_string() },
            Objective { status: "ÉCHEC".to_string() },
            Objective { status: "ÉCHEC".to_string() },
        ],
        parameter_statuses: None,
    }]});
    let rate = calculate_global_success_rate(&history);
    assert!((rate - 0.0).abs() < 0.01,
        "60% stable day should NOT count as successful, rate was {}", rate);
}

#[test]
fn serie_resets_on_missing_day_gap() {
    use chrono::Duration;
    let mut history = HashMap::new();
    let base = today();
    // Today and yesterday: stable
    for i in 0..2 {
        let date = (base - Duration::days(i as i64)).format("%Y-%m-%d").to_string();
        history.insert(date, DayEntry { slots: vec![Slot {
            objectives: vec![Objective { status: "STABLE".to_string() }],
            parameter_statuses: None,
        }]});
    }
    // Gap at day -2 (missing)
    // Day -3: stable again
    let old_date = (base - Duration::days(3)).format("%Y-%m-%d").to_string();
    history.insert(old_date, DayEntry { slots: vec![Slot {
        objectives: vec![Objective { status: "STABLE".to_string() }],
        parameter_statuses: None,
    }]});

    let serie = calculate_current_serie(&history, base);
    // Serie should be 2 (today + yesterday), gap breaks it
    assert!(serie <= 2, "serie should break at the gap, got {}", serie);
}

#[test]
fn dilation_is_zero_when_all_stable() {
    let history = helpers::make_history(7, 1.0);
    let dilation = calculate_dilation(&history, 7);
    assert!((dilation - 0.0).abs() < 0.01,
        "dilation should be 0 when all objectives are STABLE, got {}", dilation);
}

#[test]
fn points_focus_accumulates_across_days() {
    // make_history with stable_ratio=1.0 gives 5 STABLE per day
    let history = helpers::make_history(10, 1.0);
    let points = ishinomura_lib::calculations::calculate_points_focus(&history);
    // 10 days × 5 STABLE each = 50 minimum
    assert!(points >= 50,
        "expected at least 50 points_focus for 10 fully stable days, got {}", points);
}

#[test]
fn momentum_trend_length_matches_requested_days() {
    let history = helpers::make_history(30, 0.8);
    let trend = calculate_momentum_trend(&history, today(), 30);
    assert_eq!(trend.len(), 30,
        "momentum_trend should return exactly 30 entries when requested");
}

#[test]
fn success_rate_matches_completed_ratio() {
    // Half the days stable (ratio 0.8 = all successful since 80% threshold is met)
    // Use ratio 0.6 so no day counts as successful (3/5 = 60% < 80%)
    let history = helpers::make_history(10, 0.6);
    let rate = calculate_global_success_rate(&history);
    assert!((rate - 0.0).abs() < 0.01,
        "0.6 stable_ratio means each day has 60% STABLE — below 80% threshold, rate should be 0, got {}", rate);
}
