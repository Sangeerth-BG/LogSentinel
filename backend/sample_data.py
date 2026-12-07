"""
LogSentinel Sample Data & Demo Seeder
Generates realistic seed accounts, registered servers, and multi-vector log streams
for instant demonstration and testing.
"""
import uuid
from datetime import datetime, timedelta
import random
from database import get_db
from auth import hash_password
from parser import parse_log_text
from detection import run_detection_engine
from correlation import correlate_findings_into_incidents

SAMPLE_LOG_SNIPPET = """Oct 24 08:14:02 web-prod-01 sshd[12480]: Failed password for invalid user admin from 45.33.32.156 port 41234 ssh2
Oct 24 08:14:04 web-prod-01 sshd[12481]: Failed password for invalid user admin from 45.33.32.156 port 41236 ssh2
Oct 24 08:14:07 web-prod-01 sshd[12482]: Failed password for root from 45.33.32.156 port 41238 ssh2
Oct 24 08:14:10 web-prod-01 sshd[12483]: Failed password for root from 45.33.32.156 port 41240 ssh2
Oct 24 08:14:12 web-prod-01 sshd[12484]: Failed password for root from 45.33.32.156 port 41242 ssh2
Oct 24 08:14:15 web-prod-01 sshd[12485]: Failed password for root from 45.33.32.156 port 41244 ssh2
Oct 24 08:14:18 web-prod-01 sshd[12486]: Failed password for oracle from 45.33.32.156 port 41246 ssh2
Oct 24 08:14:21 web-prod-01 sshd[12487]: Failed password for test from 45.33.32.156 port 41248 ssh2
45.33.32.156 - - [24/Oct/2026:08:15:30 +0000] "GET /.env HTTP/1.1" 404 162 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:08:15:32 +0000] "GET /wp-config.php HTTP/1.1" 404 162 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:08:15:34 +0000] "GET /phpmyadmin HTTP/1.1" 403 218 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:08:15:36 +0000] "GET /adminer.php HTTP/1.1" 404 162 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:08:15:38 +0000] "GET /../../etc/passwd HTTP/1.1" 400 180 "-" "curl/7.68.0"
185.220.101.4 - - [24/Oct/2026:08:20:01 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:03 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:05 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:08 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:10 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:12 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:14 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:16 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:18 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:20 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:08:20:22 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
103.253.145.12 - - [24/Oct/2026:08:25:00 +0000] "GET / HTTP/1.1" 200 4521 "-" "Go-http-client/1.1"
103.253.145.12 - - [24/Oct/2026:08:25:01 +0000] "GET /.git/config HTTP/1.1" 404 162 "-" "Go-http-client/1.1"
103.253.145.12 - - [24/Oct/2026:08:25:02 +0000] "GET /backup.zip HTTP/1.1" 404 162 "-" "Go-http-client/1.1"
103.253.145.12 - - [24/Oct/2026:08:25:03 +0000] "GET /config.php HTTP/1.1" 404 162 "-" "Go-http-client/1.1"
Oct 24 08:30:15 web-prod-01 sshd[12510]: Failed password for invalid user deploy from 91.240.118.172 port 50212 ssh2
Oct 24 08:30:17 web-prod-01 sshd[12511]: Failed password for invalid user git from 91.240.118.172 port 50214 ssh2
Oct 24 08:30:19 web-prod-01 sshd[12512]: Failed password for invalid user jenkins from 91.240.118.172 port 50216 ssh2
Oct 24 08:30:22 web-prod-01 sshd[12513]: Failed password for invalid user postgres from 91.240.118.172 port 50218 ssh2
Oct 24 08:30:25 web-prod-01 sshd[12514]: Failed password for root from 91.240.118.172 port 50220 ssh2
Oct 24 08:30:28 web-prod-01 sshd[12515]: Failed password for root from 91.240.118.172 port 50222 ssh2
192.168.1.15 - - [24/Oct/2026:08:40:01 +0000] "GET /api/health HTTP/1.1" 200 64 "-" "UptimeRobot/2.0"
192.168.1.20 - - [24/Oct/2026:08:41:22 +0000] "GET /dashboard HTTP/1.1" 200 8120 "-" "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
Oct 24 08:42:00 web-prod-01 sshd[12588]: Accepted publickey for devops from 192.168.1.20 port 52410 ssh2
"""

def seed_demo_environment():
    """Initializes the database and seeds default demonstration accounts and servers."""
    conn = get_db()
    cursor = conn.cursor()

    # Check if client exists
    cursor.execute("SELECT id FROM clients WHERE id = 'client_sentinel_demo'")
    if cursor.fetchone():
        conn.close()
        return

    now_iso = datetime.utcnow().isoformat()

    # 1. Seed Demo Client Organization
    client_id = "client_sentinel_demo"
    cursor.execute(
        "INSERT INTO clients (id, org_name, plan, created_at) VALUES (?, ?, ?, ?)",
        (client_id, "Apex Cyber Defense Labs", "Enterprise Security Plan", now_iso)
    )

    # 2. Seed Client User
    pwd_hash, salt = hash_password("password123")
    user_id = str(uuid.uuid4())
    cursor.execute(
        "INSERT INTO users (id, client_id, email, password_hash, salt, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (user_id, client_id, "demo@logsentinel.io", pwd_hash, salt, "Sarah Connor (SecOps Lead)", "Client", now_iso)
    )

    # 3. Seed Platform Administrator
    admin_hash, admin_salt = hash_password("admin123")
    cursor.execute(
        "INSERT INTO users (id, client_id, email, password_hash, salt, full_name, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (str(uuid.uuid4()), client_id, "admin@logsentinel.io", admin_hash, admin_salt, "System Administrator", "Administrator", now_iso)
    )

    # 4. Seed Registered Servers
    server1_id = "srv_prod_web_01"
    server2_id = "srv_api_gateway_02"
    server3_id = "srv_auth_bastion_03"

    cursor.execute("""
        INSERT INTO servers (id, client_id, name, os_type, server_type, log_sources, collection_mode, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (server1_id, client_id, "Production Web Gateway", "Ubuntu 22.04 LTS", "Web & Reverse Proxy", "SSH, Nginx", "File Upload", "Active", now_iso, now_iso))

    cursor.execute("""
        INSERT INTO servers (id, client_id, name, os_type, server_type, log_sources, collection_mode, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (server2_id, client_id, "Core API Gateway Node", "Debian 12 Bookworm", "Application API", "SSH, Apache", "File Upload", "Active", now_iso, now_iso))

    cursor.execute("""
        INSERT INTO servers (id, client_id, name, os_type, server_type, log_sources, collection_mode, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (server3_id, client_id, "SSH Bastion & Auth Node", "Alpine Linux 3.19", "Bastion Host", "SSH", "Future Agent", "Monitoring", now_iso, now_iso))

    conn.commit()
    conn.close()

    # Seed realistic upload and findings for server1
    seed_log_data_for_server(client_id, server1_id, SAMPLE_LOG_SNIPPET, "gateway_auth_access.log")

def seed_log_data_for_server(client_id: str, server_id: str, log_text: str, filename: str):
    """Parses log text, detects threats, correlates incidents, and saves them to SQLite."""
    events, stats = parse_log_text(log_text)
    findings = run_detection_engine(events)
    incidents = correlate_findings_into_incidents(findings, events, client_id, server_id)

    conn = get_db()
    cursor = conn.cursor()
    now_iso = datetime.utcnow().isoformat()
    upload_id = str(uuid.uuid4())

    # Record Upload
    cursor.execute("""
        INSERT INTO uploads (id, server_id, client_id, filename, file_size, log_source, total_lines, parsed_events_count, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (upload_id, server_id, client_id, filename, len(log_text.encode('utf-8')), "SSH & Web Combined", stats["total_lines"], stats["parsed_events"], "Completed", now_iso))

    # Record Log Events
    event_id_map = {}
    for e in events:
        eid = str(uuid.uuid4())
        event_id_map[e.raw_line] = eid
        cursor.execute("""
            INSERT INTO log_events (id, upload_id, server_id, client_id, timestamp, source, ip, event_type, detail, status_code, path, method, user, is_suspicious, raw_line, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            eid, upload_id, server_id, client_id, e.timestamp, e.source, e.ip, e.event_type,
            e.detail, e.status_code, e.path, e.method, e.user, 1 if e.is_suspicious else 0, e.raw_line, now_iso
        ))

    # Record Findings
    for f in findings:
        fid = str(uuid.uuid4())
        cursor.execute("""
            INSERT INTO findings (id, upload_id, server_id, client_id, rule_name, severity, ip, event_count, first_seen, last_seen, evidence_json, explanation, recommendation, burst_count, country, city, isp, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            fid, upload_id, server_id, client_id, f.rule_name, f.severity, f.ip, f.event_count,
            f.first_seen, f.last_seen, f.evidence_json, f.explanation, f.recommendation, f.burst_count,
            f.country, f.city, f.isp, now_iso
        ))

    # Record Incidents and link events
    for inc in incidents:
        cursor.execute("""
            INSERT INTO incidents (id, client_id, server_id, title, ip, severity, status, findings_count, events_count, risk_score, vectors, notes, resolution_notes, first_seen, last_seen, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            inc["id"], client_id, server_id, inc["title"], inc["ip"], inc["severity"], inc["status"],
            inc["findings_count"], inc["events_count"], inc["risk_score"], inc["vectors"], inc["notes"],
            inc["resolution_notes"], inc["first_seen"], inc["last_seen"], inc["created_at"], inc["updated_at"]
        ))

        # Link related events
        for rel_e in inc.get("related_events", []):
            eid = event_id_map.get(rel_e.raw_line)
            if eid:
                cursor.execute("""
                    INSERT INTO incident_events (id, incident_id, log_event_id)
                    VALUES (?, ?, ?)
                """, (str(uuid.uuid4()), inc["id"], eid))

    conn.commit()
    conn.close()
