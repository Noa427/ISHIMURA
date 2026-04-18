import { invoke } from '@tauri-apps/api/core'
import { useState, useEffect, useCallback } from 'react'

/**
 * Mirrors the Rust `PomodoroState` struct from src-tauri/src/pomodoro.rs.
 *
 * - `type` maps to PomodoroType enum (WORK | SHORT_BREAK | LONG_BREAK)
 * - `status` maps to PomodoroStatus enum (Idle | Running | Paused)
 * - `time_left` is seconds remaining in the current phase
 * - `cycles_completed` increments each time a WORK phase completes
 */
export interface PomodoroState {
  /** Serde-renamed from `session_type` in Rust */
  type: 'WORK' | 'SHORT_BREAK' | 'LONG_BREAK'
  status: 'Idle' | 'Running' | 'Paused'
  time_left: number
  cycles_completed: number
  work_duration: number
  short_break_duration: number
  long_break_duration: number
}

export function usePomodoro() {
  const [state, setState] = useState<PomodoroState | null>(null)

  const refresh = useCallback(async () => {
    setState(await invoke<PomodoroState>('get_pomodoro_state'))
  }, [])

  useEffect(() => {
    refresh()

    // Poll Rust every second via tick_pomodoro.
    // Rust only decrements when status === Running, so this is safe to call
    // unconditionally — it mirrors the JS setInterval in PomodoroContext.
    const interval = setInterval(async () => {
      setState(await invoke<PomodoroState>('tick_pomodoro'))
    }, 1000)

    return () => clearInterval(interval)
  }, [refresh])

  const start = useCallback(async () => {
    setState(await invoke<PomodoroState>('start_pomodoro'))
  }, [])

  const pause = useCallback(async () => {
    setState(await invoke<PomodoroState>('pause_pomodoro'))
  }, [])

  const reset = useCallback(async () => {
    setState(await invoke<PomodoroState>('reset_pomodoro'))
  }, [])

  return { state, start, pause, reset }
}
