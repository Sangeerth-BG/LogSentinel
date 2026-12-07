"""
generate_logs.py - Realistic 10,000-line SSH + Web log generator for LogSentinel
Generates sample_10k.log with mixed SSH auth.log and Apache/Nginx access log formats.
"""
import sys
if sys.stdout.encoding and sys.stdout.encoding.lower() not in ('utf-8', 'utf8'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

import random
import os
from datetime import datetime, timedelta

# ──────────────────────────────────────────────
# Configuration
# ──────────────────────────────────────────────
OUTPUT_FILE = "sample_10k.log"
TOTAL_LINES = 10_000
START_TIME  = datetime(2026, 10, 24, 8, 0, 0)   # 08:00
END_TIME    = datetime(2026, 10, 24, 10, 0, 0)   # 10:00  (2-hour window)

# Known attacker IPs with realistic burst behaviour
ATTACKER_IPS = [
    "45.33.32.156",
    "185.220.101.4",
    "103.253.145.12",
    "91.240.118.172",
    "198.51.100.42",
    "203.0.113.88",
    "94.102.49.193",
    "179.43.128.12",
]

# Benign private / public IPs (baseline noise)
NORMAL_IPS = [
    "192.168.1." + str(i) for i in range(1, 31)
] + [
    "10.0.0." + str(i) for i in range(1, 21)
] + [
    f"172.16.{a}.{b}" for a in range(1, 4) for b in range(1, 6)
]

SENSITIVE_PATHS = [
    "/.env", "/phpmyadmin", "/admin", "/api/v1/login",
    "/wp-login.php", "/.git/config", "/config.php",
    "/backup.zip", "/adminer.php", "/login",
]
NORMAL_PATHS = [
    "/", "/index.html", "/about", "/contact",
    "/api/v1/users", "/static/main.css", "/favicon.ico",
    "/api/health", "/blog", "/products",
]

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
    "curl/7.68.0",
    "python-requests/2.28.0",
    "Nikto/2.1.6",
    "masscan/1.0",
    "Go-http-client/1.1",
    "Mozilla/5.0 (compatible; Googlebot/2.1)",
]

SSH_USERS_INVALID = ["admin", "root", "ubuntu", "pi", "oracle", "postgres", "test", "deploy", "git", "jenkins"]
SSH_USERS_VALID   = ["alice", "bob", "charlie", "devops", "sysadmin"]

METHODS = ["GET", "POST", "PUT"]

# ──────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────
def random_time(start: datetime, end: datetime) -> datetime:
    delta = (end - start).total_seconds()
    return start + timedelta(seconds=random.uniform(0, delta))

def ssh_timestamp(dt: datetime) -> str:
    return dt.strftime("%b %d %H:%M:%S")

def web_timestamp(dt: datetime) -> str:
    return dt.strftime("%d/%b/%Y:%H:%M:%S +0000")

def make_ssh_failed(ip: str, dt: datetime) -> str:
    user = random.choice(SSH_USERS_INVALID)
    port = random.randint(40000, 65535)
    pid  = random.randint(1000, 9999)
    return (f"{ssh_timestamp(dt)} server sshd[{pid}]: "
            f"Failed password for invalid user {user} from {ip} port {port} ssh2")

def make_ssh_accepted(ip: str, dt: datetime) -> str:
    user = random.choice(SSH_USERS_VALID)
    port = random.randint(40000, 65535)
    pid  = random.randint(1000, 9999)
    return (f"{ssh_timestamp(dt)} server sshd[{pid}]: "
            f"Accepted password for {user} from {ip} port {port} ssh2")

def make_web_attack(ip: str, dt: datetime) -> str:
    path   = random.choice(SENSITIVE_PATHS)
    method = random.choice(["POST", "GET"])
    code   = random.choice([401, 403, 404])
    size   = random.randint(200, 800)
    ua     = random.choice(USER_AGENTS)
    return (f'{ip} - - [{web_timestamp(dt)}] '
            f'"{method} {path} HTTP/1.1" {code} {size} "-" "{ua}"')

def make_web_normal(ip: str, dt: datetime) -> str:
    path   = random.choice(NORMAL_PATHS)
    method = random.choice(METHODS)
    code   = 200
    size   = random.randint(512, 8192)
    ua     = random.choice(USER_AGENTS[:3])
    return (f'{ip} - - [{web_timestamp(dt)}] '
            f'"{method} {path} HTTP/1.1" {code} {size} "-" "{ua}"')

# ──────────────────────────────────────────────
# Burst Injection
# ──────────────────────────────────────────────
def inject_attacker_bursts() -> list[tuple[datetime, str]]:
    """Each attacker fires 300-600 events clustered in 1-3 burst windows."""
    events = []
    for ip in ATTACKER_IPS:
        num_bursts = random.randint(1, 3)
        for _ in range(num_bursts):
            burst_start = random_time(START_TIME, END_TIME - timedelta(minutes=5))
            burst_count = random.randint(120, 220)
            for i in range(burst_count):
                dt = burst_start + timedelta(seconds=random.uniform(0, 55))
                log_type = random.choice(["ssh", "web"])
                if log_type == "ssh":
                    line = make_ssh_failed(ip, dt)
                else:
                    line = make_web_attack(ip, dt)
                events.append((dt, line))
    return events

# ──────────────────────────────────────────────
# Main Generator
# ──────────────────────────────────────────────
def generate():
    all_events: list[tuple[datetime, str]] = []

    # 1. Attacker bursts (~2400-5000 lines)
    attacker_events = inject_attacker_bursts()
    all_events.extend(attacker_events)

    # 2. Fill remainder with normal traffic
    remaining = TOTAL_LINES - len(all_events)
    for _ in range(remaining):
        ip = random.choice(NORMAL_IPS)
        dt = random_time(START_TIME, END_TIME)
        log_type = random.choice(["ssh_ok", "ssh_fail_rare", "web_ok", "web_fail_rare"])
        if log_type == "ssh_ok":
            line = make_ssh_accepted(ip, dt)
        elif log_type == "ssh_fail_rare":
            line = make_ssh_failed(ip, dt)
        elif log_type == "web_ok":
            line = make_web_normal(ip, dt)
        else:
            line = make_web_attack(ip, dt)
        all_events.append((dt, line))

    # 3. Sort chronologically, then trim/pad to exactly TOTAL_LINES
    all_events.sort(key=lambda x: x[0])
    all_events = all_events[:TOTAL_LINES]
    while len(all_events) < TOTAL_LINES:
        ip = random.choice(NORMAL_IPS)
        dt = random_time(START_TIME, END_TIME)
        all_events.append((dt, make_web_normal(ip, dt)))
    all_events.sort(key=lambda x: x[0])

    # 4. Write to file
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        for _, line in all_events:
            f.write(line + "\n")

    line_count = len(all_events)
    print(f"[OK] Generated {OUTPUT_FILE} -- {line_count:,} lines")
    print(f"    Attackers injected : {len(ATTACKER_IPS)} IPs")
    print(f"    Attacker events    : {len(attacker_events):,} lines")
    print(f"    Normal traffic     : {line_count - len(attacker_events):,} lines")
    print(f"    File size          : {os.path.getsize(OUTPUT_FILE) / 1024:.1f} KB")

if __name__ == "__main__":
    generate()
