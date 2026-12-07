"""
LogSentinel Parser & Normalizer Module
Converts SSH auth logs and Apache/Nginx web logs into normalized security event schemas.
"""
from __future__ import annotations
import re
from datetime import datetime
from dataclasses import dataclass, asdict
from typing import Optional, List, Dict, Any

# Pre-compiled Regex Patterns for SSH
_RE_SSH_FAILED = re.compile(
    r'^(?P<month>\w+)\s+(?P<day>\d+)\s+(?P<time>\d+:\d+:\d+)\s+\S+\s+sshd\[\d+\]:\s+'
    r'Failed password for (?:invalid user )?(?P<user>\S+) from (?P<ip>[\d.]+)(?: port \d+)?'
)
_RE_SSH_ACCEPTED = re.compile(
    r'^(?P<month>\w+)\s+(?P<day>\d+)\s+(?P<time>\d+:\d+:\d+)\s+\S+\s+sshd\[\d+\]:\s+'
    r'Accepted (?:password|publickey) for (?P<user>\S+) from (?P<ip>[\d.]+)(?: port \d+)?'
)
_RE_SSH_INVALID_USER = re.compile(
    r'^(?P<month>\w+)\s+(?P<day>\d+)\s+(?P<time>\d+:\d+:\d+)\s+\S+\s+sshd\[\d+\]:\s+'
    r'Invalid user (?P<user>\S+) from (?P<ip>[\d.]+)(?: port \d+)?'
)

# Web Log Pattern (Apache/Nginx Combined & Common format)
_RE_WEB_COMBINED = re.compile(
    r'^(?P<ip>[\d.]+)\s+\S+\s+(?P<user>\S+)\s+\[(?P<day>\d+)/(?P<month>\w+)/(?P<year>\d+):'
    r'(?P<time>\d+:\d+:\d+)\s+[+-]\d{4}\]\s+"(?P<method>\w+)\s+(?P<path>\S+)\s+(?:HTTP/[\d.]+)"\s+'
    r'(?P<code>\d+)\s+(?P<size>\d+|-)(?:\s+"(?P<referrer>[^"]*)"\s+"(?P<user_agent>[^"]*)")?'
)

_MONTH_MAP = {
    "Jan": 1, "Feb": 2, "Mar": 3, "Apr": 4, "May": 5, "Jun": 6,
    "Jul": 7, "Aug": 8, "Sep": 9, "Oct": 10, "Nov": 11, "Dec": 12,
}

@dataclass
class NormalizedEvent:
    timestamp: str              # ISO 8601 string: YYYY-MM-DDTHH:MM:SSZ
    source: str                 # "ssh" | "web"
    ip: str                     # Source IP
    event_type: str             # "ssh_failed", "ssh_accepted", "ssh_invalid_user", "web_request", "web_error", etc.
    detail: str                 # Human readable explanation
    status_code: Optional[int]  # HTTP status code or None
    path: str                   # Web path or ""
    method: str                 # HTTP method or ""
    user: str                   # SSH username or basic auth user or ""
    is_suspicious: bool         # Initial heuristic flag
    raw_line: str               # Original raw log line
    dt: datetime                # Internal datetime for burst calculations
    is_malformed: bool = False

def _parse_ssh_timestamp(m: re.Match, fallback_year: int = 2026) -> datetime:
    month = _MONTH_MAP.get(m.group("month"), 1)
    day = int(m.group("day"))
    h, mi, s = map(int, m.group("time").split(":"))
    return datetime(fallback_year, month, day, h, mi, s)

def _parse_web_timestamp(m: re.Match) -> datetime:
    month = _MONTH_MAP.get(m.group("month"), 1)
    day = int(m.group("day"))
    year = int(m.group("year"))
    h, mi, s = map(int, m.group("time").split(":"))
    return datetime(year, month, day, h, mi, s)

def parse_line(raw: str, fallback_year: int = 2026) -> Optional[NormalizedEvent]:
    line = raw.strip()
    if not line:
        return None

    # 1. Try SSH Failed
    m_ssh_fail = _RE_SSH_FAILED.match(line)
    if m_ssh_fail:
        dt = _parse_ssh_timestamp(m_ssh_fail, fallback_year)
        user = m_ssh_fail.group("user")
        ip = m_ssh_fail.group("ip")
        return NormalizedEvent(
            timestamp=dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
            source="ssh",
            ip=ip,
            event_type="ssh_failed",
            detail=f"Failed SSH login attempt for user '{user}'",
            status_code=None,
            path="",
            method="",
            user=user,
            is_suspicious=True,
            raw_line=line,
            dt=dt
        )

    # 2. Try SSH Invalid User
    m_ssh_inv = _RE_SSH_INVALID_USER.match(line)
    if m_ssh_inv:
        dt = _parse_ssh_timestamp(m_ssh_inv, fallback_year)
        user = m_ssh_inv.group("user")
        ip = m_ssh_inv.group("ip")
        return NormalizedEvent(
            timestamp=dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
            source="ssh",
            ip=ip,
            event_type="ssh_invalid_user",
            detail=f"Invalid SSH user '{user}' probed",
            status_code=None,
            path="",
            method="",
            user=user,
            is_suspicious=True,
            raw_line=line,
            dt=dt
        )

    # 3. Try SSH Accepted
    m_ssh_acc = _RE_SSH_ACCEPTED.match(line)
    if m_ssh_acc:
        dt = _parse_ssh_timestamp(m_ssh_acc, fallback_year)
        user = m_ssh_acc.group("user")
        ip = m_ssh_acc.group("ip")
        return NormalizedEvent(
            timestamp=dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
            source="ssh",
            ip=ip,
            event_type="ssh_accepted",
            detail=f"Successful SSH authentication for user '{user}'",
            status_code=None,
            path="",
            method="",
            user=user,
            is_suspicious=False,
            raw_line=line,
            dt=dt
        )

    # 4. Try Web Log (Apache / Nginx)
    m_web = _RE_WEB_COMBINED.match(line)
    if m_web:
        dt = _parse_web_timestamp(m_web)
        ip = m_web.group("ip")
        method = m_web.group("method")
        path = m_web.group("path")
        code = int(m_web.group("code"))
        auth_user = m_web.group("user")
        if auth_user == "-":
            auth_user = ""

        is_susp = (code in (401, 403, 404)) or (".." in path) or ("/.env" in path.lower()) or ("/admin" in path.lower())

        return NormalizedEvent(
            timestamp=dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
            source="web",
            ip=ip,
            event_type="web_error" if code >= 400 else "web_request",
            detail=f"HTTP {method} {path} returned status {code}",
            status_code=code,
            path=path,
            method=method,
            user=auth_user,
            is_suspicious=is_susp,
            raw_line=line,
            dt=dt
        )

    # Generic or malformed line
    return NormalizedEvent(
        timestamp=datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
        source="unknown",
        ip="0.0.0.0",
        event_type="malformed",
        detail="Malformed or unsupported log line format",
        status_code=None,
        path="",
        method="",
        user="",
        is_suspicious=False,
        raw_line=line,
        dt=datetime.utcnow(),
        is_malformed=True
    )

def parse_log_text(text: str) -> tuple[List[NormalizedEvent], Dict[str, Any]]:
    """Parses a multi-line log string, returning normalized events and statistics."""
    lines = text.strip().splitlines()
    events: List[NormalizedEvent] = []
    malformed_count = 0
    ssh_count = 0
    web_count = 0

    for line in lines:
        if not line.strip():
            continue
        evt = parse_line(line)
        if evt:
            if evt.is_malformed:
                malformed_count += 1
            else:
                if evt.source == "ssh":
                    ssh_count += 1
                elif evt.source == "web":
                    web_count += 1
                events.append(evt)

    # Sort events chronologically
    events.sort(key=lambda e: e.dt)

    stats = {
        "total_lines": len(lines),
        "parsed_events": len(events),
        "ssh_count": ssh_count,
        "web_count": web_count,
        "malformed_count": malformed_count
    }
    return events, stats

if __name__ == "__main__":
    test_lines = """Oct 24 10:01:05 web-prod sshd[22010]: Failed password for invalid user admin from 45.33.32.156 port 43100 ssh2
Oct 24 10:01:07 web-prod sshd[22011]: Accepted password for sysadmin from 192.168.1.15 port 43102 ssh2
45.33.32.156 - - [24/Oct/2026:10:02:00 +0000] "GET /.env HTTP/1.1" 404 153 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:10:02:02 +0000] "GET /../../etc/passwd HTTP/1.1" 400 180 "-" "curl/7.68.0"
"""
    print("=" * 60)
    print("  LogSentinel Log Normalizer & Parser Test")
    print("=" * 60)
    evts, st = parse_log_text(test_lines)
    print(f"Stats: {st}")
    for idx, e in enumerate(evts, 1):
        print(f"[{idx}] {e.timestamp} | {e.source.upper()} | {e.ip} | Suspicious={e.is_suspicious} | {e.detail}")
    print("=" * 60)
