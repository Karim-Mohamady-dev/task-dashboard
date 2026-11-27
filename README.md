# Taskflow — Task Dashboard

An original rebuild (all code written from scratch) of a task management
dashboard, inspired by a Code & Chill Facebook reel titled "Task Dashboard
Animation". No source code from any original was copied — the layout, data
and implementation are all original.

## Honest caveat

Only the reel's **title** was visible: Facebook's login wall blocked watching
the video itself, so this is **not** a frame-by-frame copy of what the reel
showed. It is our faithful interpretation of the dashboard type the title
names — a clean, modern task management dashboard in a light theme with white
cards, a violet accent, and smooth motion.

## What it is

A single-page task dashboard ("Taskflow") with a greeting header, live
progress stats, a weekly calendar strip, search and filters, an add-task
form, and a three-column kanban board (To do / In progress / Done) with
subtasks, priorities, due dates and assignees.

## Features

- **Header** — time-of-day greeting, today's full date, EN/AR language
  toggle (full RTL support), a "Demo data" badge, and a "Reset demo data"
  button.
- **Progress stats** — tasks completed today, overdue count (due before
  today and not Done), and overall completion percentage. All three update
  live as tasks move.
- **Calendar strip** — the current week (Monday–Sunday) with a task count
  per day; clicking a day filters the board to tasks due that day, clicking
  again clears it.
- **Kanban board** — three columns with task counts. Cards show title,
  project tag, priority (High / Medium / Low), due date (with Overdue / Due
  today labels), assignee initials, and a subtask progress bar. Move tasks
  with the back/forward buttons **or** HTML5 drag-and-drop between columns.
- **Subtasks** — click a card to expand it: check subtasks off and the
  progress bar updates live; when all subtasks are done, a highlighted
  "Mark done" button appears. You can also add new subtasks to any task.
- **Add-task form** — title, project, priority and due date; new tasks land
  in To do (title is required).
- **Filter + search** — filter by project and by priority, search by title.
- **Delete task** — trash icon on every card, with a confirmation toast.
- **Persistence** — all task state (status, subtasks, completion dates) is
  saved to `localStorage` under `taskdash-state-v1`; language is saved
  under `taskdash-lang`. Demo dates are generated relative to today, so the
  overdue / due-today stats stay meaningful whenever you open it.

## Tech

React 19 + TypeScript + Vite + Tailwind CSS v4, Phosphor icons, Manrope
font. Bilingual (English / Arabic) via JSON locale files with exact key
parity — every UI string comes from the locales, no hardcoded UI strings.

## Run

```bash
npm run dev     # local dev server
npm run build   # tsc + vite production build
npm run preview # serve the production build
```

## Files

- `src/App.tsx` — the whole dashboard (single component file)
- `locales/en/common.json`, `locales/ar/common.json` — all UI strings
- `src/i18n.ts` — locale loading and language detection
