//! Root module for the ISHINOMURA Tauri backend.
//! Exposes Pomodoro timer management, habit statistics, and data persistence via IPC commands.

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

/// Computes comprehensive habit statistics for a given date and history.
#[tauri::command]
fn get_habit_stats_command(
    history: HashMap<String, DayEntry>,
    today: String,
) -> Option<HabitStats> {
    let date = NaiveDate::parse_from_str(&today, "%Y-%m-%d").ok()?;
    Some(get_habit_stats(&history, date))
}

/// Computes the global success rate across all days in the history.
#[tauri::command]
fn calculate_global_success_rate_command(history: HashMap<String, DayEntry>) -> f64 {
    calculate_global_success_rate(&history)
}

/// Computes the current consecutive day streak (broken by failures or gaps).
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

/// Computes momentum trend as success rate deltas across consecutive day windows.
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

/// Computes focus points based on number of stable days and cycles completed.
#[tauri::command]
fn calculate_points_focus_command(history: HashMap<String, DayEntry>) -> u32 {
    calculate_points_focus(&history)
}

/// Computes the dilation factor (time dilation score) over a given number of recent days.
#[tauri::command]
fn calculate_dilation_command(history: HashMap<String, DayEntry>, days: usize) -> f64 {
    calculate_dilation(&history, days)
}

/// Returns the current Pomodoro timer state without making changes.
#[tauri::command]
fn get_pomodoro_state(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.get_state()
}

/// Starts or resumes the Pomodoro timer, returning the updated state.
#[tauri::command]
fn start_pomodoro(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.start();
    manager.get_state()
}

/// Pauses the Pomodoro timer (only during work sessions), returning the updated state.
#[tauri::command]
fn pause_pomodoro(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.pause();
    manager.get_state()
}

/// Resets the Pomodoro timer to idle with full duration for the current session type.
#[tauri::command]
fn reset_pomodoro(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.reset();
    manager.get_state()
}

/// Advances the Pomodoro timer by one second, handling phase transitions.
#[tauri::command]
fn tick_pomodoro(manager: tauri::State<PomodoroManager>) -> PomodoroState {
    manager.tick()
}

/// Returns a unified stats payload combining habit metrics and per-parameter success rates.
/// Single IPC call that replaces six individual calculation invocations on the frontend.
#[tauri::command]
fn get_stats_payload(
    history: HashMap<String, DayEntry>,
    today: String,
    global_parameters: Vec<GlobalParameter>,
) -> StatsPayload {
    stats::build_stats_payload(&history, &today, &global_parameters)
}

/// Initializes and runs the Tauri application with IPC handlers and state management.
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
