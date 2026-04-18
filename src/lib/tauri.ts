// src/lib/tauri.ts
import { invoke } from '@tauri-apps/api/core'

// ---------------------------------------------------------------------------
// Shared data types (mirror Rust structs)
// ---------------------------------------------------------------------------

export interface Objective {
  status: string
}

export interface Slot {
  objectives: Objective[]
  parameterStatuses?: Record<string, string>
}

export interface DayEntry {
  slots: Slot[]
}

export interface HabitStats {
  total_days: number
  completed_days: number
  current_serie: number
  success_rate: number
  momentum_trend: number[]
  points_focus: number
  dilation_factor: number
}

// ---------------------------------------------------------------------------
// Tauri command wrappers
// ---------------------------------------------------------------------------

export const tauriApi = {
  /**
   * Returns a full HabitStats summary for the given history.
   * @param history  Record<dateString, DayEntry>  (same shape as the JS store)
   * @param year  / month / day  — today's date, used for streak & trend
   */
  getHabitStats: (
    history: Record<string, DayEntry>,
    year: number,
    month: number,
    day: number,
  ): Promise<HabitStats | null> =>
    invoke('get_habit_stats_command', { history, year, month, day }),

  /**
   * Formats a date as "YYYY-MM-DD".
   */
  formatDate: (year: number, month: number, day: number): Promise<string> =>
    invoke('format_date_command', { year, month, day }),

  /**
   * Returns the global success rate (0–100) for the history.
   */
  calculateGlobalSuccessRate: (
    history: Record<string, DayEntry>,
  ): Promise<number> =>
    invoke('calculate_global_success_rate_command', { history }),

  /**
   * Returns the current streak of successful days ending on the given date.
   */
  calculateCurrentSerie: (
    history: Record<string, DayEntry>,
    year: number,
    month: number,
    day: number,
  ): Promise<number> =>
    invoke('calculate_current_serie_command', { history, year, month, day }),

  /**
   * Returns a trend array of daily success % for the last `days` days.
   */
  calculateMomentumTrend: (
    history: Record<string, DayEntry>,
    year: number,
    month: number,
    day: number,
    days: number,
  ): Promise<number[]> =>
    invoke('calculate_momentum_trend_command', { history, year, month, day, days }),

  /**
   * Returns the total count of STABLE items across all history.
   */
  calculatePointsFocus: (
    history: Record<string, DayEntry>,
  ): Promise<number> =>
    invoke('calculate_points_focus_command', { history }),

  /**
   * Returns the dilation (procrastination) rate (0–100) for the last `days` days.
   */
  calculateDilation: (
    history: Record<string, DayEntry>,
    days: number,
  ): Promise<number> =>
    invoke('calculate_dilation_command', { history, days }),
}
