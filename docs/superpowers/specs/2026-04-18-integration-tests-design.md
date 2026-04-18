# Sprint B — Integration Tests Design

**Date:** 2026-04-18  
**Status:** Approved  
**Scope:** Rust integration tests + Tauri IPC mock tests for the ISHINOMURA Tauri backend

---

## Context

After the Electron → Tauri migration (v2.0.0), the codebase has 31 unit tests covering pure functions in `calculations.rs`, `pomodoro.rs`, and `stats.rs`. Zero tests cover:
- SQLite persistence (read/write, schema correctness, migration guard)
- Tauri IPC commands (the wiring in `lib.rs`)
- Cross-module pipelines (history → stats → payload)

Sprint B closes these gaps and adds regression coverage for the critical paths now in production.

---

## Approach

**Hybrid: Rust integration tests + Tauri mock commands**

- `src-tauri/tests/` — 4 integration test files, run via `cargo test`, no Tauri binary required
- `tauri::test::mock_builder()` for IPC command tests — no window, no WebView, fast
- All tests isolated: temp SQLite DB per test, no shared static state
- CI: `cargo test` added before `cargo build` in the GitHub Actions workflow

Not in scope: WebDriver / end-to-end UI tests (Sprint C+).

---

## File Structure

```
src-tauri/
├── tests/
│   ├── helpers.rs                  ← shared test utilities
│   ├── persistence_integration.rs  ← SQLite schema + CRUD + migration guard
│   ├── calculations_pipeline.rs    ← multi-module calculation flows
│   ├── stats_pipeline.rs           ← build_stats_payload end-to-end
│   └── commands_integration.rs     ← 5-6 IPC commands via tauri::test
└── Cargo.toml                      ← [dev-dependencies] added
```

---

## Dev Dependencies

```toml
[dev-dependencies]
tauri = { version = "2.10", features = ["test"] }
tempfile = "3"
serde_json = "1.0"
```

`tempfile` provides per-test isolated SQLite directories.  
`serde_json` validates JSON round-trip for `StatsPayload`.

---

## Test Helper: `tests/helpers.rs`

Shared utilities imported by all test files via `mod helpers;`.

```rust
/// Returns a (TempDir, db_path_string) pair. TempDir must be kept alive for test duration.
pub fn temp_db_path() -> (tempfile::TempDir, String);

/// Builds N days of DayEntry history ending on today.
/// stable_ratio: fraction of objectives that are STABLE (0.0–1.0).
pub fn make_history(days: usize, stable_ratio: f64) -> HashMap<String, DayEntry>;
```

---

## Test File 1: `persistence_integration.rs`

**Goal:** Gaps + regressions for SQLite layer.

| Test | What it verifies |
|------|-----------------|
| `schema_creates_all_tables` | After `initSchema()`, all 4 tables exist |
| `preference_round_trip` | `savePreference("k","v")` → `getPreference("k")` == `"v"` |
| `unknown_preference_returns_none` | `getPreference("missing")` == `None`, no panic |
| `habit_round_trip` | `saveHabit(date, true, 4, None)` → `getHabitHistory(90)` contains entry |
| `habit_upsert` | Second `saveHabit` on same date overwrites, not duplicates |
| `project_round_trip` | `saveProject("X", "TODO")` → `getProjects()` lists it |
| `migration_guard` | `ls_migration_done = "true"` prevents re-running migration |

---

## Test File 2: `calculations_pipeline.rs`

**Goal:** Cross-module correctness on realistic data.

| Test | What it verifies |
|------|-----------------|
| `thirty_days_stats_in_range` | `get_habit_stats` on 30d history: serie ≥ 0, rate ∈ [0,100], no panic |
| `momentum_positive_on_improving_data` | Last 7d better than first 7d → `momentum_trend` > 0 |
| `empty_history_returns_zeros` | All metrics = 0, no panic |
| `eighty_percent_threshold_counts_as_success` | Day with exactly 80% STABLE → counted in success rate |
| `seventy_nine_percent_does_not_count` | Day with 79% STABLE → not counted |
| `serie_breaks_on_missing_day` | Gap in history → serie resets correctly |

---

## Test File 3: `stats_pipeline.rs`

**Goal:** End-to-end `build_stats_payload` correctness + JSON validity.

| Test | What it verifies |
|------|-----------------|
| `weekly_summary_capped_at_7` | 14d history → `days_completed` ≤ 7 |
| `empty_projects_payload_is_valid_json` | `top_projects: []` → `serde_json::to_string` succeeds |
| `stats_payload_json_round_trip` | Serialize → deserialize → fields match original |
| `full_pipeline_consistent` | history + pomodoros → `habit_stats.success_rate` matches standalone `calculate_global_success_rate` |

---

## Test File 4: `commands_integration.rs`

**Goal:** IPC wiring in `lib.rs` via `tauri::test::mock_builder()`.

| Test | What it verifies |
|------|-----------------|
| `pomodoro_initial_state_is_idle` | `get_pomodoro_state` returns phase `Idle` on fresh app |
| `start_then_get_returns_running` | `start_pomodoro` → `get_pomodoro_state` returns `Running` |
| `tick_decrements_remaining_seconds` | 3× `tick_pomodoro` → `remaining_seconds` = initial − 3 |
| `reset_returns_to_idle` | `start_pomodoro` → `reset_pomodoro` → phase `Idle` |
| `get_stats_payload_non_null` | `get_stats_payload` with minimal history → payload not null |
| `invalid_date_returns_none` | `get_habit_stats_command` with `"not-a-date"` → `None`, no crash |

---

## CI Integration

Add to `.github/workflows/tauri-release.yml` before the build step:

```yaml
- name: Run Rust tests
  run: ~/.cargo/bin/cargo test --manifest-path src-tauri/Cargo.toml
```

Target: all 25+ tests pass in < 5s on Linux and Windows.

---

## Rules

- **Isolation:** each test uses its own `TempDir` — no shared filesystem state
- **No network:** all tests run offline
- **No WebView:** `tauri::test::mock_builder()` only, no real Tauri window
- **No `unwrap` in test helpers** — use `expect("context")` for debuggable failures
- **TDD order:** write the failing test first, then minimal implementation to make it pass

---

## Success Criteria

- `cargo test` passes with 25+ tests (31 existing + ~25 new)
- 0 `unwrap` panics in test output
- CI green on both ubuntu-22.04 and windows-latest
- `persistence_integration` covers all 4 tables
- `commands_integration` covers all registered IPC commands in `lib.rs`
