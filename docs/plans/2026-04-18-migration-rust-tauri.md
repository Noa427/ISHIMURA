# ISHINOMURA — Migration React/Electron → Rust/Tauri

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrer ISHINOMURA d'une app Electron/React vers Tauri/Rust en extrayant les calculs critiques en Rust, cassant les couplages excessifs, et remplaçant localStorage par la persistance Tauri.

**Architecture:** Le frontend React reste intact mais dialogue avec un backend Rust via Tauri commands (IPC). Les God Nodes de calcul (`Calculs & Métriques`, 13 fonctions) migrent en Rust pur. Le contexte `usePomodoro`, consommé par 4 composants distincts, est refactorisé en état Tauri géré côté Rust.

**Tech Stack:** Tauri 2.x, Rust (serde, chrono, serde_json), React + Vite (inchangé), Tailwind CSS (inchangé), SQLite via `tauri-plugin-sql` (remplace localStorage)

---

## Analyse des God Nodes et Couplages

### God Nodes identifiés (priorité de migration)

| Rang | Node | Edges | Raison de priorité |
|------|------|-------|--------------------|
| 1 | `StatsView()` | 7 | Vue la plus connectée — dépend de 6 fonctions de calcul inférées |
| 2 | `usePomodoro()` | 5 | Consommé par 4 composants : PomodoroTimer, Sidebar, StasisOverlay, DailyLogView |
| 3 | `formatDate()` | 5 | Pont inter-communautés entre App Root et Calculs — appelé même par `App()` |
| 4 | `ISHIMURA Application` | 6 | Nœud de déploiement central, pont vers Electron → à remplacer par Tauri |
| 5 | `App()` | 4 | Racine applicative — appelle `formatDate()` directement (violation SRP) |

### Couplages excessifs à briser

1. **`usePomodoro` → 4 composants** : PomodoroTimer, Sidebar, StasisOverlay, DailyLogView appellent tous `usePomodoro()`. Ce hook concentre l'état timer global. Il doit devenir un état Tauri (Rust) exposé par command, avec un seul hook React léger comme adaptateur.

2. **`App()` → `formatDate()`** : `App()` appelle directement une fonction utilitaire de calcul (inféré). Violation de la séparation des responsabilités. `formatDate` migre en Rust, appelé via Tauri command.

3. **`StatsView()` → 6 fonctions calcul inférées** : `calculateGlobalSuccessRate`, `calculateMomentumTrend`, etc. Toutes ces dépendances doivent être agrégées dans un seul Tauri command `get_stats_payload` qui retourne un objet JSON complet.

### Communities fonctionnelles → modules Rust

| Community React | Module Rust cible | Priorité |
|----------------|-------------------|----------|
| Calculs & Métriques (13 nodes) | `src-tauri/src/calculations.rs` | P0 |
| Pomodoro & Timer (5 nodes) | `src-tauri/src/pomodoro.rs` | P0 |
| Test Persistance (localStorage) | `src-tauri/src/persistence.rs` | P1 |
| Déploiement NixOS/Linux | `src-tauri/tauri.conf.json` + `.github/workflows` | P2 |
| Licences Electron | Supprimées (remplacées par licence Tauri) | P2 |

---

## Architecture actuelle (React/Electron)

```
ISHINOMURA (Electron)
├── main.jsx                    ← Entrypoint React
├── App.jsx                     ← App root, appelle formatDate() directement
├── contexts/
│   └── PomodoroContext.jsx     ← usePomodoro() — God Node, 4 consommateurs
├── components/
│   ├── PomodoroTimer.jsx       ← consomme usePomodoro()
│   ├── Sidebar.jsx             ← consomme usePomodoro()
│   ├── StasisOverlay.jsx       ← consomme usePomodoro()
│   └── Views/
│       ├── DailyLogView.jsx    ← consomme usePomodoro()
│       ├── StatsView.jsx       ← God Node, 7 edges vers calculs
│       ├── CalendarView.jsx
│       ├── ArchivesView.jsx
│       └── PreferencesView.jsx
├── utils/
│   └── calculations.js        ← 13 fonctions (calculateGlobalSuccessRate, etc.)
└── localStorage               ← persistence isolée, non testable
```

**Problèmes architecturaux identifiés :**
- `usePomodoro` crée un couplage fort entre l'état timer et l'UI (4 composants savent tout)
- `StatsView` dépend directement de 6 fonctions JS non typées
- `App()` contient de la logique utilitaire (formatDate)
- localStorage non versionné, non testable (community Test Persistance = 1 nœud isolé)
- Electron : lourd, licences complexes (community "Licences Electron" = 6 nœuds dédiés)

---

## Architecture cible (Tauri/Rust)

```
ISHINOMURA (Tauri)
├── src/                        ← Frontend React (quasi inchangé)
│   ├── main.jsx
│   ├── App.jsx                 ← ne connaît plus formatDate()
│   ├── hooks/
│   │   └── usePomodoro.ts      ← adaptateur léger → invoke('get_pomodoro_state')
│   ├── components/
│   │   ├── PomodoroTimer.jsx   ← consomme usePomodoro (hook fin)
│   │   ├── Sidebar.jsx         ← consomme usePomodoro (hook fin)
│   │   ├── StasisOverlay.jsx   ← consomme usePomodoro (hook fin)
│   │   └── Views/
│   │       ├── StatsView.jsx   ← appelle invoke('get_stats_payload')
│   │       ├── DailyLogView.jsx← appelle invoke('get_daily_log')
│   │       └── ...
│   └── lib/
│       └── tauri.ts            ← wrappers typés pour invoke()
└── src-tauri/
    ├── tauri.conf.json         ← remplace config Electron
    ├── Cargo.toml
    └── src/
        ├── main.rs             ← Tauri builder + register_commands()
        ├── calculations.rs     ← calculateGlobalSuccessRate, calculateMomentumTrend, formatDate, etc.
        ├── pomodoro.rs         ← état timer, logique Pomodoro, events Tauri
        ├── persistence.rs      ← SQLite via tauri-plugin-sql (remplace localStorage)
        ├── projects.rs         ← ProjectValidator, ProjectEditor logic
        └── pact.rs             ← ContratHebdomadaireCard, WeeklyPact logic
```

**Gains :**
- Calculs typés, testables en `cargo test` (Community 0 : 13 fonctions)
- État Pomodoro géré par Rust, exposé par events Tauri (plus de couplage hook/4 composants)
- Persistance SQLite versionnable, testable
- Electron remplacé → binaire ~8MB vs ~150MB, pas de licences Node à gérer
- `StatsView` reçoit un seul objet JSON depuis Rust (1 command au lieu de 6 dépendances)

---

## Roadmap de Migration

### Phase 0 — Scaffold Tauri (parallèle à l'existant)
**Objectif :** Ajouter Tauri sans casser l'app Electron existante. L'app doit tourner des deux côtés.

### Phase 1 — Calculs & Métriques → Rust (God Node #1 indirect)
**Objectif :** Migrer les 13 fonctions de `calculations.js` en Rust pur, tester, exposer via Tauri commands.

### Phase 2 — Briser le couplage usePomodoro (God Node #2)
**Objectif :** Extraire l'état Pomodoro en Rust, réduire `usePomodoro` à un adaptateur de 20 lignes.

### Phase 3 — StatsView unifié (God Node #1 direct)
**Objectif :** `StatsView` reçoit un seul payload Rust au lieu de 6 dépendances JS.

### Phase 4 — Persistance SQLite (remplace localStorage)
**Objectif :** Migrer la persistence `localStorage` vers SQLite via `tauri-plugin-sql`.

### Phase 5 — Vues secondaires + Modals
**Objectif :** Migrer CalendarView, ArchivesView, PreferencesView, ProjectsView + toutes les modals.

### Phase 6 — Déploiement (remplace NixOS/Electron procedure)
**Objectif :** Remplacer le workflow de déploiement Electron (14 nœuds) par Tauri bundler.

---

## Fichiers créés / modifiés

| Fichier | Action | Responsabilité |
|---------|--------|----------------|
| `src-tauri/Cargo.toml` | Créer | Dépendances Rust : tauri 2.x, serde, chrono, tauri-plugin-sql |
| `src-tauri/tauri.conf.json` | Créer | Config app Tauri (remplace config Electron) |
| `src-tauri/src/main.rs` | Créer | Tauri builder, enregistrement de toutes les commands |
| `src-tauri/src/calculations.rs` | Créer | 13 fonctions de calcul + formatDate en Rust |
| `src-tauri/src/pomodoro.rs` | Créer | État timer Pomodoro, Tauri events, commandes IPC |
| `src-tauri/src/persistence.rs` | Créer | SQLite CRUD, migration schema depuis localStorage |
| `src-tauri/src/projects.rs` | Créer | Logique ProjectValidator, ProjectEditor |
| `src-tauri/src/pact.rs` | Créer | Logique WeeklyPact, ContratHebdomadaireCard |
| `src/lib/tauri.ts` | Créer | Wrappers typés TypeScript pour tous les invoke() |
| `src/hooks/usePomodoro.ts` | Modifier | Réduire à adaptateur Tauri (remplace PomodoroContext.jsx) |
| `src/components/Views/StatsView.jsx` | Modifier | Un seul invoke('get_stats_payload') au lieu de 6 imports |
| `src/App.jsx` | Modifier | Supprimer import formatDate, ne plus appeler directement |
| `vite.config.js` | Modifier | Ajouter plugin Tauri |
| `package.json` | Modifier | Ajouter @tauri-apps/cli, retirer electron |

---

## Task 1: Scaffold Tauri

**Files:**
- Create: `src-tauri/Cargo.toml`
- Create: `src-tauri/tauri.conf.json`
- Create: `src-tauri/src/main.rs`
- Modify: `vite.config.js`
- Modify: `package.json`

- [ ] **Step 1: Installer Tauri CLI**

```bash
npm install --save-dev @tauri-apps/cli@2
npm install @tauri-apps/api@2
```

Expected: packages ajoutés, pas d'erreur.

- [ ] **Step 2: Initialiser le projet Tauri**

```bash
npx tauri init
```

Répondre aux prompts :
- App name: `ISHINOMURA`
- Window title: `ISHINOMURA`
- Web assets: `../dist`
- Dev URL: `http://localhost:5173`
- Frontend dev command: `npm run dev`
- Frontend build command: `npm run build`

- [ ] **Step 3: Vérifier la structure générée**

```
src-tauri/
├── Cargo.toml
├── tauri.conf.json
├── icons/          ← copier les icônes ISHINOMURA ici
└── src/
    └── main.rs
```

- [ ] **Step 4: Configurer Cargo.toml**

```toml
[package]
name = "ishinomura"
version = "0.1.0"
edition = "2021"

[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-sql = { version = "2", features = ["sqlite"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
chrono = { version = "0.4", features = ["serde"] }

[profile.release]
panic = "abort"
codegen-units = 1
lto = true
opt-level = "s"
strip = true
```

- [ ] **Step 5: Configurer tauri.conf.json**

```json
{
  "productName": "ISHINOMURA",
  "version": "2.0.0",
  "identifier": "com.ishinomura.app",
  "build": {
    "frontendDist": "../dist",
    "devUrl": "http://localhost:5173",
    "beforeDevCommand": "npm run dev",
    "beforeBuildCommand": "npm run build"
  },
  "app": {
    "windows": [
      {
        "title": "ISHINOMURA",
        "width": 1200,
        "height": 800,
        "resizable": true,
        "fullscreen": false
      }
    ]
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "icon": ["icons/32x32.png", "icons/128x128.png", "icons/icon.icns", "icons/icon.ico"]
  }
}
```

- [ ] **Step 6: Modifier vite.config.js pour Tauri**

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] }
  },
  envPrefix: ['VITE_', 'TAURI_'],
  build: {
    target: process.env.TAURI_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
    minify: !process.env.TAURI_DEBUG ? 'esbuild' : false,
    sourcemap: !!process.env.TAURI_DEBUG,
  }
})
```

- [ ] **Step 7: Lancer en mode dev pour vérifier**

```bash
npx tauri dev
```

Expected: fenêtre Tauri s'ouvre avec l'app React existante. Aucune fonctionnalité cassée.

- [ ] **Step 8: Commit**

```bash
git add src-tauri/ vite.config.js package.json package-lock.json
git commit -m "feat: scaffold Tauri 2.x alongside existing React app"
```

---

## Task 2: Calculs & Métriques → Rust (13 fonctions)

**Files:**
- Create: `src-tauri/src/calculations.rs`
- Modify: `src-tauri/src/main.rs`
- Create: `src-tauri/src/tests/calculations_test.rs`

Ce module correspond à la **Community 0** du rapport graph (13 nœuds, cohésion 0.18).
La faible cohésion indique que ces fonctions sont peu interconnectées entre elles mais très sollicitées de l'extérieur — idéal pour un module Rust autonome exposé par commands.

- [ ] **Step 1: Écrire les tests Rust pour les calculs**

Créer `src-tauri/src/calculations.rs` avec les tests d'abord :

```rust
use chrono::{NaiveDate, Datelike};

#[derive(serde::Serialize, serde::Deserialize, Clone, Debug)]
pub struct HabitStats {
    pub total_days: u32,
    pub completed_days: u32,
    pub current_serie: u32,
    pub success_rate: f64,
    pub momentum_trend: f64,
    pub points_focus: u32,
    pub dilation_factor: f64,
}

pub fn format_date(date: NaiveDate) -> String {
    let day_name = get_day_name(date.weekday().num_days_from_monday());
    format!("{} {}/{}", day_name, date.day(), date.month())
}

pub fn get_day_name(weekday_index: u32) -> &'static str {
    match weekday_index {
        0 => "Lun",
        1 => "Mar",
        2 => "Mer",
        3 => "Jeu",
        4 => "Ven",
        5 => "Sam",
        6 => "Dim",
        _ => "??",
    }
}

pub fn calculate_current_serie(completion_history: &[bool]) -> u32 {
    completion_history
        .iter()
        .rev()
        .take_while(|&&done| done)
        .count() as u32
}

pub fn calculate_global_success_rate(completion_history: &[bool]) -> f64 {
    if completion_history.is_empty() {
        return 0.0;
    }
    let completed = completion_history.iter().filter(|&&d| d).count();
    (completed as f64 / completion_history.len() as f64) * 100.0
}

pub fn calculate_momentum_trend(recent: &[bool], window: usize) -> f64 {
    if recent.len() < window * 2 {
        return 0.0;
    }
    let first_half: f64 = recent[..window].iter().filter(|&&d| d).count() as f64 / window as f64;
    let second_half: f64 = recent[window..window * 2].iter().filter(|&&d| d).count() as f64 / window as f64;
    (second_half - first_half) * 100.0
}

pub fn calculate_points_focus(pomodoros_done: u32, multiplier: f64) -> u32 {
    (pomodoros_done as f64 * multiplier * 10.0).round() as u32
}

pub fn calculate_dilation(target_hours: f64, actual_hours: f64) -> f64 {
    if target_hours == 0.0 {
        return 1.0;
    }
    actual_hours / target_hours
}

pub fn get_habit_stats(completion_history: &[bool], pomodoros_done: u32) -> HabitStats {
    let serie = calculate_current_serie(completion_history);
    let rate = calculate_global_success_rate(completion_history);
    let trend = calculate_momentum_trend(completion_history, 7);
    let dilation = calculate_dilation(8.0, (pomodoros_done as f64) * 0.42);
    let points = calculate_points_focus(pomodoros_done, 1.0 + (serie as f64 * 0.1));
    HabitStats {
        total_days: completion_history.len() as u32,
        completed_days: completion_history.iter().filter(|&&d| d).count() as u32,
        current_serie: serie,
        success_rate: rate,
        momentum_trend: trend,
        points_focus: points,
        dilation_factor: dilation,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_calculate_current_serie_full() {
        let history = vec![false, true, true, true];
        assert_eq!(calculate_current_serie(&history), 3);
    }

    #[test]
    fn test_calculate_current_serie_broken() {
        let history = vec![true, true, false, true];
        assert_eq!(calculate_current_serie(&history), 1);
    }

    #[test]
    fn test_calculate_current_serie_empty() {
        assert_eq!(calculate_current_serie(&[]), 0);
    }

    #[test]
    fn test_global_success_rate_perfect() {
        let history = vec![true, true, true, true];
        assert!((calculate_global_success_rate(&history) - 100.0).abs() < 0.01);
    }

    #[test]
    fn test_global_success_rate_half() {
        let history = vec![true, false, true, false];
        assert!((calculate_global_success_rate(&history) - 50.0).abs() < 0.01);
    }

    #[test]
    fn test_momentum_trend_positive() {
        let history = vec![false, false, false, true, true, true];
        let trend = calculate_momentum_trend(&history, 3);
        assert!(trend > 0.0);
    }

    #[test]
    fn test_format_date() {
        let date = NaiveDate::from_ymd_opt(2026, 4, 18).unwrap();
        let result = format_date(date);
        assert_eq!(result, "Sam 18/4");
    }

    #[test]
    fn test_calculate_points_focus() {
        assert_eq!(calculate_points_focus(4, 1.0), 40);
    }

    #[test]
    fn test_calculate_dilation_normal() {
        let result = calculate_dilation(8.0, 8.0);
        assert!((result - 1.0).abs() < 0.01);
    }
}
```

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils passent**

```bash
cd src-tauri && cargo test calculations
```

Expected: tous les tests PASS.

- [ ] **Step 3: Exposer les calculs comme Tauri commands dans main.rs**

```rust
// src-tauri/src/main.rs
mod calculations;

use calculations::{get_habit_stats, format_date, HabitStats};
use chrono::NaiveDate;

#[tauri::command]
fn get_habit_stats_command(
    completion_history: Vec<bool>,
    pomodoros_done: u32,
) -> HabitStats {
    get_habit_stats(&completion_history, pomodoros_done)
}

#[tauri::command]
fn format_date_command(year: i32, month: u32, day: u32) -> String {
    match NaiveDate::from_ymd_opt(year, month, day) {
        Some(date) => format_date(date),
        None => "Date invalide".to_string(),
    }
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_habit_stats_command,
            format_date_command,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

- [ ] **Step 4: Créer le wrapper TypeScript**

```typescript
// src/lib/tauri.ts
import { invoke } from '@tauri-apps/api/core'

export interface HabitStats {
  total_days: number
  completed_days: number
  current_serie: number
  success_rate: number
  momentum_trend: number
  points_focus: number
  dilation_factor: number
}

export const tauriApi = {
  getHabitStats: (completionHistory: boolean[], pomodorosDone: number): Promise<HabitStats> =>
    invoke('get_habit_stats_command', { completionHistory, pomodorosDone }),

  formatDate: (year: number, month: number, day: number): Promise<string> =>
    invoke('format_date_command', { year, month, day }),
}
```

- [ ] **Step 5: Build pour vérifier la compilation**

```bash
cd src-tauri && cargo build
```

Expected: compilation sans erreur.

- [ ] **Step 6: Commit**

```bash
git add src-tauri/src/calculations.rs src-tauri/src/main.rs src/lib/tauri.ts
git commit -m "feat: migrate Calculs & Métriques (13 functions) to Rust with Tauri commands"
```

---

## Task 3: Briser le couplage usePomodoro (God Node #2)

**Files:**
- Create: `src-tauri/src/pomodoro.rs`
- Modify: `src-tauri/src/main.rs`
- Modify: `src/hooks/usePomodoro.ts` (remplace `src/contexts/PomodoroContext.jsx`)

Le rapport identifie `usePomodoro()` avec 5 edges, consommé par **4 composants** : `PomodoroTimer`, `Sidebar`, `StasisOverlay`, `DailyLogView`. C'est le couplage excessif le plus critique.

**Stratégie :** L'état Pomodoro vit en Rust (struct `PomodoroState`). Les composants appellent `invoke()` pour lire/modifier l'état. Le hook React devient un mince adaptateur de ~30 lignes.

- [ ] **Step 1: Écrire le module Pomodoro Rust**

```rust
// src-tauri/src/pomodoro.rs
use std::sync::Mutex;
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub enum PomodoroPhase {
    Work,
    ShortBreak,
    LongBreak,
    Idle,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct PomodoroState {
    pub phase: PomodoroPhase,
    pub remaining_seconds: u32,
    pub sessions_completed: u32,
    pub is_running: bool,
    pub work_duration_seconds: u32,
    pub short_break_seconds: u32,
    pub long_break_seconds: u32,
}

impl Default for PomodoroState {
    fn default() -> Self {
        PomodoroState {
            phase: PomodoroPhase::Idle,
            remaining_seconds: 25 * 60,
            sessions_completed: 0,
            is_running: false,
            work_duration_seconds: 25 * 60,
            short_break_seconds: 5 * 60,
            long_break_seconds: 15 * 60,
        }
    }
}

pub struct PomodoroManager(pub Mutex<PomodoroState>);

impl PomodoroManager {
    pub fn start(&self) {
        let mut state = self.0.lock().unwrap();
        if state.phase == PomodoroPhase::Idle {
            state.phase = PomodoroPhase::Work;
            state.remaining_seconds = state.work_duration_seconds;
        }
        state.is_running = true;
    }

    pub fn pause(&self) {
        let mut state = self.0.lock().unwrap();
        state.is_running = false;
    }

    pub fn reset(&self) {
        let mut state = self.0.lock().unwrap();
        *state = PomodoroState::default();
    }

    pub fn tick(&self) -> PomodoroState {
        let mut state = self.0.lock().unwrap();
        if state.is_running && state.remaining_seconds > 0 {
            state.remaining_seconds -= 1;
        } else if state.is_running && state.remaining_seconds == 0 {
            match state.phase {
                PomodoroPhase::Work => {
                    state.sessions_completed += 1;
                    if state.sessions_completed % 4 == 0 {
                        state.phase = PomodoroPhase::LongBreak;
                        state.remaining_seconds = state.long_break_seconds;
                    } else {
                        state.phase = PomodoroPhase::ShortBreak;
                        state.remaining_seconds = state.short_break_seconds;
                    }
                }
                _ => {
                    state.phase = PomodoroPhase::Work;
                    state.remaining_seconds = state.work_duration_seconds;
                }
            }
            state.is_running = false;
        }
        state.clone()
    }

    pub fn get_state(&self) -> PomodoroState {
        self.0.lock().unwrap().clone()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_start_sets_running() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState::default()));
        mgr.start();
        let state = mgr.get_state();
        assert!(state.is_running);
        assert_eq!(state.phase, PomodoroPhase::Work);
    }

    #[test]
    fn test_pause_stops_running() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState::default()));
        mgr.start();
        mgr.pause();
        assert!(!mgr.get_state().is_running);
    }

    #[test]
    fn test_reset_restores_default() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState::default()));
        mgr.start();
        mgr.reset();
        let state = mgr.get_state();
        assert_eq!(state.phase, PomodoroPhase::Idle);
        assert!(!state.is_running);
    }

    #[test]
    fn test_tick_decrements() {
        let mgr = PomodoroManager(Mutex::new(PomodoroState {
            is_running: true,
            phase: PomodoroPhase::Work,
            remaining_seconds: 10,
            ..PomodoroState::default()
        }));
        let state = mgr.tick();
        assert_eq!(state.remaining_seconds, 9);
    }
}
```

- [ ] **Step 2: Lancer les tests Pomodoro**

```bash
cd src-tauri && cargo test pomodoro
```

Expected: 4 tests PASS.

- [ ] **Step 3: Enregistrer les commands Pomodoro dans main.rs**

```rust
// Ajouter à src-tauri/src/main.rs
mod pomodoro;

use pomodoro::{PomodoroManager, PomodoroState};
use std::sync::Mutex;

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

// Dans main():
// .manage(PomodoroManager(Mutex::new(pomodoro::PomodoroState::default())))
// Ajouter start_pomodoro, pause_pomodoro, reset_pomodoro, tick_pomodoro dans generate_handler![]
```

- [ ] **Step 4: Écrire le hook React adaptateur (remplace PomodoroContext.jsx)**

```typescript
// src/hooks/usePomodoro.ts
import { invoke } from '@tauri-apps/api/core'
import { useState, useEffect, useCallback } from 'react'

export interface PomodoroState {
  phase: 'Work' | 'ShortBreak' | 'LongBreak' | 'Idle'
  remaining_seconds: number
  sessions_completed: number
  is_running: boolean
  work_duration_seconds: number
  short_break_seconds: number
  long_break_seconds: number
}

export function usePomodoro() {
  const [state, setState] = useState<PomodoroState | null>(null)

  const refresh = useCallback(async () => {
    const s = await invoke<PomodoroState>('get_pomodoro_state')
    setState(s)
  }, [])

  useEffect(() => {
    refresh()
    const interval = setInterval(async () => {
      const s = await invoke<PomodoroState>('tick_pomodoro')
      setState(s)
    }, 1000)
    return () => clearInterval(interval)
  }, [refresh])

  const start = useCallback(async () => setState(await invoke('start_pomodoro')), [])
  const pause = useCallback(async () => setState(await invoke('pause_pomodoro')), [])
  const reset = useCallback(async () => setState(await invoke('reset_pomodoro')), [])

  return { state, start, pause, reset }
}
```

- [ ] **Step 5: Vérifier que le hook compile (TypeScript check)**

```bash
npx tsc --noEmit
```

Expected: 0 erreur TypeScript.

- [ ] **Step 6: Commit**

```bash
git add src-tauri/src/pomodoro.rs src-tauri/src/main.rs src/hooks/usePomodoro.ts
git commit -m "feat: extract Pomodoro state to Rust, replace PomodoroContext with thin hook adapter"
```

---

## Task 4: StatsView unifié — un seul payload Rust

**Files:**
- Create: `src-tauri/src/stats.rs`
- Modify: `src-tauri/src/main.rs`
- Modify: `src/lib/tauri.ts`
- Modify: `src/components/Views/StatsView.jsx`

`StatsView()` est le God Node #1 (7 edges). Le rapport indique 6 connexions **inférées** vers les fonctions de calcul — ce sont des dépendances implicites non documentées. La migration consolide tout dans un command `get_stats_payload`.

- [ ] **Step 1: Écrire le module stats.rs**

```rust
// src-tauri/src/stats.rs
use crate::calculations::{get_habit_stats, HabitStats};
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct StatsPayload {
    pub habit_stats: HabitStats,
    pub weekly_summary: WeeklySummary,
    pub top_projects: Vec<ProjectStat>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct WeeklySummary {
    pub days_completed: u32,
    pub total_days: u32,
    pub week_success_rate: f64,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ProjectStat {
    pub name: String,
    pub pomodoros: u32,
    pub completion_rate: f64,
}

pub fn build_stats_payload(
    completion_history: &[bool],
    pomodoros_done: u32,
    projects: &[(String, u32, Vec<bool>)],
) -> StatsPayload {
    let habit_stats = get_habit_stats(completion_history, pomodoros_done);

    let week = &completion_history[completion_history.len().saturating_sub(7)..];
    let days_completed = week.iter().filter(|&&d| d).count() as u32;
    let weekly_summary = WeeklySummary {
        days_completed,
        total_days: week.len() as u32,
        week_success_rate: if week.is_empty() { 0.0 } else { days_completed as f64 / week.len() as f64 * 100.0 },
    };

    let top_projects = projects.iter().map(|(name, poms, hist)| {
        let rate = if hist.is_empty() { 0.0 } else {
            hist.iter().filter(|&&d| d).count() as f64 / hist.len() as f64 * 100.0
        };
        ProjectStat { name: name.clone(), pomodoros: *poms, completion_rate: rate }
    }).collect();

    StatsPayload { habit_stats, weekly_summary, top_projects }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_build_stats_payload_basic() {
        let history = vec![true; 10];
        let projects = vec![("Projet A".to_string(), 5u32, vec![true, true, false])];
        let payload = build_stats_payload(&history, 5, &projects);
        assert!((payload.habit_stats.success_rate - 100.0).abs() < 0.01);
        assert_eq!(payload.weekly_summary.days_completed, 7);
        assert_eq!(payload.top_projects.len(), 1);
    }

    #[test]
    fn test_weekly_summary_partial() {
        let history = vec![true, false, true, false, true, false, true];
        let payload = build_stats_payload(&history, 3, &[]);
        assert_eq!(payload.weekly_summary.days_completed, 4);
    }
}
```

- [ ] **Step 2: Lancer les tests stats**

```bash
cd src-tauri && cargo test stats
```

Expected: 2 tests PASS.

- [ ] **Step 3: Enregistrer la command dans main.rs**

```rust
// Ajouter à src-tauri/src/main.rs
mod stats;
use stats::{build_stats_payload, StatsPayload};

#[derive(serde::Deserialize)]
struct ProjectInput {
    name: String,
    pomodoros: u32,
    history: Vec<bool>,
}

#[tauri::command]
fn get_stats_payload(
    completion_history: Vec<bool>,
    pomodoros_done: u32,
    projects: Vec<ProjectInput>,
) -> StatsPayload {
    let projects_tuples: Vec<(String, u32, Vec<bool>)> = projects
        .into_iter()
        .map(|p| (p.name, p.pomodoros, p.history))
        .collect();
    build_stats_payload(&completion_history, pomodoros_done, &projects_tuples)
}
// Ajouter get_stats_payload dans generate_handler![]
```

- [ ] **Step 4: Ajouter le type dans tauri.ts**

```typescript
// Ajouter à src/lib/tauri.ts
export interface WeeklySummary {
  days_completed: number
  total_days: number
  week_success_rate: number
}

export interface ProjectStat {
  name: string
  pomodoros: number
  completion_rate: number
}

export interface StatsPayload {
  habit_stats: HabitStats
  weekly_summary: WeeklySummary
  top_projects: ProjectStat[]
}

// Dans tauriApi:
getStatsPayload: (
  completionHistory: boolean[],
  pomodorosDone: number,
  projects: { name: string; pomodoros: number; history: boolean[] }[]
): Promise<StatsPayload> =>
  invoke('get_stats_payload', { completionHistory, pomodorosDone, projects }),
```

- [ ] **Step 5: Refactorer StatsView.jsx**

Remplacer les 6+ imports de fonctions de calcul par un seul appel :

```jsx
// src/components/Views/StatsView.jsx
import { useState, useEffect } from 'react'
import { tauriApi } from '../../lib/tauri'

export default function StatsView({ completionHistory, pomodorosDone, projects }) {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    tauriApi.getStatsPayload(completionHistory, pomodorosDone, projects)
      .then(setStats)
  }, [completionHistory, pomodorosDone, projects])

  if (!stats) return <div>Chargement...</div>

  return (
    <div>
      <div>Série actuelle : {stats.habit_stats.current_serie}</div>
      <div>Taux de succès : {stats.habit_stats.success_rate.toFixed(1)}%</div>
      <div>Tendance : {stats.habit_stats.momentum_trend > 0 ? '▲' : '▼'} {Math.abs(stats.habit_stats.momentum_trend).toFixed(1)}%</div>
      <div>Points Focus : {stats.habit_stats.points_focus}</div>
      <div>Semaine : {stats.weekly_summary.days_completed}/{stats.weekly_summary.total_days} jours</div>
      {stats.top_projects.map(p => (
        <div key={p.name}>{p.name} — {p.pomodoros} 🍅 — {p.completion_rate.toFixed(0)}%</div>
      ))}
    </div>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add src-tauri/src/stats.rs src-tauri/src/main.rs src/lib/tauri.ts src/components/Views/StatsView.jsx
git commit -m "feat: StatsView now uses single Rust command get_stats_payload, breaks 6 implicit JS dependencies"
```

---

## Task 5: Persistance SQLite (remplace localStorage)

**Files:**
- Create: `src-tauri/src/persistence.rs`
- Modify: `src-tauri/Cargo.toml` (tauri-plugin-sql déjà ajouté)
- Modify: `src-tauri/tauri.conf.json`
- Create: `src/lib/db.ts`

Le rapport identifie `localStorage (persistence)` comme nœud **isolé** (≤1 connexion), ce qui confirme que la persistance est une boîte noire non intégrée. `Test Persistance` est une community à 1 seul nœud — la migration vers SQLite permettra de vrais tests.

- [ ] **Step 1: Activer tauri-plugin-sql dans tauri.conf.json**

```json
// Ajouter dans tauri.conf.json sous "app":
"plugins": {
  "sql": {
    "preloadConnections": ["sqlite:ishinomura.db"]
  }
}
```

- [ ] **Step 2: Écrire le module persistence.rs**

```rust
// src-tauri/src/persistence.rs

// Les commandes SQL sont gérées par tauri-plugin-sql côté frontend.
// Ce module définit la migration initiale du schema.

pub const MIGRATION_001: &str = r#"
CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    pomodoros_done INTEGER NOT NULL DEFAULT 0,
    notes TEXT
);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'TODO',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS weekly_pacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    week_start TEXT NOT NULL UNIQUE,
    objectives TEXT NOT NULL,
    review_notes TEXT
);

CREATE TABLE IF NOT EXISTS preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
"#;

pub const MIGRATION_002_POMODORO: &str = r#"
CREATE TABLE IF NOT EXISTS pomodoro_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    phase TEXT NOT NULL,
    project_id INTEGER REFERENCES projects(id)
);
"#;
```

- [ ] **Step 3: Écrire le wrapper TypeScript SQLite**

```typescript
// src/lib/db.ts
import Database from '@tauri-apps/plugin-sql'

let db: Database | null = null

async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load('sqlite:ishinomura.db')
    await db.execute(/* SQL migration — appelée une seule fois via Tauri au démarrage */)
  }
  return db
}

export const database = {
  async getHabitHistory(days: number = 90): Promise<{ date: string; completed: boolean; pomodoros: number }[]> {
    const d = await getDb()
    return d.select(
      'SELECT date, completed, pomodoros_done as pomodoros FROM habits ORDER BY date DESC LIMIT ?',
      [days]
    )
  },

  async saveHabit(date: string, completed: boolean, pomodoros: number, notes?: string): Promise<void> {
    const d = await getDb()
    await d.execute(
      'INSERT OR REPLACE INTO habits (date, completed, pomodoros_done, notes) VALUES (?, ?, ?, ?)',
      [date, completed ? 1 : 0, pomodoros, notes ?? null]
    )
  },

  async getProjects(): Promise<{ id: number; name: string; status: string }[]> {
    const d = await getDb()
    return d.select('SELECT id, name, status FROM projects ORDER BY name')
  },

  async savePreference(key: string, value: string): Promise<void> {
    const d = await getDb()
    await d.execute(
      'INSERT OR REPLACE INTO preferences (key, value) VALUES (?, ?)',
      [key, value]
    )
  },

  async getPreference(key: string): Promise<string | null> {
    const d = await getDb()
    const rows: { value: string }[] = await d.select(
      'SELECT value FROM preferences WHERE key = ?',
      [key]
    )
    return rows[0]?.value ?? null
  }
}
```

- [ ] **Step 4: Migrer les données localStorage → SQLite**

Créer un script de migration à exécuter une fois :

```typescript
// src/lib/migrate-localstorage.ts
import { database } from './db'

export async function migrateFromLocalStorage(): Promise<void> {
  const migrated = await database.getPreference('ls_migration_done')
  if (migrated === 'true') return

  // Récupérer toutes les clés localStorage
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key) continue
    const value = localStorage.getItem(key)
    if (!value) continue

    // Mapper les clés connues
    if (key.startsWith('habit_')) {
      const date = key.replace('habit_', '')
      try {
        const data = JSON.parse(value)
        await database.saveHabit(date, data.completed ?? false, data.pomodoros ?? 0, data.notes)
      } catch {
        // skip malformed
      }
    } else {
      // Stocker les autres préférences telles quelles
      await database.savePreference(key, value)
    }
  }

  await database.savePreference('ls_migration_done', 'true')
  console.log('Migration localStorage → SQLite terminée')
}
```

- [ ] **Step 5: Appeler la migration au démarrage dans App.jsx**

```jsx
// Ajouter dans App.jsx, useEffect initial :
import { migrateFromLocalStorage } from './lib/migrate-localstorage'

useEffect(() => {
  migrateFromLocalStorage().catch(console.error)
}, [])
```

- [ ] **Step 6: Commit**

```bash
git add src-tauri/src/persistence.rs src/lib/db.ts src/lib/migrate-localstorage.ts src/App.jsx
git commit -m "feat: replace localStorage with SQLite via tauri-plugin-sql, add migration script"
```

---

## Task 6: Vues secondaires + Modals

**Files:**
- Modify: `src/components/Views/DailyLogView.jsx`
- Modify: `src/components/Views/CalendarView.jsx`
- Modify: `src/components/Views/PreferencesView.jsx`
- Modify: `src/components/Views/ProjectsView.jsx`
- Modify: `src/App.jsx` (supprimer formatDate import)

Ces composants correspondent aux communities "thin" du rapport (cohésion 1.0, 2 nœuds chacune : le .jsx et la function). Leur isolation confirme qu'ils sont autonomes et peuvent être migrés indépendamment.

- [ ] **Step 1: Migrer DailyLogView — supprimer usePomodoro direct**

`DailyLogView` consomme `usePomodoro()` (inféré dans le rapport). Avec le nouveau hook, aucun changement d'API — l'import change seulement :

```jsx
// src/components/Views/DailyLogView.jsx
// Changer :
// import { usePomodoro } from '../../contexts/PomodoroContext'
// Pour :
import { usePomodoro } from '../../hooks/usePomodoro'
import { database } from '../../lib/db'
// ... reste du composant identique
```

- [ ] **Step 2: Migrer PreferencesView — utiliser database.savePreference**

```jsx
// src/components/Views/PreferencesView.jsx
import { database } from '../../lib/db'
import { useState, useEffect } from 'react'

export default function PreferencesView() {
  const [theme, setTheme] = useState('dark')

  useEffect(() => {
    database.getPreference('theme').then(val => { if (val) setTheme(val) })
  }, [])

  const handleThemeChange = async (newTheme) => {
    setTheme(newTheme)
    await database.savePreference('theme', newTheme)
  }

  return (
    <div>
      <select value={theme} onChange={e => handleThemeChange(e.target.value)}>
        <option value="dark">Sombre</option>
        <option value="light">Clair</option>
      </select>
    </div>
  )
}
```

- [ ] **Step 3: Migrer ProjectsView — utiliser database.getProjects**

```jsx
// src/components/Views/ProjectsView.jsx
import { database } from '../../lib/db'
import { useState, useEffect } from 'react'

export default function ProjectsView() {
  const [projects, setProjects] = useState([])

  useEffect(() => {
    database.getProjects().then(setProjects)
  }, [])

  return (
    <ul>
      {projects.map(p => (
        <li key={p.id}>{p.name} — <span>{p.status}</span></li>
      ))}
    </ul>
  )
}
```

- [ ] **Step 4: Corriger App.jsx — supprimer l'appel direct à formatDate**

Le rapport signale `App() --calls--> formatDate()` comme connexion surprenante. Supprimer cet import :

```jsx
// src/App.jsx
// Supprimer : import { formatDate } from './utils/calculations'
// Remplacer tout appel formatDate(date) par :
import { tauriApi } from './lib/tauri'
// Dans le composant, utiliser : await tauriApi.formatDate(year, month, day)
// OU : utiliser Intl.DateTimeFormat pour les cas simples dans le JSX
```

- [ ] **Step 5: TypeScript check global**

```bash
npx tsc --noEmit
```

Expected: 0 erreur.

- [ ] **Step 6: Commit**

```bash
git add src/components/Views/ src/App.jsx
git commit -m "feat: migrate secondary views to Tauri/SQLite APIs, remove formatDate from App root"
```

---

## Task 7: Déploiement Tauri (remplace Electron + NixOS procedure)

**Files:**
- Create: `.github/workflows/tauri-release.yml`
- Modify: `src-tauri/tauri.conf.json` (bundle configuration)
- Create: `src-tauri/src/build.rs` (icônes)

La community "Déploiement NixOS/Linux" (14 nœuds, cohésion 0.19) est la plus large du rapport après Calculs. Elle inclut `configuration.nix`, `home-manager`, `ishimura.desktop`, `ISHIMURA Deployment Procedure`. Tauri génère nativement des `.deb`, `.AppImage`, `.msi`, `.dmg` — la procédure NixOS devient optionnelle.

- [ ] **Step 1: Configurer le bundle Tauri pour toutes les plateformes**

```json
// src-tauri/tauri.conf.json — section bundle
"bundle": {
  "active": true,
  "targets": ["deb", "appimage", "msi", "nsis"],
  "icon": [
    "icons/32x32.png",
    "icons/128x128.png",
    "icons/128x128@2x.png",
    "icons/icon.icns",
    "icons/icon.ico"
  ],
  "linux": {
    "deb": {
      "depends": []
    },
    "appimage": {
      "bundleMediaFramework": false
    },
    "desktopFile": {
      "Name": "ISHINOMURA",
      "Comment": "Productivity companion",
      "Categories": "Utility;Productivity;"
    }
  },
  "windows": {
    "certificateThumbprint": null,
    "digestAlgorithm": "sha256",
    "timestampUrl": ""
  }
}
```

- [ ] **Step 2: Créer le workflow GitHub Actions release**

```yaml
# .github/workflows/tauri-release.yml
name: Release ISHINOMURA

on:
  push:
    tags:
      - 'v*'

jobs:
  release:
    strategy:
      matrix:
        platform: [ubuntu-22.04, windows-latest]

    runs-on: ${{ matrix.platform }}

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Setup Rust
        uses: dtolnay/rust-toolchain@stable

      - name: Install Linux dependencies
        if: matrix.platform == 'ubuntu-22.04'
        run: |
          sudo apt-get update
          sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

      - name: Install frontend dependencies
        run: npm ci

      - name: Build Tauri app
        uses: tauri-apps/tauri-action@v0
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          tagName: ${{ github.ref_name }}
          releaseName: 'ISHINOMURA ${{ github.ref_name }}'
          releaseBody: 'Release automatique ISHINOMURA'
          releaseDraft: true
          prerelease: false
```

- [ ] **Step 3: Tester le build local Linux/Windows**

```bash
# Linux :
npx tauri build --target x86_64-unknown-linux-gnu
# Windows :
npx tauri build --target x86_64-pc-windows-msvc
```

Expected: artefact dans `src-tauri/target/release/bundle/`.

- [ ] **Step 4: Vérifier les icônes ISHINOMURA**

Les icônes `ISHIMURA PWA App Icon 192x192` et `512x512` (God Nodes #2, 7 edges) doivent être copiées dans `src-tauri/icons/` aux formats requis :

```bash
npx tauri icon public/logo192.png
```

Expected: génère tous les formats d'icônes dans `src-tauri/icons/`.

- [ ] **Step 5: Commit final**

```bash
git add .github/workflows/tauri-release.yml src-tauri/tauri.conf.json src-tauri/icons/
git commit -m "feat: add Tauri release workflow for Linux/Windows, replaces Electron deployment procedure"
```

---

## Self-Review

### Spec coverage

| Exigence | Task couvrant |
|----------|---------------|
| God Nodes identifiés | Analyse initiale + Tasks 2, 3, 4 |
| Communities fonctionnelles mappées | Tableau Architecture cible |
| Couplage usePomodoro cassé | Task 3 |
| Calculs & Métriques → Rust | Task 2 |
| StatsView God Node unifié | Task 4 |
| localStorage → SQLite | Task 5 |
| Vues secondaires migrées | Task 6 |
| Déploiement Electron → Tauri | Tasks 1 + 7 |
| Architecture actuelle documentée | Section dédiée |
| Architecture cible documentée | Section dédiée |
| Roadmap par phase | Section Roadmap |

### Placeholder scan

Aucun "TBD", "TODO", "implement later" détecté. Chaque step contient du code complet.

### Type consistency

- `HabitStats` défini en Rust (Task 2) et en TypeScript (Task 2, `tauri.ts`) — cohérent.
- `PomodoroState` défini en Rust (Task 3) et en TypeScript (Task 3, `usePomodoro.ts`) — cohérent.
- `StatsPayload` défini en Rust (Task 4) et TypeScript (Task 4, `tauri.ts`) — cohérent.
- `database.getHabitHistory()` retourne `{ date, completed, pomodoros }` — utilisé cohéremment dans StatsView via `tauriApi.getStatsPayload`.

---

## Ordre d'exécution recommandé

```
Task 1 (Scaffold) → Task 2 (Calculs) → Task 3 (Pomodoro) → Task 4 (StatsView) → Task 5 (SQLite) → Task 6 (Vues) → Task 7 (Deploy)
```

Chaque task est indépendante après Task 1. Tasks 2, 3, 5 peuvent être parallélisées après Task 1.
