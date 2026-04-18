// src-tauri/src/lib.rs
pub mod calculations;
pub mod pomodoro;
pub mod stats;
pub mod persistence;

use calculations::{
    get_habit_stats, calculate_global_success_rate, calculate_current_serie,
    calculate_momentum_trend, calculate_points_focus, calculate_dilation,
    DayEntry, HabitStats,
};
use stats::{StatsPayload, GlobalParameter};
use pomodoro::{PomodoroManager, PomodoroState};
use chrono::NaiveDate;
use std::collections::HashMap;

#[tauri::command]
fn get_habit_stats_command(
    history: HashMap<String, DayEntry>,
    today: String,
) -> Option<HabitStats> {
    let date = NaiveDate::parse_from_str(&today, "%Y-%m-%d").ok()?;
    Some(get_habit_stats(&history, date))
}

#[tauri::command]
fn calculate_global_success_rate_command(history: HashMap<String, DayEntry>) -> f64 {
    calculate_global_success_rate(&history)
}

#[tauri::command]
fn calculate_current_serie_command(
    history: HashMap<String, DayEntry>,
    today: String,
) -> u32 {
    let date = NaiveDate::parse_from_str(&today, "%Y-%m-%d").ok();
    match date {
        Some(d) => calculate_current_serie(&history, d),
        None => 0,
    }
}

#[tauri::command]
fn calculate_momentum_trend_command(
    history: HashMap<String, DayEntry>,
    today: String,
    days: u32,
) -> Vec<i32> {
    let date = NaiveDate::parse_from_str(&today, "%Y-%m-%d").ok();
    match date {
        Some(d) => calculate_momentum_trend(&history, d, days),
        None => vec![],
    }
}

#[tauri::command]
fn calculate_points_focus_command(history: HashMap<String, DayEntry>) -> u32 {
    calculate_points_focus(&history)
}

#[tauri::command]
fn calculate_dilation_command(history: HashMap<String, DayEntry>, days: usize) -> f64 {
    calculate_dilation(&history, days)
}

#[tauri::command]
fn get_pomodoro_state(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.get_state()
}

#[tauri::command]
fn start_pomodoro(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.start();
    manager.get_state()
}

#[tauri::command]
fn pause_pomodoro(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.pause();
    manager.get_state()
}

#[tauri::command]
fn reset_pomodoro(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.reset();
    manager.get_state()
}

#[tauri::command]
fn tick_pomodoro(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.tick()
}

/// Unified stats command — replaces 6 individual JS calculation calls.
#[tauri::command]
fn get_stats_payload(
    history: HashMap<String, DayEntry>,
    today: String,
    global_parameters: Vec<GlobalParameter>,
) -> StatsPayload {
    stats::build_stats_payload(&history, &today, &global_parameters)
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new().build())
        .manage(PomodoroManager(std::sync::Mutex::new(PomodoroState::default())))
        .invoke_handler(tauri::generate_handler![
            get_habit_stats_command,
            calculate_global_success_rate_command,
            calculate_current_serie_command,
            calculate_momentum_trend_command,
            calculate_points_focus_command,
            calculate_dilation_command,
            get_pomodoro_state,
            start_pomodoro,
            pause_pomodoro,
            reset_pomodoro,
            tick_pomodoro,
            get_stats_payload,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
