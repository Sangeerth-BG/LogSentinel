"""
LogSentinel Backend API Service
FastAPI REST API orchestrating multi-tenant authentication, server management,
log parsing, threat detection, correlation, incident management, and reporting.
"""
from __future__ import annotations
import os
import uuid
import json
import csv
import io
from datetime import datetime
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, Form, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse, StreamingResponse
from pydantic import BaseModel, EmailStr

from database import init_db, get_db, log_audit
from auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, require_admin
)
from parser import parse_log_text
from detection import run_detection_engine
from correlation import correlate_findings_into_incidents
from rules import generate_firewall_remediations
from sample_data import seed_demo_environment, seed_log_data_for_server, SAMPLE_LOG_SNIPPET

# Initialize DB tables on startup
init_db()
seed_demo_environment()

app = FastAPI(
    title="LogSentinel Security Platform API",
    description="Client-facing cybersecurity monitoring, SSH/Web log parsing, threat detection, and incident response engine.",
    version="2.0.0"
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------------------------------------
# Request & Response Models
# -------------------------------------------------------------
class RegisterRequest(BaseModel):
    org_name: str
    full_name: str
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str

class ServerCreateRequest(BaseModel):
    name: str
    os_type: str = "Ubuntu Linux"
    server_type: str = "Production Server"
    log_sources: str = "SSH, Apache/Nginx"
    collection_mode: str = "File Upload"

class ServerUpdateRequest(BaseModel):
    name: Optional[str] = None
    os_type: Optional[str] = None
    server_type: Optional[str] = None
    log_sources: Optional[str] = None
    collection_mode: Optional[str] = None
    status: Optional[str] = None

class IncidentUpdateRequest(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None
    resolution_notes: Optional[str] = None

# -------------------------------------------------------------
# Module 1: Authentication & Workspace
# -------------------------------------------------------------
@app.post("/api/auth/register")
def register(req: RegisterRequest):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE email = ?", (req.email,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="An account with this email address already exists.")

    now_iso = datetime.utcnow().isoformat()
    client_id = f"client_{uuid.uuid4().hex[:12]}"
    user_id = str(uuid.uuid4())
    pwd_hash, salt = hash_password(req.password)

    # Create Organization & User
    cursor.execute("INSERT INTO clients (id, org_name, plan, created_at) VALUES (?, ?, ?, ?)",
                   (client_id, req.org_name, "Standard Security", now_iso))
    cursor.execute("""
        INSERT INTO users (id, client_id, email, password_hash, salt, full_name, role, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (user_id, client_id, req.email, pwd_hash, salt, req.full_name, "Client", now_iso))

    # Create a default starting server for the client
    default_srv_id = str(uuid.uuid4())
    cursor.execute("""
        INSERT INTO servers (id, client_id, name, os_type, server_type, log_sources, collection_mode, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (default_srv_id, client_id, "Default Linux Server", "Ubuntu 22.04 LTS", "Web & Auth Server", "SSH, Apache/Nginx", "File Upload", "Active", now_iso, now_iso))

    conn.commit()
    conn.close()

    log_audit(client_id, user_id, "USER_REGISTER", "users", user_id, f"Client organization '{req.org_name}' registered.")

    token = create_access_token({"user_id": user_id, "client_id": client_id, "role": "Client"})
    return {
        "token": token,
        "user": {
            "id": user_id,
            "client_id": client_id,
            "email": req.email,
            "full_name": req.full_name,
            "role": "Client",
            "org_name": req.org_name,
            "plan": "Standard Security"
        }
    }

@app.post("/api/auth/login")
def login(req: LoginRequest):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT u.id, u.client_id, u.password_hash, u.salt, u.full_name, u.role, c.org_name, c.plan
        FROM users u
        JOIN clients c ON u.client_id = c.id
        WHERE u.email = ?
    """, (req.email,))
    row = cursor.fetchone()
    conn.close()

    if not row or not verify_password(req.password, row["salt"], row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token({"user_id": row["id"], "client_id": row["client_id"], "role": row["role"]})
    log_audit(row["client_id"], row["id"], "USER_LOGIN", "users", row["id"], "User logged in successfully.")

    return {
        "token": token,
        "user": {
            "id": row["id"],
            "client_id": row["client_id"],
            "email": req.email,
            "full_name": row["full_name"],
            "role": row["role"],
            "org_name": row["org_name"],
            "plan": row["plan"]
        }
    }

@app.get("/api/auth/me")
def get_me(user: Dict[str, Any] = Depends(get_current_user)):
    return user

# -------------------------------------------------------------
# Module 2 & 9: Client Security Dashboard
# -------------------------------------------------------------
@app.get("/api/dashboard")
def get_dashboard_summary(server_id: Optional[str] = None, user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    server_clause = " AND server_id = ?" if server_id else ""
    params = [client_id, server_id] if server_id else [client_id]

    # Registered servers count
    cursor.execute("SELECT COUNT(*) AS total FROM servers WHERE client_id = ?", (client_id,))
    total_servers = cursor.fetchone()["total"]

    # Log Events totals
    cursor.execute(f"SELECT COUNT(*) AS total, SUM(CASE WHEN source = 'ssh' THEN 1 ELSE 0 END) AS ssh_cnt, SUM(CASE WHEN source = 'web' THEN 1 ELSE 0 END) AS web_cnt FROM log_events WHERE client_id = ?{server_clause}", params)
    event_counts = cursor.fetchone()
    total_events = event_counts["total"] or 0
    ssh_events = event_counts["ssh_cnt"] or 0
    web_events = event_counts["web_cnt"] or 0

    # Findings counts by severity
    cursor.execute(f"""
        SELECT 
            COUNT(*) AS total,
            SUM(CASE WHEN severity = 'Critical' THEN 1 ELSE 0 END) AS critical_cnt,
            SUM(CASE WHEN severity = 'High' THEN 1 ELSE 0 END) AS high_cnt,
            SUM(CASE WHEN severity = 'Medium' THEN 1 ELSE 0 END) AS medium_cnt,
            SUM(CASE WHEN severity = 'Low' THEN 1 ELSE 0 END) AS low_cnt
        FROM findings WHERE client_id = ?{server_clause}
    """, params)
    finding_counts = cursor.fetchone()

    # Incidents breakdown
    cursor.execute(f"""
        SELECT 
            COUNT(*) AS total,
            SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END) AS open_cnt,
            SUM(CASE WHEN status = 'Investigating' THEN 1 ELSE 0 END) AS investigating_cnt,
            SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_cnt
        FROM incidents WHERE client_id = ?{server_clause}
    """, params)
    incident_counts = cursor.fetchone()

    # Top hostile IP addresses
    cursor.execute(f"""
        SELECT ip, country, city, isp, COUNT(*) AS finding_count, SUM(event_count) AS total_events, MAX(severity) AS highest_sev
        FROM findings WHERE client_id = ?{server_clause}
        GROUP BY ip ORDER BY total_events DESC LIMIT 6
    """, params)
    top_threat_ips = [dict(r) for r in cursor.fetchall()]

    # Recent Incidents
    cursor.execute(f"""
        SELECT id, title, ip, severity, status, risk_score, vectors, findings_count, events_count, created_at, first_seen, last_seen
        FROM incidents WHERE client_id = ?{server_clause}
        ORDER BY risk_score DESC, created_at DESC LIMIT 5
    """, params)
    recent_incidents = [dict(r) for r in cursor.fetchall()]

    # Recent Uploads
    cursor.execute(f"""
        SELECT u.id, u.server_id, s.name as server_name, u.filename, u.file_size, u.parsed_events_count, u.status, u.created_at
        FROM uploads u
        JOIN servers s ON u.server_id = s.id
        WHERE u.client_id = ?{server_clause.replace('server_id', 'u.server_id')}
        ORDER BY u.created_at DESC LIMIT 5
    """, params)
    recent_uploads = [dict(r) for r in cursor.fetchall()]

    # Timeline distribution (events grouped by 10-minute intervals or timestamps)
    cursor.execute(f"""
        SELECT substr(timestamp, 1, 16) AS time_bucket, COUNT(*) AS count,
               SUM(CASE WHEN source = 'ssh' THEN 1 ELSE 0 END) AS ssh,
               SUM(CASE WHEN source = 'web' THEN 1 ELSE 0 END) AS web
        FROM log_events WHERE client_id = ?{server_clause}
        GROUP BY time_bucket ORDER BY time_bucket ASC LIMIT 30
    """, params)
    timeline = [dict(r) for r in cursor.fetchall()]

    conn.close()

    return {
        "total_servers": total_servers,
        "total_events": total_events,
        "ssh_events": ssh_events,
        "web_events": web_events,
        "alerts": {
            "total": finding_counts["total"] or 0,
            "critical": finding_counts["critical_cnt"] or 0,
            "high": finding_counts["high_cnt"] or 0,
            "medium": finding_counts["medium_cnt"] or 0,
            "low": finding_counts["low_cnt"] or 0
        },
        "incidents": {
            "total": incident_counts["total"] or 0,
            "open": incident_counts["open_cnt"] or 0,
            "investigating": incident_counts["investigating_cnt"] or 0,
            "resolved": incident_counts["resolved_cnt"] or 0
        },
        "top_threat_ips": top_threat_ips,
        "recent_incidents": recent_incidents,
        "recent_uploads": recent_uploads,
        "timeline": timeline
    }

# -------------------------------------------------------------
# Module 3: Server Registration & Management
# -------------------------------------------------------------
@app.get("/api/servers")
def get_servers(user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT s.*, 
               (SELECT COUNT(*) FROM log_events WHERE server_id = s.id) AS event_count,
               (SELECT COUNT(*) FROM findings WHERE server_id = s.id) AS finding_count,
               (SELECT MAX(created_at) FROM uploads WHERE server_id = s.id) AS last_upload_at
        FROM servers s
        WHERE s.client_id = ?
        ORDER BY s.created_at DESC
    """, (client_id,))
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

@app.post("/api/servers")
def create_server(req: ServerCreateRequest, user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    server_id = f"srv_{uuid.uuid4().hex[:10]}"
    now_iso = datetime.utcnow().isoformat()

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO servers (id, client_id, name, os_type, server_type, log_sources, collection_mode, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (server_id, client_id, req.name, req.os_type, req.server_type, req.log_sources, req.collection_mode, "Active", now_iso, now_iso))
    conn.commit()
    conn.close()

    log_audit(client_id, user["id"], "SERVER_CREATE", "servers", server_id, f"Registered server '{req.name}'")
    return {"id": server_id, "name": req.name, "message": "Server registered successfully."}

@app.put("/api/servers/{server_id}")
def update_server(server_id: str, req: ServerUpdateRequest, user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM servers WHERE id = ? AND client_id = ?", (server_id, client_id))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Server not found or access denied.")

    updates = []
    params = []
    for k, v in req.dict(exclude_unset=True).items():
        if v is not None:
            updates.append(f"{k} = ?")
            params.append(v)

    if updates:
        updates.append("updated_at = ?")
        params.append(datetime.utcnow().isoformat())
        params.extend([server_id, client_id])
        cursor.execute(f"UPDATE servers SET {', '.join(updates)} WHERE id = ? AND client_id = ?", params)
        conn.commit()

    conn.close()
    log_audit(client_id, user["id"], "SERVER_UPDATE", "servers", server_id, "Updated server configuration")
    return {"message": "Server updated successfully."}

@app.delete("/api/servers/{server_id}")
def delete_server(server_id: str, user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name FROM servers WHERE id = ? AND client_id = ?", (server_id, client_id))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Server not found or access denied.")

    cursor.execute("DELETE FROM servers WHERE id = ? AND client_id = ?", (server_id, client_id))
    conn.commit()
    conn.close()

    log_audit(client_id, user["id"], "SERVER_DELETE", "servers", server_id, f"Deleted server '{row['name']}'")
    return {"message": f"Server '{row['name']}' and associated logs were deleted."}

# -------------------------------------------------------------
# Module 4, 5, 6, 7: Log Upload & Pipeline Ingestion
# -------------------------------------------------------------
@app.post("/api/servers/{server_id}/uploads")
async def upload_log_file(
    server_id: str,
    file: Optional[UploadFile] = File(None),
    log_text: Optional[str] = Form(None),
    source_hint: str = Form("mixed"),
    user: Dict[str, Any] = Depends(get_current_user)
):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name FROM servers WHERE id = ? AND client_id = ?", (server_id, client_id))
    srv = cursor.fetchone()
    if not srv:
        conn.close()
        raise HTTPException(status_code=404, detail="Selected server does not exist in your account.")
    conn.close()

    filename = "manual_entry.log"
    content = ""

    if file:
        filename = file.filename or "uploaded_log.log"
        # Validate file size (< 25MB for web upload)
        raw_bytes = await file.read()
        if len(raw_bytes) == 0:
            raise HTTPException(status_code=400, detail="The uploaded log file is empty.")
        if len(raw_bytes) > 25 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File exceeds maximum allowed size of 25MB.")
        try:
            content = raw_bytes.decode('utf-8', errors='replace')
        except Exception:
            raise HTTPException(status_code=400, detail="Could not decode log file into readable text.")
    elif log_text:
        content = log_text.strip()
        if not content:
            raise HTTPException(status_code=400, detail="Provided log content is empty.")
    else:
        raise HTTPException(status_code=400, detail="Please upload a log file or provide log text.")

    # 1. Parse and Normalize (Module 5)
    events, stats = parse_log_text(content)
    if not events:
        raise HTTPException(status_code=400, detail=f"No valid SSH or Apache/Nginx log lines could be recognized ({stats.get('malformed_count', 0)} malformed lines).")

    # 2. Run Detection Engine (Module 6)
    findings = run_detection_engine(events)

    # 3. Correlate Findings into Incidents with Risk Prioritization (Module 7 & 8)
    incidents = correlate_findings_into_incidents(findings, events, client_id, server_id)

    # 4. Save to Database with Client Isolation (Module 17 & 18)
    now_iso = datetime.utcnow().isoformat()
    upload_id = str(uuid.uuid4())

    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        INSERT INTO uploads (id, server_id, client_id, filename, file_size, log_source, total_lines, parsed_events_count, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (upload_id, server_id, client_id, filename, len(content.encode('utf-8')), source_hint, stats["total_lines"], stats["parsed_events"], "Completed", now_iso))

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

    for inc in incidents:
        cursor.execute("""
            INSERT INTO incidents (id, client_id, server_id, title, ip, severity, status, findings_count, events_count, risk_score, vectors, notes, resolution_notes, first_seen, last_seen, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            inc["id"], client_id, server_id, inc["title"], inc["ip"], inc["severity"], inc["status"],
            inc["findings_count"], inc["events_count"], inc["risk_score"], inc["vectors"], inc["notes"],
            inc["resolution_notes"], inc["first_seen"], inc["last_seen"], inc["created_at"], inc["updated_at"]
        ))
        for rel_e in inc.get("related_events", []):
            eid = event_id_map.get(rel_e.raw_line)
            if eid:
                cursor.execute("INSERT INTO incident_events (id, incident_id, log_event_id) VALUES (?, ?, ?)",
                               (str(uuid.uuid4()), inc["id"], eid))

    conn.commit()
    conn.close()

    log_audit(client_id, user["id"], "LOG_UPLOAD", "uploads", upload_id, f"Uploaded {filename}: {stats['parsed_events']} events, {len(findings)} findings, {len(incidents)} incidents.")

    return {
        "upload_id": upload_id,
        "filename": filename,
        "total_lines": stats["total_lines"],
        "parsed_events": stats["parsed_events"],
        "findings_detected": len(findings),
        "incidents_created": len(incidents),
        "status": "Completed",
        "message": "Log processed, parsed, normalized, and analyzed successfully."
    }

# -------------------------------------------------------------
# Module 10: Log Explorer (Search & Filter)
# -------------------------------------------------------------
@app.get("/api/logs")
def get_logs(
    server_id: Optional[str] = None,
    ip: Optional[str] = None,
    source: Optional[str] = None,
    status_code: Optional[int] = None,
    search: Optional[str] = None,
    suspicious_only: bool = False,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    user: Dict[str, Any] = Depends(get_current_user)
):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    conditions = ["e.client_id = ?"]
    params: List[Any] = [client_id]

    if server_id:
        conditions.append("e.server_id = ?")
        params.append(server_id)
    if ip:
        conditions.append("e.ip LIKE ?")
        params.append(f"%{ip}%")
    if source:
        conditions.append("e.source = ?")
        params.append(source)
    if status_code:
        conditions.append("e.status_code = ?")
        params.append(status_code)
    if suspicious_only:
        conditions.append("e.is_suspicious = 1")
    if search:
        conditions.append("(e.raw_line LIKE ? OR e.path LIKE ? OR e.detail LIKE ? OR e.user LIKE ?)")
        search_param = f"%{search}%"
        params.extend([search_param, search_param, search_param, search_param])

    where_clause = " WHERE " + " AND ".join(conditions)

    # Count total
    cursor.execute(f"SELECT COUNT(*) AS total FROM log_events e {where_clause}", params)
    total_count = cursor.fetchone()["total"]

    # Paginated select
    offset = (page - 1) * page_size
    select_query = f"""
        SELECT e.id, e.timestamp, e.source, e.ip, e.event_type, e.detail, e.status_code, e.path, e.method, e.user, e.is_suspicious, e.raw_line, s.name as server_name
        FROM log_events e
        JOIN servers s ON e.server_id = s.id
        {where_clause}
        ORDER BY e.timestamp DESC
        LIMIT ? OFFSET ?
    """
    params.extend([page_size, offset])
    cursor.execute(select_query, params)
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()

    return {
        "total": total_count,
        "page": page,
        "page_size": page_size,
        "pages": (total_count + page_size - 1) // page_size if total_count > 0 else 1,
        "items": rows
    }

# -------------------------------------------------------------
# Module 6 & 8: Security Alerts / Findings
# -------------------------------------------------------------
@app.get("/api/alerts")
def get_alerts(
    server_id: Optional[str] = None,
    severity: Optional[str] = None,
    rule_name: Optional[str] = None,
    ip: Optional[str] = None,
    user: Dict[str, Any] = Depends(get_current_user)
):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    conditions = ["f.client_id = ?"]
    params: List[Any] = [client_id]

    if server_id:
        conditions.append("f.server_id = ?")
        params.append(server_id)
    if severity:
        conditions.append("f.severity = ?")
        params.append(severity)
    if rule_name:
        conditions.append("f.rule_name = ?")
        params.append(rule_name)
    if ip:
        conditions.append("f.ip LIKE ?")
        params.append(f"%{ip}%")

    where_clause = " WHERE " + " AND ".join(conditions)
    cursor.execute(f"""
        SELECT f.*, s.name as server_name
        FROM findings f
        JOIN servers s ON f.server_id = s.id
        {where_clause}
        ORDER BY 
            CASE f.severity 
                WHEN 'Critical' THEN 1 
                WHEN 'High' THEN 2 
                WHEN 'Medium' THEN 3 
                ELSE 4 
            END,
            f.last_seen DESC
    """, params)
    rows = [dict(r) for r in cursor.fetchall()]
    for r in rows:
        if r.get("evidence_json"):
            try:
                r["evidence"] = json.loads(r["evidence_json"])
            except Exception:
                r["evidence"] = []
    conn.close()
    return rows

# -------------------------------------------------------------
# Module 7 & 11: Incident Management & Investigation
# -------------------------------------------------------------
@app.get("/api/incidents")
def get_incidents(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    user: Dict[str, Any] = Depends(get_current_user)
):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    conditions = ["i.client_id = ?"]
    params: List[Any] = [client_id]

    if status:
        conditions.append("i.status = ?")
        params.append(status)
    if severity:
        conditions.append("i.severity = ?")
        params.append(severity)

    where_clause = " WHERE " + " AND ".join(conditions)
    cursor.execute(f"""
        SELECT i.*, s.name as server_name
        FROM incidents i
        LEFT JOIN servers s ON i.server_id = s.id
        {where_clause}
        ORDER BY i.risk_score DESC, i.created_at DESC
    """, params)
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return rows

@app.get("/api/incidents/{incident_id}")
def get_incident_detail(incident_id: str, user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT i.*, s.name as server_name
        FROM incidents i
        LEFT JOIN servers s ON i.server_id = s.id
        WHERE i.id = ? AND i.client_id = ?
    """, (incident_id, client_id))
    inc = cursor.fetchone()
    if not inc:
        conn.close()
        raise HTTPException(status_code=404, detail="Incident not found or unauthorized.")

    inc_dict = dict(inc)

    # Get associated findings
    cursor.execute("""
        SELECT f.* FROM findings f
        WHERE f.client_id = ? AND f.ip = ?
        ORDER BY f.created_at DESC
    """, (client_id, inc_dict["ip"]))
    findings = [dict(r) for r in cursor.fetchall()]
    for f in findings:
        if f.get("evidence_json"):
            try:
                f["evidence"] = json.loads(f["evidence_json"])
            except Exception:
                f["evidence"] = []

    # Get timeline events associated with this incident
    cursor.execute("""
        SELECT e.* FROM log_events e
        JOIN incident_events ie ON e.id = ie.log_event_id
        WHERE ie.incident_id = ?
        ORDER BY e.timestamp ASC
    """, (incident_id,))
    events = [dict(r) for r in cursor.fetchall()]

    # If none linked through junction, fetch by IP
    if not events:
        cursor.execute("""
            SELECT * FROM log_events
            WHERE client_id = ? AND ip = ?
            ORDER BY timestamp ASC LIMIT 50
        """, (client_id, inc_dict["ip"]))
        events = [dict(r) for r in cursor.fetchall()]

    conn.close()
    inc_dict["findings"] = findings
    inc_dict["events"] = events
    return inc_dict

@app.patch("/api/incidents/{incident_id}")
def update_incident(incident_id: str, req: IncidentUpdateRequest, user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, status FROM incidents WHERE id = ? AND client_id = ?", (incident_id, client_id))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Incident not found.")

    updates = []
    params = []
    if req.status:
        if req.status not in ("Open", "Investigating", "Resolved"):
            raise HTTPException(status_code=400, detail="Status must be 'Open', 'Investigating', or 'Resolved'")
        updates.append("status = ?")
        params.append(req.status)
    if req.notes is not None:
        updates.append("notes = ?")
        params.append(req.notes)
    if req.resolution_notes is not None:
        updates.append("resolution_notes = ?")
        params.append(req.resolution_notes)

    if updates:
        updates.append("updated_at = ?")
        params.append(datetime.utcnow().isoformat())
        params.extend([incident_id, client_id])
        cursor.execute(f"UPDATE incidents SET {', '.join(updates)} WHERE id = ? AND client_id = ?", params)
        conn.commit()

    conn.close()
    log_audit(client_id, user["id"], "INCIDENT_UPDATE", "incidents", incident_id, f"Incident updated: status={req.status or row['status']}")
    return {"message": "Incident status and notes updated successfully."}

# -------------------------------------------------------------
# Module 12: Recommendations & Response Center
# -------------------------------------------------------------
@app.get("/api/recommendations")
def get_recommendations(user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT ip, MAX(rule_name) as primary_vector, SUM(event_count) as total_events
        FROM findings WHERE client_id = ?
        GROUP BY ip ORDER BY total_events DESC LIMIT 15
    """, (client_id,))
    threat_ips = [dict(r) for r in cursor.fetchall()]
    conn.close()

    remediations = generate_firewall_remediations(threat_ips)
    remediations["threat_ips"] = threat_ips
    return remediations

# -------------------------------------------------------------
# Module 13: Reports & Exports
# -------------------------------------------------------------
@app.get("/api/reports")
def get_reports_summary(user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT s.id as server_id, s.name as server_name,
               COUNT(DISTINCT u.id) as upload_count,
               COUNT(DISTINCT f.id) as finding_count,
               COUNT(DISTINCT i.id) as incident_count,
               MAX(u.created_at) as latest_activity
        FROM servers s
        LEFT JOIN uploads u ON s.id = u.server_id
        LEFT JOIN findings f ON s.id = f.server_id
        LEFT JOIN incidents i ON s.id = i.server_id
        WHERE s.client_id = ?
        GROUP BY s.id
    """, (client_id,))
    reports = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return reports

@app.get("/api/reports/export-csv")
def export_csv_report(user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT f.rule_name, f.severity, f.ip, f.event_count, f.burst_count, f.country, f.city, f.isp,
               f.first_seen, f.last_seen, f.explanation, f.recommendation, s.name as server_name
        FROM findings f
        JOIN servers s ON f.server_id = s.id
        WHERE f.client_id = ?
        ORDER BY f.last_seen DESC
    """, (client_id,))
    findings = cursor.fetchall()
    conn.close()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Server", "Rule Name", "Severity", "Source IP", "Event Count",
        "Peak Burst (1-min)", "Country", "City", "ISP", "First Seen",
        "Last Seen", "Explanation", "Suggested Remediation"
    ])
    for f in findings:
        writer.writerow([
            f["server_name"], f["rule_name"], f["severity"], f["ip"], f["event_count"],
            f["burst_count"], f["country"], f["city"], f["isp"], f["first_seen"],
            f["last_seen"], f["explanation"], f["recommendation"]
        ])

    log_audit(client_id, user["id"], "REPORT_EXPORT_CSV", "reports", "", "Exported findings CSV report")
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=logsentinel_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"}
    )

@app.get("/api/reports/export-json")
def export_json_report(user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM findings WHERE client_id = ?", (client_id,))
    findings = [dict(r) for r in cursor.fetchall()]
    cursor.execute("SELECT * FROM incidents WHERE client_id = ?", (client_id,))
    incidents = [dict(r) for r in cursor.fetchall()]
    conn.close()

    export_obj = {
        "generated_at": datetime.utcnow().isoformat(),
        "client_id": client_id,
        "organization": user.get("org_name"),
        "total_findings": len(findings),
        "total_incidents": len(incidents),
        "findings": findings,
        "incidents": incidents
    }

    log_audit(client_id, user["id"], "REPORT_EXPORT_JSON", "reports", "", "Exported analysis JSON report")
    return JSONResponse(content=export_obj)

# -------------------------------------------------------------
# Module 15: Administration & Audit Logging
# -------------------------------------------------------------
@app.get("/api/admin/clients")
def get_all_clients(admin_user: Dict[str, Any] = Depends(require_admin)):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT c.*, 
               (SELECT COUNT(*) FROM users WHERE client_id = c.id) as user_count,
               (SELECT COUNT(*) FROM servers WHERE client_id = c.id) as server_count,
               (SELECT COUNT(*) FROM log_events WHERE client_id = c.id) as event_count,
               (SELECT COUNT(*) FROM findings WHERE client_id = c.id) as finding_count
        FROM clients c
        ORDER BY c.created_at DESC
    """)
    clients = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return clients

@app.get("/api/admin/audits")
def get_audit_logs(admin_user: Dict[str, Any] = Depends(require_admin)):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT a.*, u.email as user_email, c.org_name
        FROM audit_logs a
        LEFT JOIN users u ON a.user_id = u.id
        LEFT JOIN clients c ON a.client_id = c.id
        ORDER BY a.created_at DESC LIMIT 100
    """)
    logs = [dict(r) for r in cursor.fetchall()]
    conn.close()
    return logs

# -------------------------------------------------------------
# Live Simulation & Demo Seeding Helper
# -------------------------------------------------------------
@app.post("/api/sample-data/seed")
def seed_demo(user: Dict[str, Any] = Depends(get_current_user)):
    client_id = user["client_id"]
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM servers WHERE client_id = ? LIMIT 1", (client_id,))
    srv = cursor.fetchone()
    if not srv:
        # Create server first
        srv_id = f"srv_{uuid.uuid4().hex[:10]}"
        now_iso = datetime.utcnow().isoformat()
        cursor.execute("""
            INSERT INTO servers (id, client_id, name, os_type, server_type, log_sources, collection_mode, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (srv_id, client_id, "Demo Security Gateway", "Ubuntu 22.04 LTS", "Web & Auth Server", "SSH, Nginx", "File Upload", "Active", now_iso, now_iso))
        conn.commit()
    else:
        srv_id = srv["id"]
    conn.close()

    seed_log_data_for_server(client_id, srv_id, SAMPLE_LOG_SNIPPET, "demo_recon_attack.log")
    log_audit(client_id, user["id"], "SAMPLE_DATA_SEED", "servers", srv_id, "Loaded realistic demo attack dataset")
    return {"message": "Sample demonstration data loaded successfully!"}
