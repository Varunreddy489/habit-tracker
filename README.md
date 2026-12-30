# Habit Tracker

A personal daily habit tracker built with Next.js App Router, React, TypeScript, Prisma, SQLite, Tailwind CSS, and shadcn/ui.

## Features

- Daily, weekday-specific, and weekly-frequency habits
- Immediate completion persistence in SQLite
- Dynamic missed, pending, upcoming, paused, and unscheduled statuses
- Daily 60/40 tracker layout with a weekly progress table
- Historical date and completion corrections
- Dashboard metrics, charts, activity heatmap, and historical navigation
- Dedicated exclusive trackers with weekly check-ins, monthly history, and rank progression
- Task list with priorities, categories, due dates, statuses, filters, and JSON backup
- Task activity and due-date completion analytics on the dashboard
- Habit pause, resume, archive, edit, and delete workflows
- Theme, timezone, and week-start settings
- JSON import/export and completion CSV export
- Schedule history, pause history, and unique completion records

## Setup

```bash
npm install
npx prisma migrate deploy
npm run dev
```

Open `http://localhost:3000`.

SQLite data is stored in `prisma/dev.db`.

Task due dates are calendar dates in the configured timezone. A task is
overdue when its due date is before today and it is not completed; due times
are informational. Completion percentages for due tasks use their current
status, so reopening a task updates historical results. Dashboard activity
charts count creation and completion events separately in the selected
timezone; reopening a task removes its previous completion from those charts.

JSON backups include task details. Older backups without task fields are
accepted with default values; backups without tasks leave existing tasks intact.

After changing the Prisma schema or applying a migration, regenerate the client
with `npx prisma generate` and restart the development server so it loads the
updated client.

## Docker

Build and run the image:

```bash
docker build -t habit-tracker .
docker run -d --name habit-tracker -p 3000:3000 \
  -v habit-tracker-data:/app/data habit-tracker
```

The multi-stage build uses Next.js standalone output to reduce the image size.
Open `http://localhost:3000`. Migrations run automatically when the container
starts. The named volume keeps the SQLite database across container removals;
it starts empty and does not include your local `prisma/dev.db`. Keep the
volume to preserve your data, and back it up separately.

The container checks `/health` every 30 seconds, including database connectivity.
Check its status with `docker inspect --format '{{.State.Health.Status}}' habit-tracker`
(or use `podman inspect`).

The app is intended for personal use and has no authentication; do not expose
it publicly without adding appropriate access controls.

## Validation

```bash
npm test
npm run lint
npm run build
```
