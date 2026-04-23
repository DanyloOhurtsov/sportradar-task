# Football Match Simulation — Sportradar Coding Exercise

A NestJS + TypeScript backend that simulates three football matches running in parallel:

- Germany vs Poland
- Brazil vs Mexico
- Argentina vs Uruguay

Each run lasts exactly **9 seconds**. On every tick (t = 1 s, 2 s, … 9 s) exactly one random team
out of the six scores a goal, so a full auto-finished run yields **9 goals**. Every score change is
pushed to subscribed clients over Socket.IO in real time. A 5-second cooldown (measured from the
previous `start`) prevents back-to-back starts.

---

## Quick start for reviewers

Everything below assumes the current directory is the repo root.

```bash
npm install
npm test           # unit tests  (30 tests, ~5 s)
npm run test:e2e   # e2e tests   (10 tests, ~15 s — real socket.io round-trip included)
npm run lint       # zero-warning eslint budget
npm run build      # tsc clean compile
```

To run the server and poke at it by hand:

```bash
npm run start:dev          # http://localhost:3000
```

### See the live WebSocket stream in 30 seconds

A ready-made Socket.IO client is included at `live-demo.js`. In one terminal:

```bash
node live-demo.js
```

It will print `[connected] socket id=…` and wait. Then, in a **second terminal**, trigger a run:

**PowerShell (Windows):**
```powershell
Invoke-RestMethod -Uri http://localhost:3000/simulation/start `
  -Method Post `
  -ContentType 'application/json' `
  -Body '{"name":"Katar 2023"}'
```

**curl (bash / WSL / macOS / Git Bash):**
```bash
curl -X POST http://localhost:3000/simulation/start \
     -H "Content-Type: application/json" \
     -d '{"name":"Katar 2023"}'
```

The `live-demo.js` window will show, without any polling:

```
>>> simulationStarted  name="Katar 2023"  startedAt=2026-04-23T14:42:33.816Z
  t=1s  match#2  1:0  (total=1)
  t=2s  match#0  0:1  (total=2)
  ...
  t=9s  match#0  0:2  (total=9)
>>> simulationFinished  totalGoals=9
```

This is exactly what `test/simulation-ws.e2e-spec.ts` automates.

---

## Stack

| Concern              | Choice                                              | Why                                                                                   |
|----------------------|-----------------------------------------------------|---------------------------------------------------------------------------------------|
| Language             | **TypeScript** (strict, `noUncheckedIndexedAccess`) | Catches illegal state mutations and index accesses at compile time.                   |
| Framework            | **NestJS 10**                                       | Modular DI, first-class REST + WebSocket + EventEmitter support.                      |
| Real-time transport  | **socket.io** (`@nestjs/platform-socket.io`)        | Battle-tested, broadcast-friendly, ready for a Redis adapter later.                   |
| Internal bus         | **`@nestjs/event-emitter`**                         | Keeps the gateway thin — domain services emit, gateway just listens and broadcasts.   |
| Validation           | **class-validator** + global `ValidationPipe`       | Declarative DTO validation, mapped to HTTP 400 automatically.                         |
| Storage              | In-memory                                           | Task explicitly requires single-process, no DB.                                       |
| Tests                | **Jest** + **supertest** + **socket.io-client**     | Unit + e2e coverage with fake timers for deterministic time-based logic.              |
| Node                 | **Node.js ≥ 20**                                    | Required by the task.                                                                 |

---

## How to verify each requirement

| Requirement                                 | Where to see it                                                                                         |
|---------------------------------------------|---------------------------------------------------------------------------------------------------------|
| Start / finish / restart                    | `src/modules/simulation/simulation.controller.ts` + `simulation.service.ts` (state machine)             |
| `name` validated `^[A-Za-z0-9\s]{8,30}$`    | `src/modules/simulation/dto/start-simulation.dto.ts`, unit test `dto/start-simulation.dto.spec.ts`      |
| 5-second cooldown between starts            | `services/cooldown.service.ts`, unit test `services/cooldown.service.spec.ts`, e2e `429` test           |
| 9-second run, 9 goals, one per second       | `services/goal-scheduler.service.ts`, unit test `services/goal-scheduler.service.spec.ts`               |
| Manual early finish                         | `SimulationService.finish()` + unit test `simulation.service.spec.ts` ("manual finish before 9s")       |
| Every score change pushed in real time      | `simulation.gateway.ts`, e2e `simulation-ws.e2e-spec.ts`, and the `live-demo.js` script above           |
| Restart resets scores to 0:0                | `SimulationService.restart()` + unit/e2e "restart resets scores" tests                                  |
| Only one active simulation at a time        | `start` returns 409 while RUNNING (unit + e2e "starting twice")                                         |
| Illegal transitions map to HTTP codes       | `common/exceptions/*`, `common/filters/domain-exception.filter.ts`                                      |

---

## API reference

### REST

| Method | Path                  | Body                  | Success | Errors                                                    |
|--------|-----------------------|-----------------------|---------|-----------------------------------------------------------|
| GET    | `/simulation`         | —                     | 200     | —                                                         |
| POST   | `/simulation/start`   | `{ "name": string }`  | 201     | 400 (invalid name), 409 (already running), 429 (cooldown) |
| POST   | `/simulation/finish`  | —                     | 200     | 409 (no active simulation)                                |
| POST   | `/simulation/restart` | `{ "name": string }`  | 201     | 400, 409 (IDLE or RUNNING), 429                           |

**State snapshot** — returned by every state-returning endpoint:

```jsonc
{
  "name": "Katar 2023",                     // string | null
  "status": "RUNNING",                      // "IDLE" | "RUNNING" | "FINISHED"
  "startedAt": "2026-04-23T14:12:00.000Z",  // ISO string | null
  "finishedAt": null,                       // ISO string | null
  "totalGoals": 0,
  "matches": [
    { "home": "Germany",   "away": "Poland",  "homeScore": 0, "awayScore": 0 },
    { "home": "Brazil",    "away": "Mexico",  "homeScore": 0, "awayScore": 0 },
    { "home": "Argentina", "away": "Uruguay", "homeScore": 0, "awayScore": 0 }
  ]
}
```

**Domain error envelope** (same shape for every domain error):

```json
{ "statusCode": 429, "code": "COOLDOWN_ACTIVE", "message": "Cooldown is active. Retry after 4s." }
```

`429` responses also set a `Retry-After` header (seconds).

#### Example calls

**curl (bash / Git Bash / WSL):**

```bash
curl http://localhost:3000/simulation

curl -X POST http://localhost:3000/simulation/start \
     -H "Content-Type: application/json" \
     -d '{"name":"Katar 2023"}'

curl -X POST http://localhost:3000/simulation/finish

curl -X POST http://localhost:3000/simulation/restart \
     -H "Content-Type: application/json" \
     -d '{"name":"Katar 2023"}'
```

**PowerShell (Windows):**

```powershell
Invoke-RestMethod http://localhost:3000/simulation

Invoke-RestMethod -Uri http://localhost:3000/simulation/start `
  -Method Post -ContentType 'application/json' -Body '{"name":"Katar 2023"}'

Invoke-RestMethod -Uri http://localhost:3000/simulation/finish -Method Post

Invoke-RestMethod -Uri http://localhost:3000/simulation/restart `
  -Method Post -ContentType 'application/json' -Body '{"name":"Katar 2023"}'
```

> Note on PowerShell: the `curl` alias is `Invoke-WebRequest` and doesn't understand `-X`/`-H`/`-d`.
> Either use `Invoke-RestMethod` (shown above) or call real `curl.exe` with the `--%` stop-parsing
> token to bypass PowerShell argument parsing.

### WebSocket

- Namespace: **`/simulation`**
- Transport: websocket (falls back to long-polling via standard socket.io negotiation)

Server → client events:

| Event                 | Payload                                                             |
|-----------------------|---------------------------------------------------------------------|
| `simulationStarted`   | Full state snapshot (same shape as REST)                            |
| `scoreUpdate`         | `{ matchIndex, homeScore, awayScore, totalGoals, secondsElapsed }`  |
| `simulationFinished`  | Full final state snapshot                                           |

Minimal client (see `live-demo.js` for a ready-to-run copy):

```ts
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/simulation', { transports: ['websocket'] });

socket.on('connect', () => console.log('connected', socket.id));
socket.on('simulationStarted', (state) => console.log('started', state));
socket.on('scoreUpdate', (p) =>
  console.log(`t=${p.secondsElapsed}s  match#${p.matchIndex}  ${p.homeScore}:${p.awayScore}  total=${p.totalGoals}`),
);
socket.on('simulationFinished', (state) => console.log('finished', state));
```

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                               HTTP / WebSocket                               │
└────────────────────────────┬──────────────────────────────────┬──────────────┘
                             │ REST                             │ WS (socket.io)
                   ┌─────────▼───────────┐              ┌───────▼──────────┐
                   │ SimulationController│              │ SimulationGateway│
                   └─────────┬───────────┘              └───────▲──────────┘
                             │ calls                            │ listens (@OnEvent)
                             │                                  │
                   ┌─────────▼──────────────────────────────────┴───────────┐
                   │                   SimulationService                    │
                   │  - owns state machine (IDLE / RUNNING / FINISHED)      │
                   │  - emits: simulation.started / score_updated / finished│
                   │  - listens: simulation.scheduler.tick / .completed     │
                   └───┬────────────────┬─────────────────┬─────────────────┘
                       │                │                 │
              ┌────────▼─────┐   ┌──────▼────────┐   ┌────▼───────────────┐
              │ CooldownSvc  │   │ MatchService  │   │ GoalSchedulerSvc   │
              │ (5s window)  │   │ (3 matches,   │   │ (schedules 9 ticks │
              │              │   │  random team) │   │  via Clock)        │
              └──────┬───────┘   └───────────────┘   └──────┬─────────────┘
                     │                                      │
                     └────────────────┬─────────────────────┘
                                      │
                               ┌──────▼──────┐
                               │ Clock (DI)  │  ← SystemClock in prod, overridable in tests
                               └─────────────┘

Event bus (EventEmitter2) — domain events flow through it:
  simulation.scheduler.tick       (GoalScheduler → SimulationService)
  simulation.scheduler.completed  (GoalScheduler → SimulationService)
  simulation.started              (SimulationService → Gateway)
  simulation.score_updated        (SimulationService → Gateway)
  simulation.finished             (SimulationService → Gateway)
```

### Folder layout

```
src/
├── main.ts                      # bootstrap: ValidationPipe, DomainExceptionFilter, IoAdapter
├── app.module.ts
├── modules/simulation/
│   ├── simulation.module.ts
│   ├── simulation.controller.ts
│   ├── simulation.gateway.ts
│   ├── simulation.service.ts    # state machine + event wiring
│   ├── services/
│   │   ├── goal-scheduler.service.ts
│   │   ├── match.service.ts
│   │   └── cooldown.service.ts
│   ├── dto/start-simulation.dto.ts
│   ├── entities/
│   │   ├── simulation.entity.ts # discriminated union for state
│   │   └── match.entity.ts
│   ├── events/simulation.events.ts
│   └── constants.ts             # every magic number lives here
├── common/
│   ├── clock/clock.service.ts   # abstract Clock + SystemClock impl
│   ├── clock/clock.module.ts
│   ├── exceptions/              # DomainException + subclasses
│   └── filters/domain-exception.filter.ts
└── config/configuration.ts

test/
├── jest-e2e.json
├── simulation.e2e-spec.ts       # REST + state machine e2e with fake timers
└── simulation-ws.e2e-spec.ts    # full WS round-trip with real timers

live-demo.js                     # drop-in socket.io client for manual QA
```

---

## Notes to reviewer

### State machine

```
          start(name)
  IDLE ───────────────▶ RUNNING ───────────────▶ FINISHED
                        │    ▲                     │
               finish() │    │ restart(name)       │
              or auto-  │    └─────────────────────┘
              finish@9s │
                        ▼
                    FINISHED
```

- `IDLE → RUNNING` via `/start` (cooldown-gated, but vacuous on first start).
- `RUNNING → FINISHED` via `/finish` or auto-finish at t = 9 s.
- `FINISHED → RUNNING` via `/restart` (cooldown-gated).
- `/start` while RUNNING → `409 SIMULATION_IN_PROGRESS`.
- `/restart` from IDLE or RUNNING → `409 CANNOT_RESTART`.
- `/finish` when not RUNNING → `409 NO_ACTIVE_SIMULATION`.
- Cooldown timed from **previous start** (per the task wording: "once per 5 seconds (measured from
  the previous start)") — so a manual finish at t = 1 s still blocks a restart until t = 5 s.

The state is a **discriminated union** (`IdleState | RunningState | FinishedState`). Together with
`strict` + `noUncheckedIndexedAccess` this makes it a compile error to read `startedAt` on IDLE,
etc.

### Why `Clock` is injected

Every time-based call (`Date.now()`, `setTimeout`, `clearTimeout`) goes through the `Clock`
abstraction — the domain layer never touches Node globals directly. The real implementation
(`SystemClock`) is a thin wrapper. In tests we either (a) swap in a hand-rolled fake
(`CooldownService` unit test) or (b) keep `SystemClock` in place and use `jest.useFakeTimers()`,
which intercepts exactly the globals the Clock delegates to. Result: 9-second runs complete
deterministically in milliseconds of test time, and there is no hidden `new Date()` anywhere in
the services.

### Wireframe vs requirement #6 — 6 goals vs 9 goals

The wireframe shows "Total goals: 6" after a finished run, but **requirement #6 explicitly states 9
goals across 9 seconds (one goal per second from t = 1 s through t = 9 s)**. We follow the
requirement. A full auto-finished run therefore yields `totalGoals === 9`. The wireframe's "6"
would naturally appear if the consumer manually called `/finish` at t = 6 s.

### What I'd add next at scale

- **Redis** as the shared state store (currently a single-process in-memory singleton).
- **BullMQ / Redis-backed scheduler** so goal ticks survive scheduler restarts.
- **socket.io Redis adapter** (`@socket.io/redis-adapter`) so score updates fan out across all WS
  instances horizontally.
- **Auth** — JWT guard on REST + a WS handshake — so starts/finishes are scoped to an operator.
- **Per-IP rate limit** (`@nestjs/throttler`) on top of the existing per-user cooldown.
- **OpenAPI** via `@nestjs/swagger` with auto-generated DTO docs.
- **Structured logging** with `pino` / `nestjs-pino` — request IDs, trace IDs, JSON lines.
- **Metrics** (Prometheus) — starts, finishes, average scoring latency, WS connected clients.
- **CI**: GitHub Actions running lint + unit + e2e on every PR.

---

## Scripts

| Script                 | What it does                                         |
|------------------------|------------------------------------------------------|
| `npm run start:dev`    | Nest dev server, watch mode                          |
| `npm run start`        | Nest start (no watch)                                |
| `npm run build`        | Compile to `dist/` via `nest build`                  |
| `npm run start:prod`   | Run compiled output                                  |
| `npm test`             | Unit tests (`src/**/*.spec.ts`)                      |
| `npm run test:watch`   | Unit tests, watch mode                               |
| `npm run test:cov`     | Unit tests with coverage                             |
| `npm run test:e2e`     | e2e tests (`test/*.e2e-spec.ts`), `--runInBand`      |
| `npm run lint`         | ESLint with `--max-warnings=0`                       |
| `npm run format`       | Prettier write                                       |

## Environment

| Var           | Default | Description                 |
|---------------|---------|-----------------------------|
| `PORT`        | `3000`  | HTTP + WS port              |
| `CORS_ORIGIN` | `*`     | CORS origin for REST and WS |
