// src-tauri/src/lib.rs
pub mod calculations;

use calculations::{
    get_habit_stats, format_date, calculate_global_success_rate, calculate_current_serie,
    calculate_momentum_trend, calculate_points_focus, calculate_dilation,
    DayEntry, HabitStats,
};
use chrono::NaiveDate;
use std::collections::HashMap;

#[tauri::command]
fn get_habit_stats_command(
    history: HashMap<String, DayEntry>,
    year: i32,
    month: u32,
    day: u32,
) -> Option<HabitStats> {
    let today = NaiveDate::from_ymd_opt(year, month, day)?;
    Some(get_habit_stats(&history, &[], today))
}

#[tauri::command]
fn format_date_command(year: i32, month: u32, day: u32) -> String {
    match NaiveDate::from_ymd_opt(year, month, day) {
        Some(date) => format_date(date),
        None => "Date invalide".to_string(),
    }
}

#[tauri::command]
fn calculate_global_success_rate_command(history: HashMap<String, DayEntry>) -> u32 {
    calculate_global_success_rate(&history)
}

#[tauri::command]
fn calculate_current_serie_command(
    history: HashMap<String, DayEntry>,
    year: i32,
    month: u32,
    day: u32,
) -> u32 {
    match NaiveDate::from_ymd_opt(year, month, day) {
        Some(today) => calculate_current_serie(&history, today),
        None => 0,
    }
}

#[tauri::command]
fn calculate_momentum_trend_command(
    history: HashMap<String, DayEntry>,
    year: i32,
    month: u32,
    day: u32,
    days: u32,
) -> Vec<i32> {
    match NaiveDate::from_ymd_opt(year, month, day) {
        Some(today) => calculate_momentum_trend(&history, today, days),
        None => vec![],
    }
}

#[tauri::command]
fn calculate_points_focus_command(history: HashMap<String, DayEntry>) -> u32 {
    calculate_points_focus(&history)
}

#[tauri::command]
fn calculate_dilation_command(history: HashMap<String, DayEntry>, days: usize) -> u32 {
    calculate_dilation(&history, days)
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_habit_stats_command,
            format_date_command,
            calculate_global_success_rate_command,
            calculate_current_serie_command,
            calculate_momentum_trend_command,
            calculate_points_focus_command,
            calculate_dilation_command,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
