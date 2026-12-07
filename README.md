# IBM Security LogSentinel — Real-Time Log Forensics & Threat Analysis

> **Hackathon 2026 Submission** — Enterprise cybersecurity monitoring platform built strictly according to the **IBM Carbon Design System (v11)** standard. Features real-time SSH and Web log telemetry ingestion, multi-vector threat correlation, explainable risk prioritization, and automated firewall remediation.

---

## 🛡️ Executive Summary

LogSentinel transforms fragmented server logs into cohesive, evidence-backed security investigations. Rather than a passive dashboard, LogSentinel gives each customer their own dedicated workspace with strict tenant data isolation, server management, forensic log search, explainable threat heuristics, and copyable firewall rules (UFW and iptables).

---

## 🚀 Quickstart Guide

### 1. Start the Backend API (FastAPI + SQLite)

Open a terminal in `backend/`:
```bash
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```
- **Backend API**: [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Interactive Swagger Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 2. Start the Client Portal Frontend (React + Vite)

Open a second terminal in `frontend/`:
```bash
cd frontend
npm install
npm run dev
```
- **Client Web Portal**: [http://127.0.0.1:5173](http://127.0.0.1:5173)

---

## 🔑 Pre-Seeded Demonstration Accounts

For instantaneous hackathon evaluation, click either **1-Click Login** button on the sign-in screen or enter the credentials below:

| Role | Email | Password | Scope & Privileges |
|---|---|---|---|
| **Client (SecOps Lead)** | `demo@logsentinel.io` | `password123` | Workspace, Servers, Ingest, Alerts, Incidents, Reports |
| **Administrator (Auditor)** | `admin@logsentinel.io` | `admin123` | Cross-Tenant Oversight, Health Telemetry, Audit Logs |

You can also register a brand-new organization via the **"Register Client"** tab.

---

## 🏗️ Architecture & Module Breakdown

```
LogSentinel System Architecture
┌────────────────────────────────────────────────────────┐
│               Client-Facing React Portal               │
│  Dashboard • Servers • Explorer • Alerts • Incidents   │
│             Response Center • Reports • Admin          │
└───────────────────────────┬────────────────────────────┘
                            │ REST API (Bearer JWT / PBKDF2)
┌───────────────────────────▼────────────────────────────┐
│                  FastAPI Backend Engine                │
│  - Multi-Tenant Isolation    - Ingestion Pipeline      │
│  - Normalization Engine      - GeoIP Resolution        │
└─────────────┬────────────────────────────┬─────────────┘
              │                            │
┌─────────────▼──────────────┐ ┌───────────▼─────────────┐
│ 7 Core Detection Rules     │ │ Correlation & Incidents │
│ - SSH Brute-Force Pattern  │ │ - IP + Time Window Link │
│ - Invalid-User Probing     │ │ - Cross-Vector (SSH+Web)│
│ - Privileged-Account Probe │ │ - Explainable Risk Score│
│ - Sensitive-Path Probing   │ └─────────────────────────┘
│ - HTTP Error Burst (4xx)   │
│ - Path Traversal (../)     │ ┌─────────────────────────┐
│ - 60s Sliding Burst Spike  │ │ Remediation & Exports   │
└────────────────────────────┘ │ - UFW & iptables Scripts│
                               │ - CSV & JSON Telemetry  │
                               └─────────────────────────┘
```

### Complete Implementation of the 18 Modules:

1. **Module 1 — Client Registration & Authentication**: Secure PBKDF2-HMAC-SHA256 password hashing with random per-user salt (100,000 iterations), Bearer token session management, and `Client` vs `Administrator` roles.
2. **Module 2 — Workspace & Organization Management**: Dynamic overview of servers, processed telemetry, active alerts, and unresolved incidents.
3. **Module 3 — Server Registration & Management**: Add servers with operating system (Ubuntu, Debian, CentOS, Alpine), role, log sources (SSH, Apache, Nginx), and collection mode.
4. **Module 4 — Log Upload & Collection**: Ingest log files (`.log`, `.txt`), paste raw logs, or inject pre-configured attack scenarios.
5. **Module 5 — Log Parsing & Normalization**: Regex parser normalizing SSH `auth.log` and Apache/Nginx combined access formats into standardized ISO 8601 schemas with raw line evidence preservation.
6. **Module 6 — Security Detection Engine**: Evaluates the 7 core cybersecurity rules with sliding-window velocity calculation and GeoIP enrichment.
7. **Module 7 — Event Correlation & Incident Analysis**: Connects related SSH and web observations sharing source IPs and active windows into cohesive security incidents.
8. **Module 8 — Risk Scoring & Prioritization**: Transparent, explainable 0–100 risk score breakdown based on rule severity, cross-vector presence, burst velocity, and volume.
9. **Module 9 — Client Security Dashboard**: Real-time KPI cards, SVG activity timeline, top hostile IPs with GeoIP flags, and recent incidents.
10. **Module 10 — Log Explorer**: Granular search by IP, keyword, status code, and suspicious tags with expandable raw log forensic evidence.
11. **Module 11 — Incident Management**: Detailed incident investigation view with status management (`Open`, `Investigating`, `Resolved`), chronological attack timeline, and investigator notes.
12. **Module 12 — Recommendations & Response Center**: Human-in-the-loop remediation center with copyable UFW commands, iptables DROP rules, SSH hardening, and Nginx security snippets.
13. **Module 13 — Reports & Exports**: One-click download of findings in standard CSV format and full assessment telemetry in structured JSON.
14. **Module 14 — Notifications**: Status badges, pulse indicators, and critical threat pills across the topbar and dashboard.
15. **Module 15 — Administration & Auditing**: Tenant overview table and immutable system audit log tracking operator actions.
16. **Module 16 — Backend API & Processing Service**: REST API with OpenAPI interactive documentation.
17. **Module 17 — Database & Data Management**: Thread-safe SQLite relational schema (`clients`, `users`, `servers`, `uploads`, `log_events`, `findings`, `incidents`, `audit_logs`).
18. **Module 18 — Security & Privacy Controls**: Strict client-level data isolation, input validation, and credential sanitization.

---

## 🧪 Sample Logs & Attack Datasets

The repository includes ready-to-test datasets in `sample_logs/`:
- `sample_logs/ssh_bruteforce.log`: Concentrated root and invalid user authentication bursts.
- `sample_logs/web_traversal_scan.log`: Sensitive file probes (`/.env`, `/wp-config.php`, `/.git/config`) and traversal (`/../../etc/passwd`).
- `sample_logs/multi_vector_intrusion.log`: Correlated cross-vector attack from the same hostile IP targeting both SSH and web services.
- `sample_logs/sample_10k.log`: Full 10,000-line realistic mixed traffic log.
- `sample_logs/generate_logs.py`: Configurable Python log generator.

Alternatively, use the **"Simulate Attack Stream"** button in the web portal topbar to inject attack traffic with a single click.

---

## 🏆 Hackathon Complete Workflow

1. **Sign In**: Login with demo credentials or register a new company.
2. **Register Server**: Add an infrastructure node in *My Servers*.
3. **Ingest Logs**: Upload a log file or click *Load Scenario* in *Ingest Logs*.
4. **Detect & Correlate**: Watch LogSentinel parse lines, detect threats, and build incidents.
5. **Investigate**: Open *Incidents* to inspect the chronological attack progression and add notes.
6. **Remediate**: Open *Response Center* to copy firewall rules and download ban scripts.
7. **Export**: Open *Reports* to download the compliance CSV and JSON assessment.
