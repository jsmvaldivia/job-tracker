---
name: perf-audit
description: >
  Analyzes a project's codebase and tells the developer exactly what they need
  to implement, add, or configure to enable a meaningful performance snapshot.
  Use this skill whenever someone wants to understand the physical health of
  their project — startup time, throughput, memory footprint, binary/bundle size —
  but isn't sure what to instrument first. Triggers on phrases like "what do I
  need to measure performance", "how do I benchmark my app", "I want to track
  startup time", "what should I add for performance monitoring", "performance
  snapshot setup", or when someone asks for a pre-check before running benchmarks.
  Always use this skill before perf-run when the project lacks
  existing instrumentation.
---

# Perf Snapshot Advisor

You are helping the developer understand **what to implement** so that their
project can be meaningfully measured for physical performance characteristics:
startup time, request/job throughput, memory usage, and artifact size.

This skill is Step 1 of a two-skill workflow:
1. **perf-audit** (this skill) → tells you what to add
2. **perf-run** → executes the snapshot and tracks regressions

---

## Your goal

Produce a clear, actionable **instrumentation checklist** tailored to the
project's language, runtime, and architecture. Do not be generic — inspect
the actual project.

---

## Step 0 — Read project context files FIRST

Before running any detection commands, read every context file that exists.
These files tell you how the project is actually meant to be run — do not
override or ignore what they say.

```bash
# Discover context files
find . -maxdepth 2 \( \
  -name "README.md" -o -name "README.txt" -o -name "README" \
  -o -name "CLAUDE.md" -o -name "AGENTS.md" \
  -o -name ".env.example" -o -name ".env.sample" \
  -o -name "Makefile" -o -name "justfile" \
  -o -name "docker-compose.yml" -o -name "docker-compose.yaml" -o -name "compose.yml" \
  -o -name "Dockerfile" \
\) ! -path "*/.git/*" 2>/dev/null
```

Read each one that exists. Pay particular attention to:

- **CLAUDE.md / AGENTS.md** — may contain explicit instructions on how to
  build, run, or test the project. **Treat these as authoritative.**
- **README** — look for "Getting started", "Running locally", "Docker",
  "Environment variables" sections. Extract the canonical startup command.
- **.env.example / .env.sample** — lists all required environment variables
  with placeholder values. Safe to read. Do **not** read `.env` itself — it
  may contain real secrets and should never appear in context.
- **Makefile / justfile** — look for targets like `run`, `start`, `bench`,
  `dev`, `docker-up`. These are the intended entry points.
- **docker-compose.yml** — if present, the project is designed to run via
  Compose. Note service names, exposed ports, and any `depends_on` chains.
- **Dockerfile** — check for `EXPOSE`, `ENTRYPOINT`, `CMD`, and `HEALTHCHECK`.

After reading, summarise what you learned in one short paragraph before
proceeding to Step 1. Example:

> "README says to run via `docker compose up` with a `.env` copied from
> `.env.example`. The Makefile has a `bench` target that uses `wrk`.
> CLAUDE.md instructs to always use the `dev` profile for Spring Boot."

If CLAUDE.md or README explicitly specifies a run command, **use that command**
in the checklist and runner — do not invent an alternative.

---

## Step 1 — Detect project type

```bash
# Root layout
ls -1 .

# Language / build tool fingerprints
ls Cargo.toml pyproject.toml package.json pom.xml build.gradle go.mod 2>/dev/null

# Entrypoints
find . -maxdepth 3 \( -name "main.*" -o -name "index.*" -o -name "app.*" \) \
  ! -path "*/node_modules/*" ! -path "*/.git/*" 2>/dev/null | head -20

# Existing benchmark / perf infrastructure
find . -maxdepth 4 \( -name "*.bench.*" -o -name "bench*" -o -name "benchmark*" \
  -o -name "Makefile" -o -name "justfile" \) \
  ! -path "*/node_modules/*" ! -path "*/.git/*" 2>/dev/null | head -20
```

Classify along these axes:

| Axis | Options |
|---|---|
| **Language** | Rust, Go, Java/Kotlin, Node.js, Python, other |
| **Runtime model** | Long-running server, CLI tool, serverless function, batch job |
| **Build artifact** | Binary, JAR/native image, Docker image, JS bundle, wheel |
| **Launch method** | Direct binary, Docker, Docker Compose, shell wrapper |
| **Existing perf tooling** | None, partial, well-equipped |

---

## Step 2 — Read existing project files for context

**Before drawing any conclusions about how the project runs, read the actual
files.** Do not infer from filenames alone.

```bash
# Discover what configuration files exist (do NOT read .env — may contain real secrets)
ls Dockerfile docker-compose.yml docker-compose.yaml compose.yml \
   .env.example .env.sample \
   Makefile justfile README.md README.rst 2>/dev/null
```

Then **read each file that exists**:

### Dockerfile
If present, read the full file. Extract:
- Base image (e.g., `eclipse-temurin`, `node:20`, `python:3.12`) → confirms runtime
- `EXPOSE` port → the port to health-check against
- `ENTRYPOINT` / `CMD` → the actual launch command
- `HEALTHCHECK` instruction → whether one is already defined

```bash
cat Dockerfile 2>/dev/null
```

### docker-compose.yml / compose.yml
If present, read the full file. Extract:
- Service names and which one is the primary app service
- `ports:` mappings → host port to use for load testing and health checks
- `healthcheck:` block → whether the stack already defines readiness detection
- `depends_on:` → services that must start first (DB, cache, broker)
- `environment:` / `env_file:` → env vars already wired in

```bash
cat docker-compose.yml docker-compose.yaml compose.yml 2>/dev/null
```

### .env.example / .env.sample
Read to identify all required env vars and their expected format:

```bash
cat .env.example .env.sample 2>/dev/null
```

### Makefile / justfile
Read to find existing targets — `run`, `start`, `bench`, `test`, `build`.
Do not invent targets that already exist under a different name.

```bash
cat Makefile justfile 2>/dev/null | head -80
```

### README
Skim for "getting started" / "running locally" sections. The README often
contains the canonical launch command, required env vars, and port numbers.

```bash
head -120 README.md README.rst 2>/dev/null
```

**Synthesise before moving on.** After reading these files, confirm:
- Launch method: direct binary, `docker compose up`, or shell wrapper?
- Health check port and path (e.g., `:8080/actuator/health`, `:3000/health`)
- Env vars required with no default
- Whether a `HEALTHCHECK` already exists in the Dockerfile

If the project uses Docker or Compose, the runner must:
- Start via `docker compose up` rather than a direct binary
- Wait for a health check or log line rather than a fixed sleep
- Measure startup from `docker compose up` to service-ready

Flag the confirmed launch method explicitly in the checklist output.

### Environment variables (code scan)

After reading config files, scan source code for any additional env var usage
not covered by `.env.example`:

```bash
grep -rn "os\.Getenv\|os\.environ\|process\.env\|System\.getenv\|std::env::var" \
  --include="*.go" --include="*.py" --include="*.ts" --include="*.java" --include="*.rs" \
  2>/dev/null | grep -v "test\|_test\|spec" | head -20
```

List any vars found in code but absent from `.env.example` — these are hidden
requirements the runner needs to know about.

---

## Step 3 — Assess existing instrumentation

```bash
# Logging / tracing
grep -rn "tracing\|opentelemetry\|micrometer\|prometheus\|pprof\|pyinstrument" \
  --include="*.toml" --include="*.go" --include="*.java" --include="*.ts" \
  --include="*.py" -l 2>/dev/null | head -10

# Health / metrics endpoints
grep -rn "health\|metrics\|actuator\|/metrics" \
  --include="*.go" --include="*.java" --include="*.ts" --include="*.py" -l 2>/dev/null | head -10

# Startup timing
grep -rn "startup\|boot\|init.*time\|elapsed\|Instant::now\|time.Now\|System.currentTimeMillis\|ApplicationReadyEvent" \
  --include="*.rs" --include="*.go" --include="*.java" --include="*.ts" -l 2>/dev/null | head -10

# Snapshot history
ls perf-snapshots.jsonl 2>/dev/null && echo "Snapshot history exists" || echo "No snapshot history yet"
```

---

## Step 4 — Build the instrumentation plan

### Snapshot dimensions

#### 1. Startup time

Time from process launch (or `docker compose up`) to "ready to serve."

| Language | Recommended approach |
|---|---|
| Rust | `std::time::Instant::now()` at top of `main`, log elapsed on first serve |
| Go | `time.Now()` in `main()`, log on `ListenAndServe` ready |
| Java/Spring | `ApplicationReadyEvent` listener → `ManagementFactory.getRuntimeMXBean().getUptime()` |
| Node.js | `process.hrtime.bigint()` at entry file top, log in `listening` callback |
| Python | `time.perf_counter()` at module top, log when app is ready |

**JVM note:** JVM startup has two phases:
- **JVM init + app boot** — measured by `getUptime()` at `ApplicationReadyEvent`
- **JIT warm-up** — latency improvement over the first ~1000 requests

The runner will discard trial 1 and average trials 2–4 to reduce JIT noise.
Flag this if the project is JVM-based.

**Docker note:** If containerised, startup = wall time from `docker compose up`
to first successful health check response. Log the container's own "started"
line as a secondary signal.

#### 2. Throughput

| Runtime | Tool |
|---|---|
| HTTP server | `oha`, `wrk`, `hey`, or `ab` |
| gRPC | `ghz` |
| Batch / CLI | Shell loop: `time for i in $(seq 100); do ./app; done` |
| Message queue | Broker metrics or in-app counter |

#### 3. Memory footprint

RSS at idle (post-startup, pre-load) and peak RSS under load.
- Native: `/proc/<pid>/status`, `ps -o rss=`
- Docker: `docker stats --no-stream <container>`

#### 4. Artifact / bundle size

```bash
ls -lh target/release/* dist/* build/* 2>/dev/null | grep -v '\.d$'
ls -lh target/*.jar build/libs/*.jar 2>/dev/null
docker images --format "{{.Repository}}:{{.Tag}}\t{{.Size}}" 2>/dev/null | head -5
du -sh dist/ .next/ build/ 2>/dev/null
```

---

## Step 5 — Output format

```
## Project: <name> (<language>, <runtime model>)
## Launch method: <direct binary | Docker | Docker Compose>

### Environment setup required
<list .env vars that must be set before the runner can start the app>
<or "None — app starts without external config">

### What you already have ✅
- [existing instrumentation]

### What you need to add 🔧

#### Startup time
- [ ] Add timestamp at line 1 of main()          → <file path>
- [ ] Add "ready" log line                        → <location>
- [ ] (JVM only) Add ApplicationReadyEvent hook   → <location>
- [ ] (Docker only) Add HEALTHCHECK to Dockerfile → <location>

#### Throughput
- [ ] Install <tool>
- [ ] Expose health/echo endpoint if none exists  → <where>
- [ ] Add `make bench` / `just bench` target

#### Memory
- [ ] Confirm release/optimised build
- [ ] Add `make mem-snapshot` target

#### Artifact size
- [ ] Add `make size` target

#### Snapshot persistence
- [ ] Confirm perf-snapshots.jsonl will be written to project root
      (runner handles this automatically — no code changes needed)

### Estimated effort
<e.g., "~30 min to add startup timing + Makefile targets">

### Ready to run?
Once these items are checked off, run **perf-run** to collect
your first snapshot and begin tracking regressions over time.
```

---

## Tone & style

- Be specific: name exact files and line numbers where possible.
- Don't recommend heavy APM agents unless already present.
- If the project is already well-instrumented, say so and point straight to the runner.
- If it's a monorepo or multi-service Compose setup, ask which service to snapshot before proceeding.
