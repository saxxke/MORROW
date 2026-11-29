# Morrow — Code Smell Visualizer

Interactive Git repository analyzer and code-risk hotspot visualizer built with React, TypeScript, Vite, D3, Recharts, Framer Motion, and an Express + TypeScript backend.

## Architecture

- **Frontend (`src/`):** React 18 + TypeScript + Vite 6 (`http://localhost:5173`), proxying `/api/*` to the backend.
- **Backend (`server/`):** Node.js + Express + TypeScript (`http://localhost:3001`), using `git` CLI for commit/churn/bug-fix/contributor history and language-aware static analysis (TypeScript Compiler API for JS/TS/JSX/TSX, Python & C-family parsers).
- **Risk Model:** Normalized 4-signal heuristic score:
  `Risk = 100 * (w_complexity * Complexity + w_churn * Churn + w_bugs * BugFixHistory + w_contributors * ContributorActivity)`
  Default weights: `35% / 25% / 30% / 10%` (auto-normalized as sliders are adjusted).

## Prerequisites

- **Node.js** 18+ (tested with v24)
- **npm** 9+
- **Git** installed and available on `PATH`

## Installation

```bash
npm install
```

Optionally copy `.env.example` to `.env` to customize limits or ports:

```bash
copy .env.example .env
```

## Running Locally

Start both the Vite frontend and Express backend with one command:

```bash
npm run dev
```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001/api/health

## Production Build

```bash
npm run build
```

## API Endpoints

- `GET /api/health` — Backend health check
- `POST /api/scan` — Start a scan (`{ "sourceType": "local" | "github", "target": "..." }`)
- `GET /api/scan/:id/progress` — Poll scan progress
- `GET /api/scan/:id` — Retrieve completed scan result
- `GET /api/scan/:id/report?format=json|md` — Download JSON or Markdown report

## Troubleshooting

- **`git` not found:** Ensure `git --version` works in your terminal/PowerShell.
- **Port 3001 or 5173 already in use:** Update `PORT` in `.env` (and `vite.config.ts` proxy target if changed) or stop the conflicting process.
- **Large repositories:** Scans cap tracked files at `MAX_FILES` (default `1200`), file size at `MAX_FILE_BYTES` (default `512 KB`), and commit history at `MAX_COMMITS` (default `1000`).
- **GitHub clone timeouts:** Public HTTPS repositories are shallow-cloned (`--depth 1`) into a temporary directory and cleaned up automatically after analysis.
