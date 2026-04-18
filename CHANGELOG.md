# Changelog

## [2.0.0] — 2026-04-18

### Migration Electron → Tauri

This release rewrites the desktop runtime from Electron to Tauri 2.x,
reducing binary size from ~150MB to ~8MB and moving all calculation logic to Rust.

### Added
- **Rust backend** — All 13 calculation functions (`calculateGlobalSuccessRate`, `calculateMomentumTrend`, `calculateCurrentSerie`, `calculatePointsFocus`, `calculateDilation`, `formatDate`, etc.) migrated to Rust with full test coverage (31 tests)
- **Pomodoro state in Rust** — Timer state managed server-side via Tauri IPC, eliminating the 4-consumer React context coupling
- **StatsView unified payload** — Single `get_stats_payload` Rust command replaces 6 implicit JS dependencies
- **SQLite persistence** — `tauri-plugin-sql` replaces `localStorage`; automatic one-time migration on first launch
- **GitHub Actions release workflow** — Automated Linux (`.deb`, `.AppImage`) and Windows (`.msi`, `.exe`) builds on tag push

### Changed
- `usePomodoro` hook is now a thin Tauri IPC adapter (~30 lines) instead of a full React context
- `StatsView` fetches a single typed payload from Rust instead of calling 6 JS functions
- All secondary views (`DailyLogView`, `Sidebar`, `PomodoroTimer`, `StasisOverlay`) updated to use the new hook API
- Build tool: Vite config updated for Tauri dev/build modes

### Removed
- Electron runtime and all associated license files
- `localStorage` as primary persistence (kept as migration source only)
- Direct `PomodoroContext` consumers — all replaced with `hooks/usePomodoro`

### Technical
- Binary size: ~150MB → ~8MB
- Rust test suite: 31 tests, 0 failures
- Tauri 2.10, tauri-plugin-sql 2.4, chrono 0.4, serde 1.0

## [1.x.x] — Previous Electron releases

See git history for earlier changes.
