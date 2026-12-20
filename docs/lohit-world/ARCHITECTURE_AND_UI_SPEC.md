# Lohit World — Architecture & UI Specification

## 1. Visual Design System
- **Reference:** `docs/reference/concept-sheet-dark-red.png`
- **Aesthetic:** Editorial athletic precision — deep obsidian matte surfaces (`#070709`, `#0d0d11`, `#131319`), 1px hairline borders, restrained crimson illumination (`#dc2626` / `#ef4444`), tabular monospace metrics, and spacious typography. Zero loud gradients or gimmicky neon clutter.
- **Dual Theme:** Built-in header toggle between **Crimson** (Obsidian & Crimson) and **Noir** (pure black & white).
- **Isolation:** Every class uses `.lw-` prefix and all variables live on `.lw-root`.

## 2. Five-Tier Drill-Down
- **Level 0 — Nutrition Tracker:** Untouched host app + `<LohitWorldPortalButton />`.
- **Level 1 — Lohit World Hub (`/workout`):** Hero focus card, weekly telemetry strip (sRPE, Split ACWR, sessions, burn), 8 Modality Worlds bento grid, interactive Mini Body Atlas, Goal Blueprints.
- **Level 2 — Modality World (`/workout/modality/:slug`):** Dedicated pages for Gym, Calisthenics, Core & Abs, Running (with VDOT pace calculator), HIIT & Hybrid, Zumba & Dance, Yoga & Pilates, Mobility & FRC.
- **Level 3 — Body Atlas (`/workout/anatomy/:region`):** Front/Back SVG anatomy drilling from 7 macro regions to 19 sub-muscles (including Legs → Lower Back posterior-chain link) with weekly direct/indirect set progress.
- **Level 4 — Exercise Catalog (`/workout/exercises`):** Multi-facet filtering by modality, region, sub-muscle, equipment, difficulty, and force.
- **Level 5 — 3D Execution Studio (`/workout/exercise/:id`):** Desktop 60/40 split (fixed 3D stage left, scrollable 9-part playbook right); mobile sticky 42% top 3D canvas + scrollable sheet. Clickable timeline step markers sync directly with 3D pose/animation. Inline **Trainer Edit** toggle.

## 3. Sports Science & Sync
- **ACSM Net Burn (2024 Adult Compendium METs):** `((MET - 1) * 3.5 * weightKg / 200) * durationMin`.
- **Energy Compensation:** Displays Gross, Net, and 72% Compensated Effective kcal.
- **Load Monitoring:** Foster Session-RPE (`RPE 0–10 * durationMin = AU`), Training Monotony, Training Strain, and Split ACWR (Strength/Calisthenics vs Cardio/Running/Dance).
- **Nutrition Sync Modes:** `Adaptive Fixed TDEE` (default), `Sedentary + 72% Net Burn`, `Training-Day Carb Periodization`.
