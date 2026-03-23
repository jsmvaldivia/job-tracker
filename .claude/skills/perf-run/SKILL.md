---
name: perf-run
description: >
  Executes a full physical performance snapshot of a project: startup time,
  request/job throughput, memory footprint (idle and under load), and
  artifact/bundle size. Appends results to perf-snapshots.jsonl and checks for
  regressions against the last N snapshots. Produces a structured report with
  concrete numbers, trends, and regression flags. Use this skill when someone
  says "run the performance snapshot", "benchmark my app", "measure startup time",
  "how fast does my server start", "how much memory does my app use", "what's my
  throughput", "how big is my binary/bundle", "give me a performance report", or
  "check for perf regressions". Requires basic instrumentation to exist — if the
  project has none, run perf-audit first.
---

# Perf Snapshot Runner

Executes the full performance snapshot, persists results, and checks for
regressions against historical snapshots.

This is Step 2 of a two-skill workflow:
1. **perf-audit** → sets up instrumentation
2. **perf-run** (this skill) → runs, records, and compares

---

## Snapshot file: `perf-snapshots.jsonl`

Every run appends one JSON line to `perf-snapshots.jsonl` in the project root.
Each entry has this shape:

```json
{
  "timestamp": "2025-06-01T14:32:00Z",
  "commit": "abc1234",
  "branch": "main",
  "runtime": "java-spring",
  "launch": "docker-compose",
  "artifact_size_bytes": 52428800,
  "startup_ms": { "trials": [1820, 1310, 1290, 1305], "avg_excl_first": 1301 },
  "throughput": { "tool": "oha", "rps": 4820, "p50_ms": 9.2, "p95_ms": 18.1, "p99_ms": 31.4, "error_pct": 0.0 },
  "memory": { "idle_rss_mb": 312, "peak_rss_mb": 489 }
}
```

`avg_excl_first` is used for JVM projects to avoid JIT cold-start distortion.
For non-JVM runtimes, `avg_excl_first` equals the average of all trials.

---

## Regression thresholds (defaults)

| Dimension | Regression if… |
|---|---|
| Startup time | avg_excl_first increases > 15% vs last snapshot |
| Throughput (RPS) | decreases > 10% vs last snapshot |
| Idle RSS | increases > 20% vs last snapshot |
| Artifact size | increases > 10% vs last snapshot |

These are conservative defaults. Adjust in the report if the project context
warrants tighter or looser bounds.

---

## Step 0 — Read project context files FIRST

Before running anything, read every context file that exists. These tell you
how the project is meant to be built and run — they take precedence over
any default assumptions in this skill.

```bash
find . -maxdepth 2 \( \
  -name "README.md" -o -name "README.txt" -o -name "README" \
  -o -name "CLAUDE.md" -o -name "AGENTS.md" \
  -o -name ".env.example" -o -name ".env.sample" \
  -o -name "Makefile" -o -name "justfile" \
  -o -name "docker-compose.yml" -o -name "docker-compose.yaml" -o -name "compose.yml" \
  -o -name "Dockerfile" \
\) ! -path "*/.git/*" 2>/dev/null
```

Read each one. Extract:

- **CLAUDE.md / AGENTS.md** — authoritative instructions for build/run/test.
  Follow them exactly.
- **README** — canonical startup command, environment setup steps, port numbers.
- **.env.example / .env.sample** — lists required env vars with placeholder
  values. Safe to read. If `.env` doesn't exist, copy this file to `.env` so
  the app can boot — but do **not** read or print the contents of `.env` itself,
  as it may contain real secrets.
- **Makefile / justfile** — use existing `run`, `start`, `bench`, `docker-up`
  targets rather than raw commands where possible.
- **docker-compose.yml** — service names, ports, `depends_on` order,
  `healthcheck` definitions.
- **Dockerfile** — `EXPOSE` ports, `HEALTHCHECK` command, `ENTRYPOINT`.

Summarise what you found in one short paragraph, then proceed to pre-flight.
If CLAUDE.md or README specifies a run command, **use that exact command**
throughout this skill — do not substitute your own.

---

## Pre-flight

```bash
# Confirm project root
ls -1 .

# Detect runtime / build system
ls Cargo.toml go.mod package.json pom.xml build.gradle pyproject.toml 2>/dev/null

# Detect launch method
ls Dockerfile docker-compose.yml docker-compose.yaml compose.yml 2>/dev/null

# Git context
git rev-parse --short HEAD 2>/dev/null || echo "no-git"
git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "no-branch"

# Load tools
which oha wrk hey ab 2>/dev/null || echo "No HTTP load tool — install oha: cargo install oha"

# Check for existing snapshot history
ls perf-snapshots.jsonl 2>/dev/null && wc -l perf-snapshots.jsonl || echo "First run — no history"
```

If no optimised build exists, build it first. See **Build commands** at the
bottom of this skill.

---

## Launch path selection

### Path A — Direct binary (Rust, Go, native)

Use when no Dockerfile or Compose file is present, or the project's README
says to run the binary directly.

### Path B — Docker Compose

Use when `docker-compose.yml` / `compose.yml` is present and the app is
designed to run inside containers.

```bash
# Identify the primary service name and health endpoint
grep -E "^\s{2}[a-z]" docker-compose.yml | head -10
grep -E "ports:|healthcheck:" docker-compose.yml | head -10

# Start the stack
docker compose up -d

# Wait for healthy status (up to 60s)
for i in $(seq 60); do
  STATUS=$(docker compose ps --format json 2>/dev/null | python3 -c \
    "import sys,json; d=json.load(sys.stdin); print(d.get('Health',''))" 2>/dev/null)
  curl -sf http://localhost:PORT/health > /dev/null 2>&1 && echo "Ready at ${i}s" && break
  sleep 1
done
```

**Startup time for Compose** = wall time from `docker compose up -d` to first
successful health check. Measure it:

```bash
START=$(date +%s%3N)
docker compose up -d 2>&1 &
until curl -sf http://localhost:PORT/health > /dev/null 2>&1; do sleep 0.1; done
END=$(date +%s%3N)
echo "Startup: $((END - START)) ms"
```

Run 3 trials (bring down + up between each):

```bash
for i in 1 2 3; do
  docker compose down -v --remove-orphans 2>/dev/null
  START=$(date +%s%3N)
  docker compose up -d 2>&1 | tail -3
  until curl -sf http://localhost:PORT/health > /dev/null 2>&1; do sleep 0.1; done
  END=$(date +%s%3N)
  echo "Trial $i: $((END - START)) ms"
done
```

### Path C — Java / Spring Boot (JVM-aware)

JVM startup is noisy. Always run **4 trials** and discard trial 1.

```bash
for i in 1 2 3 4; do
  START=$(date +%s%3N)
  java -jar target/*.jar &
  JVM_PID=$!
  # Wait for Spring's "Started ... in X seconds" log line
  timeout 60 bash -c "while ! grep -q 'Started\|Tomcat started' <(java -jar target/*.jar 2>&1); do sleep 0.1; done" 2>/dev/null
  # More reliable: poll the health endpoint
  until curl -sf http://localhost:8080/actuator/health > /dev/null 2>&1; do sleep 0.1; done
  END=$(date +%s%3N)
  echo "Trial $i: $((END - START)) ms"
  kill $JVM_PID 2>/dev/null
  sleep 1
done
# avg_excl_first = average of trials 2, 3, 4
```

**JIT warm-up note**: Record trial 1 for reference but do not use it in the
regression comparison. The snapshot stores all four raw values plus
`avg_excl_first` so the history is honest.

---

## Snapshot procedure

Run each section in order. If a section is impossible (e.g., no HTTP endpoint
for a CLI tool), record `null` with a reason.

### 1. Artifact size

```bash
# Binary
find target/release dist build -maxdepth 2 -type f -executable 2>/dev/null \
  | xargs ls -lh 2>/dev/null | grep -v '\.d$'

# JAR
find . -name "*.jar" ! -path "*/repository/*" -exec ls -lh {} \; 2>/dev/null

# JS bundle
du -sh dist/ .next/ build/ out/ 2>/dev/null

# Docker image
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" 2>/dev/null | head -6

# Python wheel
ls -lh dist/*.whl 2>/dev/null
```

### 2. Startup time

Follow the appropriate launch path above (A, B, or C).

For **Path A** (direct binary), run 4 trials; for JVM use `avg_excl_first`,
for others average all 4:

```bash
for i in 1 2 3 4; do
  START=$(date +%s%3N)
  ./your-binary &
  BIN_PID=$!
  until curl -sf http://localhost:PORT/health > /dev/null 2>&1; do sleep 0.05; done
  END=$(date +%s%3N)
  echo "Trial $i: $((END - START)) ms"
  kill $BIN_PID 2>/dev/null
  sleep 0.5
done
```

### 3. Throughput

```bash
# Start service
./your-binary &   # or: docker compose up -d
SERVER_PID=$!
sleep 1

# Warm-up request
curl -sf http://localhost:PORT/health > /dev/null

# Load test — use first available tool
if which oha > /dev/null 2>&1; then
  oha -n 10000 -c 50 --no-tui http://localhost:PORT/health
elif which wrk > /dev/null 2>&1; then
  wrk -t4 -c50 -d10s http://localhost:PORT/health
elif which hey > /dev/null 2>&1; then
  hey -n 10000 -c 50 http://localhost:PORT/health
elif which ab > /dev/null 2>&1; then
  ab -n 10000 -c 50 http://localhost:PORT/health
fi

kill $SERVER_PID 2>/dev/null || docker compose down
```

For **batch / CLI** workloads (no HTTP):

```bash
time for i in $(seq 100); do ./your-binary --dry-run 2>/dev/null; done
# jobs/sec = 100 / total_elapsed_seconds
```

### 4. Memory footprint

**Idle RSS** (after startup, before load):

```bash
./your-binary &
SERVER_PID=$!
sleep 1
cat /proc/$SERVER_PID/status 2>/dev/null | grep -E "VmRSS|VmPeak"
ps -o pid,rss,vsz,comm -p $SERVER_PID
# Docker: docker stats --no-stream --format "{{.MemUsage}}" <container>
kill $SERVER_PID
```

**Peak RSS** (during load test — run in parallel with throughput test):

```bash
./your-binary &
SERVER_PID=$!
sleep 1

oha -n 50000 -c 50 http://localhost:PORT/health &

MAX_RSS=0
for i in $(seq 8); do
  RSS=$(ps -o rss= -p $SERVER_PID 2>/dev/null)
  [ "${RSS:-0}" -gt "$MAX_RSS" ] && MAX_RSS=$RSS
  sleep 1
done
echo "Peak RSS: $((MAX_RSS / 1024)) MB"

kill $SERVER_PID; wait
```

---

## Persist the snapshot

After collecting all numbers, append to `perf-snapshots.jsonl`:

```bash
COMMIT=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")
BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "unknown")
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

cat >> perf-snapshots.jsonl << EOF
{"timestamp":"$TIMESTAMP","commit":"$COMMIT","branch":"$BRANCH","runtime":"<runtime>","launch":"<launch-method>","artifact_size_bytes":<n>,"startup_ms":{"trials":[<t1>,<t2>,<t3>,<t4>],"avg_excl_first":<avg>},"throughput":{"tool":"<tool>","rps":<n>,"p50_ms":<n>,"p95_ms":<n>,"p99_ms":<n>,"error_pct":<n>},"memory":{"idle_rss_mb":<n>,"peak_rss_mb":<n>}}
EOF

echo "Snapshot written. Total entries: $(wc -l < perf-snapshots.jsonl)"
```

---

## Regression check

Read the last snapshot before this one and compare:

```python
import json, sys

entries = []
with open("perf-snapshots.jsonl") as f:
    for line in f:
        line = line.strip()
        if line:
            entries.append(json.loads(line))

if len(entries) < 2:
    print("First snapshot — no baseline to compare.")
    sys.exit(0)

prev = entries[-2]
curr = entries[-1]

THRESHOLDS = {
    "startup_ms":      {"key": lambda e: e["startup_ms"]["avg_excl_first"], "max_increase_pct": 15},
    "throughput_rps":  {"key": lambda e: e["throughput"]["rps"],            "max_decrease_pct": 10},
    "idle_rss_mb":     {"key": lambda e: e["memory"]["idle_rss_mb"],        "max_increase_pct": 20},
    "artifact_bytes":  {"key": lambda e: e["artifact_size_bytes"],          "max_increase_pct": 10},
}

regressions = []
improvements = []

for name, cfg in THRESHOLDS.items():
    try:
        p = cfg["key"](prev)
        c = cfg["key"](curr)
        pct = ((c - p) / p) * 100
        if "max_increase_pct" in cfg and pct > cfg["max_increase_pct"]:
            regressions.append(f"  ⚠️  {name}: {p} → {c}  (+{pct:.1f}%,  threshold +{cfg['max_increase_pct']}%)")
        elif "max_decrease_pct" in cfg and pct < -cfg["max_decrease_pct"]:
            regressions.append(f"  ⚠️  {name}: {p} → {c}  ({pct:.1f}%,  threshold -{cfg['max_decrease_pct']}%)")
        elif abs(pct) >= 3:
            sign = "+" if pct > 0 else ""
            improvements.append(f"  ✅ {name}: {p} → {c}  ({sign}{pct:.1f}%)")
    except (KeyError, TypeError):
        pass

print(f"\nRegression check ({prev['commit']} → {curr['commit']}):")
if regressions:
    print("\nREGRESSIONS DETECTED:")
    print("\n".join(regressions))
else:
    print("  No regressions detected.")
if improvements:
    print("\nNotable changes:")
    print("\n".join(improvements))
```

Run this inline after writing the snapshot:

```bash
python3 - << 'PYEOF'
# paste script above
PYEOF
```

---

## Snapshot report format

```
╔══════════════════════════════════════════════════════════╗
║              PERFORMANCE SNAPSHOT                        ║
║  Project  : <n>                                       ║
║  Date     : <YYYY-MM-DD HH:MM UTC>                       ║
║  Commit   : <hash>  Branch: <branch>                     ║
║  Build    : <release/debug>   Launch: <method>           ║
╚══════════════════════════════════════════════════════════╝

┌─ ARTIFACT SIZE ────────────────────────────────────────────┐
│  <artifact path>               <size>                      │
└────────────────────────────────────────────────────────────┘

┌─ STARTUP TIME ─────────────────────────────────────────────┐
│  Trial 1  <ms>  (JVM: excluded from avg — JIT cold start)  │
│  Trial 2  <ms>                                             │
│  Trial 3  <ms>                                             │
│  Trial 4  <ms>                                             │
│  avg (excl. trial 1)    <ms>                               │
└────────────────────────────────────────────────────────────┘

┌─ THROUGHPUT ───────────────────────────────────────────────┐
│  Tool          <oha / wrk / hey / ab>                      │
│  Concurrency   <N> workers                                 │
│  Requests/sec  <N>                                         │
│  Latency p50   <ms>                                        │
│  Latency p95   <ms>                                        │
│  Latency p99   <ms>                                        │
│  Error rate    <N>%                                        │
└────────────────────────────────────────────────────────────┘

┌─ MEMORY ───────────────────────────────────────────────────┐
│  Idle RSS      <MB>                                        │
│  Peak RSS      <MB>                                        │
└────────────────────────────────────────────────────────────┘

┌─ REGRESSION CHECK ─────────────────────────────────────────┐
│  Baseline: <prev commit / "first run">                     │
│  <regression lines or "No regressions detected">           │
└────────────────────────────────────────────────────────────┘

┌─ NOTES ────────────────────────────────────────────────────┐
│  <anomalies, skipped sections, env caveats>                │
└────────────────────────────────────────────────────────────┘
```

Follow the report with a brief **interpretation** paragraph:
- Is startup time fast or slow for this type of app?
- Is throughput in a healthy range?
- Any regressions that warrant immediate attention?
- Caveats about the measurement environment.

---

## Build commands reference

| Stack | Release build |
|---|---|
| Rust | `cargo build --release` |
| Go | `go build -o ./dist/app ./cmd/...` |
| Node.js | `npm run build` |
| Java (Maven) | `mvn package -DskipTests` |
| Java (Gradle) | `./gradlew bootJar` |
| Python | No build; run via `gunicorn` / `uvicorn` |
| Docker | `docker build -t app:snap .` |

---

## Standard caveats to include in every report

- Numbers are point-in-time on this machine; they vary across hardware.
- Throughput is measured against a health/echo endpoint — real business
  endpoints will differ.
- RSS is not the full memory story (shared libs and kernel cache excluded).
- JVM trial 1 reflects cold JIT and is excluded from regression comparison.
- Docker startup includes image layer loading on first run; subsequent runs
  are faster due to layer caching.
