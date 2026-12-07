"""
LogSentinel Security Detection Engine
Implements the 7 core detection rules with sliding-window burst detection,
GeoIP enrichment, and explainable evidence.
"""
from __future__ import annotations
from datetime import datetime, timedelta
from collections import defaultdict, deque
from dataclasses import dataclass, asdict
from typing import List, Dict, Any, Optional
import json
import urllib.request
import urllib.error

try:
    import requests
except ImportError:  # pragma: no cover - offline-safe fallback for local demo runs
    requests = None

from parser import NormalizedEvent

OFFLINE_GEO: Dict[str, Dict[str, Any]] = {
    "45.33.32.156":    {"country": "United States", "city": "Fremont",       "isp": "Linode LLC",           "lat": 37.5483, "lon": -121.9886},
    "185.220.101.4":   {"country": "Germany",        "city": "Frankfurt",     "isp": "Tor Exit Node",        "lat": 50.1188, "lon": 8.6843},
    "103.253.145.12":  {"country": "China",           "city": "Shanghai",     "isp": "China Unicom",         "lat": 31.2222, "lon": 121.4581},
    "91.240.118.172":  {"country": "Russia",          "city": "Moscow",       "isp": "JSC Mediasoft ekspert","lat": 55.7522, "lon": 37.6156},
    "198.51.100.42":   {"country": "United States",  "city": "Boston",        "isp": "TEST-NET-3",           "lat": 42.3601, "lon": -71.0589},
    "203.0.113.88":    {"country": "Australia",       "city": "Sydney",       "isp": "TEST-NET-3 APNIC",     "lat": -33.8688,"lon": 151.2093},
    "94.102.49.193":   {"country": "Netherlands",     "city": "Amsterdam",    "isp": "Serverius",            "lat": 52.3740, "lon": 4.8897},
    "179.43.128.12":   {"country": "Switzerland",     "city": "Zurich",       "isp": "Private Layer Inc",    "lat": 47.3769, "lon": 8.5417},
}

SENSITIVE_PATHS = {
    "/.env", "/wp-config.php", "/phpmyadmin", "/.git/config",
    "/config.php", "/backup.zip", "/adminer.php", "/admin",
    "/api/v1/login", "/etc/passwd", "/shell.php", "/wp-login.php"
}

PRIVILEGED_USERS = {"root", "administrator", "admin", "superuser", "system"}

@dataclass
class Finding:
    rule_name: str
    severity: str
    ip: str
    event_count: int
    first_seen: str
    last_seen: str
    evidence_json: str
    explanation: str
    recommendation: str
    burst_count: int = 0
    country: str = "Unknown"
    city: str = ""
    isp: str = ""

def resolve_geoip(ips: List[str]) -> Dict[str, Dict[str, Any]]:
    """Resolves IP addresses to geographical metadata using offline map with optional batch query."""
    result: Dict[str, Dict[str, Any]] = {}
    for ip in ips:
        if ip in OFFLINE_GEO:
            result[ip] = OFFLINE_GEO[ip]
        elif ip.startswith("192.168.") or ip.startswith("10.") or ip.startswith("172.16.") or ip == "127.0.0.1":
            result[ip] = {"country": "Internal / RFC1918", "city": "Private Network", "isp": "Local LAN", "lat": 0.0, "lon": 0.0}
    
    unknown = [ip for ip in ips if ip not in result]
    if unknown:
        try:
            if requests is not None:
                fields = "status,country,city,isp,lat,lon,query"
                payload = [{"query": ip, "fields": fields} for ip in unknown[:20]]
                resp = requests.post("http://ip-api.com/batch", json=payload, timeout=2)
                if resp.status_code == 200:
                    for item in resp.json():
                        q = item.get("query")
                        if item.get("status") == "success":
                            result[q] = {
                                "country": item.get("country", "Unknown"),
                                "city": item.get("city", ""),
                                "isp": item.get("isp", ""),
                                "lat": float(item.get("lat", 0.0)),
                                "lon": float(item.get("lon", 0.0))
                            }
            else:
                for ip_addr in unknown[:20]:
                    req = urllib.request.Request(
                        "http://ip-api.com/json/" + ip_addr + "?fields=status,country,city,isp,lat,lon,query",
                        headers={"User-Agent": "LogSentinel"},
                    )
                    with urllib.request.urlopen(req, timeout=2) as resp:
                        item = json.loads(resp.read().decode())
                    if item.get("status") == "success":
                        result[ip_addr] = {
                            "country": item.get("country", "Unknown"),
                            "city": item.get("city", ""),
                            "isp": item.get("isp", ""),
                            "lat": float(item.get("lat", 0.0)),
                            "lon": float(item.get("lon", 0.0))
                        }
        except Exception:
            pass
            
    for ip in ips:
        if ip not in result:
            result[ip] = {"country": "Unknown", "city": "", "isp": "", "lat": 0.0, "lon": 0.0}
    return result

def detect_burst_windows(events: List[NormalizedEvent], window_seconds: int = 60) -> Dict[str, int]:
    """Calculates maximum events observed in any sliding window per IP."""
    ip_events: Dict[str, List[datetime]] = defaultdict(list)
    for e in events:
        ip_events[e.ip].append(e.dt)

    ip_max_burst: Dict[str, int] = defaultdict(int)
    for ip, times in ip_events.items():
        times.sort()
        dq = deque()
        max_b = 0
        for t in times:
            dq.append(t)
            cutoff = t - timedelta(seconds=window_seconds)
            while dq and dq[0] < cutoff:
                dq.popleft()
            if len(dq) > max_b:
                max_b = len(dq)
        ip_max_burst[ip] = max_b
    return ip_max_burst

def run_detection_engine(events: List[NormalizedEvent]) -> List[Finding]:
    """Evaluates the 7 core detection rules over the normalized event stream."""
    if not events:
        return []

    findings: List[Finding] = []
    
    # 1. Group events by IP and classification
    ip_ssh_fails: Dict[str, List[NormalizedEvent]] = defaultdict(list)
    ip_invalid_users: Dict[str, List[NormalizedEvent]] = defaultdict(list)
    ip_privileged_attempts: Dict[str, List[NormalizedEvent]] = defaultdict(list)
    ip_sensitive_probes: Dict[str, List[NormalizedEvent]] = defaultdict(list)
    ip_http_errors: Dict[str, List[NormalizedEvent]] = defaultdict(list)
    ip_traversal_attempts: Dict[str, List[NormalizedEvent]] = defaultdict(list)
    ip_all_events: Dict[str, List[NormalizedEvent]] = defaultdict(list)

    for e in events:
        ip = e.ip
        ip_all_events[ip].append(e)

        if e.source == "ssh":
            if e.event_type == "ssh_failed":
                ip_ssh_fails[ip].append(e)
                if e.user and e.user.lower() in PRIVILEGED_USERS:
                    ip_privileged_attempts[ip].append(e)
            elif e.event_type == "ssh_invalid_user":
                ip_invalid_users[ip].append(e)
                ip_ssh_fails[ip].append(e)
                if e.user and e.user.lower() in PRIVILEGED_USERS:
                    ip_privileged_attempts[ip].append(e)
        elif e.source == "web":
            # Check path traversal
            p_lower = e.path.lower()
            if ".." in e.path or "..%2f" in p_lower or "%2e%2e" in p_lower or "/etc/passwd" in p_lower or "win.ini" in p_lower:
                ip_traversal_attempts[ip].append(e)
            
            # Check sensitive path
            for sp in SENSITIVE_PATHS:
                if sp in p_lower:
                    ip_sensitive_probes[ip].append(e)
                    break
            
            # Check HTTP error burst
            if e.status_code in (401, 403, 404):
                ip_http_errors[ip].append(e)

    # Calculate sliding bursts
    burst_stats = detect_burst_windows(events, window_seconds=60)
    all_flagged_ips = set()

    # Rule 1: SSH Brute-Force Pattern (>= 5 failures)
    for ip, evts in ip_ssh_fails.items():
        count = len(evts)
        if count >= 5:
            all_flagged_ips.add(ip)
            burst = burst_stats.get(ip, 0)
            sev = "Critical" if count >= 30 or burst >= 15 else ("High" if count >= 10 else "Medium")
            findings.append(Finding(
                rule_name="SSH Brute-Force Pattern",
                severity=sev,
                ip=ip,
                event_count=count,
                first_seen=evts[0].timestamp,
                last_seen=evts[-1].timestamp,
                evidence_json=json.dumps([e.raw_line for e in evts[:5]]),
                explanation=f"Observed {count} failed SSH authentication attempts (peak velocity: {burst} attempts/min).",
                recommendation="Enforce SSH key-only authentication, lower MaxAuthTries, or temporarily block source IP with firewall.",
                burst_count=burst
            ))

    # Rule 2: Invalid-User Probing (>= 3 attempts with non-existent users)
    for ip, evts in ip_invalid_users.items():
        count = len(evts)
        if count >= 3:
            all_flagged_ips.add(ip)
            users_probed = list({e.user for e in evts if e.user})[:5]
            findings.append(Finding(
                rule_name="Invalid-User Probing",
                severity="High" if count >= 10 else "Medium",
                ip=ip,
                event_count=count,
                first_seen=evts[0].timestamp,
                last_seen=evts[-1].timestamp,
                evidence_json=json.dumps([e.raw_line for e in evts[:5]]),
                explanation=f"Probed {count} times using non-existent usernames (e.g. {', '.join(users_probed)}).",
                recommendation="Disable password authentication in /etc/ssh/sshd_config and deploy fail2ban.",
                burst_count=burst_stats.get(ip, 0)
            ))

    # Rule 3: Privileged-Account Targeting (targeting root, admin, etc.)
    for ip, evts in ip_privileged_attempts.items():
        count = len(evts)
        if count >= 2:
            all_flagged_ips.add(ip)
            findings.append(Finding(
                rule_name="Privileged-Account Targeting",
                severity="Critical" if count >= 10 else "High",
                ip=ip,
                event_count=count,
                first_seen=evts[0].timestamp,
                last_seen=evts[-1].timestamp,
                evidence_json=json.dumps([e.raw_line for e in evts[:5]]),
                explanation=f"Targeted high-privilege system accounts ({count} attempts against root/admin).",
                recommendation="Set 'PermitRootLogin no' in sshd_config and verify sudoers permissions.",
                burst_count=burst_stats.get(ip, 0)
            ))

    # Rule 4: Sensitive-Path Probing (probing /.env, /wp-config, etc.)
    for ip, evts in ip_sensitive_probes.items():
        count = len(evts)
        if count >= 2:
            all_flagged_ips.add(ip)
            paths_probed = list({e.path for e in evts})[:5]
            findings.append(Finding(
                rule_name="Sensitive-Path Probing",
                severity="High" if count >= 8 else "Medium",
                ip=ip,
                event_count=count,
                first_seen=evts[0].timestamp,
                last_seen=evts[-1].timestamp,
                evidence_json=json.dumps([e.raw_line for e in evts[:5]]),
                explanation=f"Probed sensitive web application files and configuration paths ({count} requests: {', '.join(paths_probed)}).",
                recommendation="Block access to dotfiles and hidden files in Nginx/Apache configuration and review web root permissions.",
                burst_count=burst_stats.get(ip, 0)
            ))

    # Rule 5: HTTP Error Burst (unusual spike of 401/403/404)
    for ip, evts in ip_http_errors.items():
        count = len(evts)
        if count >= 10:
            all_flagged_ips.add(ip)
            burst = burst_stats.get(ip, 0)
            findings.append(Finding(
                rule_name="HTTP Error Burst",
                severity="High" if count >= 30 or burst >= 15 else "Medium",
                ip=ip,
                event_count=count,
                first_seen=evts[0].timestamp,
                last_seen=evts[-1].timestamp,
                evidence_json=json.dumps([e.raw_line for e in evts[:5]]),
                explanation=f"Generated an anomalous concentration of {count} client error responses (401/403/404) within analysis window.",
                recommendation="Review rate-limiting policies and implement automated temporary IP rate throttling.",
                burst_count=burst
            ))

    # Rule 6: Path Traversal Indicator (directory traversal patterns)
    for ip, evts in ip_traversal_attempts.items():
        count = len(evts)
        if count >= 1:
            all_flagged_ips.add(ip)
            findings.append(Finding(
                rule_name="Path Traversal Indicator",
                severity="Critical" if count >= 5 else "High",
                ip=ip,
                event_count=count,
                first_seen=evts[0].timestamp,
                last_seen=evts[-1].timestamp,
                evidence_json=json.dumps([e.raw_line for e in evts[:5]]),
                explanation=f"Detected {count} request(s) attempting directory traversal ('../' or system file escape patterns).",
                recommendation="Validate web application input sanitization and verify web server chroot/isolation.",
                burst_count=burst_stats.get(ip, 0)
            ))

    # Rule 7: Request Burst / Sliding Window Spike (>= 15 requests in 60s)
    for ip, burst in burst_stats.items():
        if burst >= 15:
            all_flagged_ips.add(ip)
            evts = ip_all_events[ip]
            findings.append(Finding(
                rule_name="Request Burst Spike",
                severity="High" if burst >= 30 else "Medium",
                ip=ip,
                event_count=len(evts),
                first_seen=evts[0].timestamp,
                last_seen=evts[-1].timestamp,
                evidence_json=json.dumps([e.raw_line for e in evts[:5]]),
                explanation=f"Velocity spike: reached {burst} requests within a single 60-second sliding window.",
                recommendation="Verify whether this IP is an automated scanner, bot, or denial-of-service tool.",
                burst_count=burst
            ))

    # GeoIP Enrichment
    geo_map = resolve_geoip(list(all_flagged_ips))
    for f in findings:
        g = geo_map.get(f.ip, {})
        f.country = g.get("country", "Unknown")
        f.city = g.get("city", "")
        f.isp = g.get("isp", "")

    return findings

if __name__ == "__main__":
    from parser import parse_log_text
    from sample_data import SAMPLE_LOG_SNIPPET
    print("=" * 60)
    print("  LogSentinel Threat Detection Engine Test")
    print("=" * 60)
    events, stats = parse_log_text(SAMPLE_LOG_SNIPPET)
    findings = run_detection_engine(events)
    print(f"[+] Evaluated {len(events)} events. Triggered {len(findings)} findings:")
    for idx, f in enumerate(findings, 1):
        print(f"[{idx}] {f.severity.upper()} | {f.rule_name} | {f.ip} ({f.country}) | {f.explanation}")
    print("=" * 60)
