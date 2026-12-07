"""
LogSentinel Database Layer
SQLite schema and queries with multi-tenant client isolation.
"""
import os
import sqlite3
import json
from datetime import datetime
from typing import Optional, List, Dict, Any

DB_PATH = os.path.join(os.path.dirname(__file__), "logsentinel.db")

def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # Module 17 Database Schema
    cursor.executescript("""
    CREATE TABLE IF NOT EXISTS clients (
        id TEXT PRIMARY KEY,
        org_name TEXT NOT NULL,
        plan TEXT DEFAULT 'Professional Security',
        created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT DEFAULT 'Client',
        created_at TEXT NOT NULL,
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS servers (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        name TEXT NOT NULL,
        os_type TEXT DEFAULT 'Ubuntu Linux',
        server_type TEXT DEFAULT 'Production Server',
        log_sources TEXT DEFAULT 'SSH, Apache/Nginx',
        collection_mode TEXT DEFAULT 'File Upload',
        status TEXT DEFAULT 'Active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS uploads (
        id TEXT PRIMARY KEY,
        server_id TEXT NOT NULL,
        client_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        file_size INTEGER DEFAULT 0,
        log_source TEXT DEFAULT 'mixed',
        total_lines INTEGER DEFAULT 0,
        parsed_events_count INTEGER DEFAULT 0,
        status TEXT DEFAULT 'Completed',
        error_msg TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE,
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS log_events (
        id TEXT PRIMARY KEY,
        upload_id TEXT NOT NULL,
        server_id TEXT NOT NULL,
        client_id TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        source TEXT NOT NULL,
        ip TEXT NOT NULL,
        event_type TEXT NOT NULL,
        detail TEXT,
        status_code INTEGER,
        path TEXT,
        method TEXT,
        user TEXT,
        is_suspicious INTEGER DEFAULT 0,
        raw_line TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (upload_id) REFERENCES uploads(id) ON DELETE CASCADE,
        FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE,
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS findings (
        id TEXT PRIMARY KEY,
        upload_id TEXT,
        server_id TEXT NOT NULL,
        client_id TEXT NOT NULL,
        rule_name TEXT NOT NULL,
        severity TEXT NOT NULL,
        ip TEXT NOT NULL,
        event_count INTEGER DEFAULT 1,
        first_seen TEXT NOT NULL,
        last_seen TEXT NOT NULL,
        evidence_json TEXT,
        explanation TEXT,
        recommendation TEXT,
        burst_count INTEGER DEFAULT 0,
        country TEXT DEFAULT 'Unknown',
        city TEXT DEFAULT '',
        isp TEXT DEFAULT '',
        created_at TEXT NOT NULL,
        FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE,
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS incidents (
        id TEXT PRIMARY KEY,
        client_id TEXT NOT NULL,
        server_id TEXT,
        title TEXT NOT NULL,
        ip TEXT NOT NULL,
        severity TEXT NOT NULL,
        status TEXT DEFAULT 'Open',
        findings_count INTEGER DEFAULT 1,
        events_count INTEGER DEFAULT 1,
        risk_score INTEGER DEFAULT 50,
        vectors TEXT,
        notes TEXT DEFAULT '',
        resolution_notes TEXT DEFAULT '',
        first_seen TEXT NOT NULL,
        last_seen TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS incident_events (
        id TEXT PRIMARY KEY,
        incident_id TEXT NOT NULL,
        log_event_id TEXT NOT NULL,
        FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE,
        FOREIGN KEY (log_event_id) REFERENCES log_events(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        client_id TEXT,
        user_id TEXT,
        action TEXT NOT NULL,
        target_type TEXT,
        target_id TEXT,
        details TEXT,
        ip_address TEXT,
        created_at TEXT NOT NULL
    );

    -- Indexes for high performance querying
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_servers_client ON servers(client_id);
    CREATE INDEX IF NOT EXISTS idx_uploads_server ON uploads(server_id);
    CREATE INDEX IF NOT EXISTS idx_events_client ON log_events(client_id);
    CREATE INDEX IF NOT EXISTS idx_events_server ON log_events(server_id);
    CREATE INDEX IF NOT EXISTS idx_events_ip ON log_events(ip);
    CREATE INDEX IF NOT EXISTS idx_events_suspicious ON log_events(is_suspicious);
    CREATE INDEX IF NOT EXISTS idx_findings_client ON findings(client_id);
    CREATE INDEX IF NOT EXISTS idx_findings_severity ON findings(severity);
    CREATE INDEX IF NOT EXISTS idx_incidents_client ON incidents(client_id);
    CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
    """);
    conn.commit()
    conn.close()

def log_audit(client_id: Optional[str], user_id: Optional[str], action: str, target_type: str = "", target_id: str = "", details: str = "", ip_address: str = "127.0.0.1"):
    try:
        import uuid
        conn = get_db()
        conn.execute(
            "INSERT INTO audit_logs (id, client_id, user_id, action, target_type, target_id, details, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), client_id, user_id, action, target_type, target_id, details, ip_address, datetime.utcnow().isoformat())
        )
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"Error logging audit: {e}")

if __name__ == "__main__":
    print("=" * 60)
    print("  LogSentinel SQLite Database Manager")
    print(f"  Target DB Path: {DB_PATH}")
    print("=" * 60)
    print("\n[+] Initializing database tables and indexes...")
    init_db()
    print("[OK] Schema verified.")

    # Also seed default environment if needed
    try:
        from sample_data import seed_demo_environment
        seed_demo_environment()
        print("[OK] Demo client organization and assets seeded.")
    except Exception as e:
        print(f"[!] Seeder notice: {e}")

    # Inspect table counts
    conn = get_db()
    cursor = conn.cursor()
    tables = [
        "clients", "users", "servers", "uploads",
        "log_events", "findings", "incidents", "audit_logs"
    ]
    print("\n[+] Current Database Inventory:")
    for tbl in tables:
        try:
            cursor.execute(f"SELECT COUNT(*) AS cnt FROM {tbl}")
            count = cursor.fetchone()["cnt"]
            print(f"    - {tbl:<16}: {count:>6} record(s)")
        except Exception as err:
            print(f"    - {tbl:<16}: Error ({err})")
    conn.close()
    print("\n[OK] Database is ready and operational.")
    print("=" * 60)
