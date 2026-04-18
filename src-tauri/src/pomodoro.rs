//! Manages Pomodoro timer state and transitions in Rust, exposed via Tauri IPC commands.
//! Timer state is protected by a Mutex to prevent concurrent mutation races during ticks.

use std::sync::Mutex;
use serde::{Serialize, Deserialize};

/// Phase of a Pomodoro session. Serialized as SCREAMING_SNAKE_CASE to match JS frontend.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum PomodoroType {
    /// Active focus session (25 min default).
    Work,
    /// Short rest between work sessions (5 min default).
    ShortBreak,
    /// Longer rest after every 4 completed work sessions (15 min default).
    LongBreak,
}

/// Current runtime state of the Pomodoro timer.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub enum PomodoroStatus {
    /// Timer is idle, awaiting a start command.
    Idle,
    /// Timer is actively counting down.
    Running,
    /// Timer is paused during a work session.
    Paused,
}

/// Serializable state snapshot returned to the frontend, containing timer duration and progress.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct PomodoroState {
    /// Current status: idle, running, or paused.
    pub status: PomodoroStatus,
    /// Current session phase: work, short break, or long break.
    #[serde(rename = "type")]
    pub session_type: PomodoroType,
    /// Remaining seconds in the current session.
    pub time_left: u32,
    /// Total number of work sessions completed so far.
    pub cycles_completed: u32,
    /// Duration of a work session in seconds.
    pub work_duration: u32,
    /// Duration of a short break in seconds.
    pub short_break_duration: u32,
    /// Duration of a long break in seconds.
    pub long_break_duration: u32,
}

impl Default for PomodoroState {
    fn default() -> Self {
        PomodoroState {
            status: PomodoroStatus::Idle,
            session_type: PomodoroType::Work,
            time_left: 25 * 60,
            cycles_completed: 0,
            work_duration: 25 * 60,
            short_break_duration: 5 * 60,
            long_break_duration: 15 * 60,
        }
    }
}

/// Manages Pomodoro timer state mutations via IPC. Wraps state in a Mutex for thread-safe access.
pub struct PomodoroManager(pub Mutex<PomodoroState>);

impl PomodoroManager {
    /// Transitions timer from idle to running. No-op if already running.
    pub fn start(&self) {
        let mut state = self.0.lock().unwrap();
        if state.status == PomodoroStatus::Running {
            return;
        }
        state.status = PomodoroStatus::Running;
    }

    /// Pauses the timer. Only allowed during running work sessions, ignored otherwise.
    pub fn pause(&self) {
        let mut state = self.0.lock().unwrap();
        if state.session_type != PomodoroType::Work || state.status != PomodoroStatus::Running {
            return;
        }
        state.status = PomodoroStatus::Paused;
    }

    /// Resets timer to idle state with full duration for the current session type.
    pub fn reset(&self) {
        let mut state = self.0.lock().unwrap();
        let duration = match state.session_type {
            PomodoroType::Work => state.work_duration,
            PomodoroType::ShortBreak => state.short_break_duration,
            PomodoroType::LongBreak => state.long_break_duration,
        };
        state.status = PomodoroStatus::Idle;
        state.time_left = duration;
    }

    /// Advances timer by one second and handles session transitions.
    /// When a session expires (time_left == 0), auto-transitions to the next phase:
    /// Work → ShortBreak (or LongBreak after 4 cycles), Break → Work.
    /// After transition, sets status back to Idle so the UI can decide on auto-start.
    pub fn tick(&self) -> PomodoroState {
        let mut state = self.0.lock().unwrap();

        if state.status != PomodoroStatus::Running {
            return state.clone();
        }

        if state.time_left > 0 {
            state.time_left -= 1;
        } else {
            // time_left == 0: session complete, transition
            match state.session_type {
                PomodoroType::Work => {
                    state.cycles_completed += 1;
                    if state.cycles_completed % 4 == 0 {
                        state.session_type = PomodoroType::LongBreak;
                        state.time_left = state.long_break_duration;
                    } else {
                        state.session_type = PomodoroType::ShortBreak;
                        state.time_left = state.short_break_duration;
                    }
                }
                _ => {
                    state.session_type = PomodoroType::Work;
                    state.time_left = state.work_duration;
                }
            }
            // After transition, set idle so UI can decide to auto-start or not
            // (mirrors JS: handleTimerEnd sets status back to 'idle')
            state.status = PomodoroStatus::Idle;
        }

        state.clone()
    }

    /// Returns a clone of the current timer state.
    pub fn get_state(&self) -> PomodoroState {
        self.0.lock().unwrap().clone()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Mutex;

    fn make_manager() -> PomodoroManager {
        PomodoroManager(Mutex::new(PomodoroState::default()))
    }

    #[test]
    fn test_start_sets_running() {
        let mgr = make_manager();
        mgr.start();
        let state = mgr.get_state();
        assert_eq!(state.status, PomodoroStatus::Running);
        assert_eq!(state.session_type, PomodoroType::Work);
    }

    #[test]
    fn test_start_idempotent_when_already_running() {
        let mgr = make_manager();
        mgr.start();
        mgr.start(); // second call should be a no-op
        assert_eq!(mgr.get_state().status, PomodoroStatus::Running);
    }

    #[test]
    fn test_pause_stops_running_work() {
        let mgr = make_manager();
        mgr.start();
        mgr.pause();
        assert_eq!(mgr.get_state().status, PomodoroStatus::Paused);
    }

    #[test]
    fn test_pause_not_allowed_on_break() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState {
            status: PomodoroStatus::Running,
            session_type: PomodoroType::ShortBreak,
            ..PomodoroState::default()
        }));
        mgr.pause(); // should be ignored
        assert_eq!(mgr.get_state().status, PomodoroStatus::Running);
    }

    #[test]
    fn test_reset_restores_to_idle_with_current_type_duration() {
        let mgr = make_manager();
        mgr.start();
        // Tick a few times
        for _ in 0..5 { mgr.tick(); }
        mgr.reset();
        let state = mgr.get_state();
        assert_eq!(state.status, PomodoroStatus::Idle);
        assert_eq!(state.time_left, 25 * 60); // restored to WORK duration
        assert_eq!(state.session_type, PomodoroType::Work);
    }

    #[test]
    fn test_tick_decrements() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState {
            status: PomodoroStatus::Running,
            session_type: PomodoroType::Work,
            time_left: 10,
            ..PomodoroState::default()
        }));
        let state = mgr.tick();
        assert_eq!(state.time_left, 9);
    }

    #[test]
    fn test_tick_does_nothing_when_paused() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState {
            status: PomodoroStatus::Paused,
            session_type: PomodoroType::Work,
            time_left: 10,
            ..PomodoroState::default()
        }));
        let state = mgr.tick();
        assert_eq!(state.time_left, 10);
    }

    #[test]
    fn test_tick_transitions_to_short_break_after_work() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState {
            status: PomodoroStatus::Running,
            session_type: PomodoroType::Work,
            time_left: 0,
            cycles_completed: 0,
            ..PomodoroState::default()
        }));
        let state = mgr.tick();
        assert_eq!(state.session_type, PomodoroType::ShortBreak);
        assert_eq!(state.cycles_completed, 1);
        assert_eq!(state.status, PomodoroStatus::Idle);
        assert_eq!(state.time_left, 5 * 60);
    }

    #[test]
    fn test_tick_transitions_to_long_break_after_4_cycles() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState {
            status: PomodoroStatus::Running,
            session_type: PomodoroType::Work,
            time_left: 0,
            cycles_completed: 3,
            ..PomodoroState::default()
        }));
        let state = mgr.tick();
        assert_eq!(state.session_type, PomodoroType::LongBreak);
        assert_eq!(state.cycles_completed, 4);
        assert_eq!(state.time_left, 15 * 60);
    }

    #[test]
    fn test_tick_transitions_from_break_to_work() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState {
            status: PomodoroStatus::Running,
            session_type: PomodoroType::ShortBreak,
            time_left: 0,
            cycles_completed: 1,
            ..PomodoroState::default()
        }));
        let state = mgr.tick();
        assert_eq!(state.session_type, PomodoroType::Work);
        assert_eq!(state.time_left, 25 * 60);
        assert_eq!(state.status, PomodoroStatus::Idle);
    }
}
