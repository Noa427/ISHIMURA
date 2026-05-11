# ISHIMURA

Application desktop de suivi de discipline personnelle, construite avec **React + Tauri 2** (backend Rust). Interface HUD cyberpunk pour gérer ses habitudes, projets, sessions Pomodoro et métriques de progression.

---

## Lancement en mode développement

### Prérequis

- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://www.rust-lang.org/tools/install) + `cargo`
- [Tauri CLI](https://tauri.app/v2/guides/getting-started/prerequisites/)

### Installation

```bash
npm install
```

### Démarrage

**Mode web uniquement (Vite)**

```bash
npm run dev
```

**Mode desktop complet (Tauri + Rust)**

```bash
npm run tauri:dev
```

> Le mode Tauri compile le backend Rust au premier lancement — prévoir ~1–2 min. Les suivants sont plus rapides grâce au cache `cargo`.

### Build de production

```bash
npm run tauri:build
```

Génère les binaires dans `release/` (`.exe` portable sur Windows, `.deb` / `.AppImage` sur Linux).

---

## Arborescence & Logique

```
ISHIMURA/
├── src/                        # Frontend React
│   ├── main.jsx                # Point d'entrée React
│   ├── App.jsx                 # Routeur de vues + état global
│   ├── index.css               # Styles globaux (thème HUD)
│   │
│   ├── components/
│   │   ├── Views/              # Vues principales de l'application
│   │   │   ├── DashboardView   # Tableau de bord du jour
│   │   │   ├── DailyLogView    # Journal quotidien d'habitudes
│   │   │   ├── CalendarView    # Visualisation calendrier
│   │   │   ├── StatsView       # Statistiques & métriques
│   │   │   ├── JournalView     # Journal libre
│   │   │   ├── ProjectsView    # Liste des projets
│   │   │   ├── ProjectEditor   # Édition d'un projet
│   │   │   └── PreferencesView # Paramètres utilisateur
│   │   │
│   │   ├── Modals/             # Fenêtres modales (alert, confirm, slot, pacte...)
│   │   ├── Common/             # Composants partagés (UncontrolledInput...)
│   │   ├── Sidebar.jsx         # Navigation latérale
│   │   ├── SystemHeader.jsx    # En-tête système (date, statut)
│   │   ├── PomodoroTimer.jsx   # Affichage du timer Pomodoro
│   │   ├── StasisOverlay.jsx   # Overlay de pause / stase
│   │   ├── WeeklyPactCard.jsx  # Carte du pacte hebdomadaire
│   │   └── ProjectValidator.jsx
│   │
│   ├── contexts/
│   │   └── PomodoroContext.jsx # Provider React du Pomodoro (délègue à Tauri IPC)
│   │
│   ├── hooks/
│   │   ├── usePomodoro.ts      # Adaptateur IPC Tauri pour le timer
│   │   ├── useGameMechanics.js # Logique de gamification (points, séries...)
│   │   └── useReminders.js     # Système de rappels
│   │
│   ├── lib/
│   │   ├── db.ts               # Abstraction SQLite via tauri-plugin-sql
│   │   ├── tauri.ts            # Helpers d'invocation IPC
│   │   └── migrate-localstorage.ts  # Migration one-shot localStorage → SQLite
│   │
│   └── utils/
│       └── calculations.js     # Fonctions utilitaires JS (wrappers côté web)
│
├── src-tauri/                  # Backend Rust (Tauri)
│   ├── src/
│   │   ├── main.rs             # Point d'entrée Tauri
│   │   ├── lib.rs              # Exposition des commandes IPC
│   │   ├── calculations.rs     # Métriques : séries, taux de succès, momentum...
│   │   ├── pomodoro.rs         # Gestion d'état du timer Pomodoro
│   │   ├── stats.rs            # Agrégation des statistiques (payload unifié)
│   │   └── persistence.rs      # Accès SQLite
│   │
│   ├── tests/                  # Tests d'intégration Rust
│   │   ├── calculations_pipeline.rs
│   │   ├── persistence_integration.rs
│   │   └── helpers.rs
│   │
│   ├── capabilities/           # Permissions Tauri (ACL)
│   │   └── default.json
│   └── tauri.conf.json         # Configuration Tauri
│
├── deploy/                     # Fichiers de déploiement par plateforme
│   └── linux/
│       ├── shell.nix           # Environnement Nix reproductible
│       └── ishinomura.desktop  # Entrée desktop freedesktop.org
│
├── docs/                       # Documentation technique
│   ├── deployment.md
│   ├── plans/                  # Plans d'implémentation
│   └── specs/                  # Spécifications fonctionnelles
│
├── public/                     # Assets statiques (icônes PWA...)
├── dist/                       # Build frontend (généré)
├── release/                    # Binaires desktop (générés)
├── index.html                  # Shell HTML
├── vite.config.js              # Config Vite (modes web & Tauri)
├── tailwind.config.js          # Thème Tailwind (couleurs HUD)
├── CHANGELOG.md
└── package.json
```

### Comment le code s'articule

**Frontend (React + Vite + Tailwind)**  
`App.jsx` gère la navigation entre les vues et centralise l'état applicatif (historique des habitudes, projets, pacte hebdomadaire). Chaque vue de `components/Views/` est indépendante et reçoit ses données via props. Les modales sont orchestrées depuis `App.jsx`. Le thème visuel cyberpunk est défini dans `tailwind.config.js` et `index.css`.

**Backend (Rust + Tauri)**  
Toute la logique de calcul — séries consécutives, taux de réussite global, momentum, points — est implémentée en Rust dans `src-tauri/src/`. Le frontend l'invoque via des commandes IPC Tauri (ex : `invoke('get_stats_payload')`). La persistance utilise SQLite via `tauri-plugin-sql` ; une migration automatique one-shot récupère les données de l'ancien `localStorage` Electron au premier lancement.

**Pomodoro**  
L'état du timer vit côté Rust (`pomodoro.rs`) et est exposé via IPC. Le hook `usePomodoro.ts` fait le pont côté React. Plusieurs composants (`Sidebar`, `DailyLogView`, `StasisOverlay`, `PomodoroTimer`) consomment ce hook pour afficher ou contrôler le timer.

**Données**  
La base SQLite est gérée par `src/lib/db.ts`. Les fonctions de calcul attendent un `HashMap<String, DayEntry>` (historique indexé par date ISO) que le frontend construit depuis la base et passe aux commandes Rust.
