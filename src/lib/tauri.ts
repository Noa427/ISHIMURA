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

export interface GlobalParameter {
  id: string
  text: string
}

export interface PerParamStat {
  id: string
  text: string
  total: number
  stable: number
  rate: number
}

export interface StatsPayload {
  habit_stats: HabitStats
  param_stats: PerParamStat[]
}

// ---------------------------------------------------------------------------
// Tauri command wrappers
// ---------------------------------------------------------------------------

export const tauriApi = {
  /**
   * Returns a full HabitStats summary for the given history.
   * @param history  Record<dateString, DayEntry>  (same shape as the JS store)
   * @param today    ISO date string "YYYY-MM-DD" — used for streak & trend
   */
  getHabitStats: (
    history: Record<string, DayEntry>,
    today: string,
  ): Promise<HabitStats | null> =>
    invoke('get_habit_stats_command', { history, today }),

  /**
   * Returns the global success rate (0–100) for the history.
   */
  calculateGlobalSuccessRate: (
    history: Record<string, DayEntry>,
  ): Promise<number> =>
    invoke('calculate_global_success_rate_command', { history }),

  /**
   * Returns the current streak of successful days ending on the given date.
   * @param today ISO date string "YYYY-MM-DD"
   */
  calculateCurrentSerie: (
    history: Record<string, DayEntry>,
    today: string,
  ): Promise<number> =>
    invoke('calculate_current_serie_command', { history, today }),

  /**
   * Returns a trend array of daily success % for the last `days` days.
   * @param today ISO date string "YYYY-MM-DD"
   */
  calculateMomentumTrend: (
    history: Record<string, DayEntry>,
    today: string,
    days: number,
  ): Promise<number[]> =>
    invoke('calculate_momentum_trend_command', { history, today, days }),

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

  /**
   * Unified stats payload — replaces 6 individual JS calculation calls.
   * Returns HabitStats summary + per-parameter stats in one invoke().
   * @param history           Record<dateString, DayEntry>
   * @param today             ISO date string "YYYY-MM-DD"
   * @param globalParameters  Array of {id, text} parameter definitions
   */
  getStatsPayload: (
    history: Record<string, DayEntry>,
    today: string,
    globalParameters: GlobalParameter[],
  ): Promise<StatsPayload> =>
    invoke('get_stats_payload', { history, today, globalParameters }),
}
