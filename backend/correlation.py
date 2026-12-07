"""
LogSentinel Correlation & Risk Prioritization Engine
Correlates findings by IP and time window into cohesive Security Incidents.
Calculates explainable risk scores combining severity, multi-vector targeting, and burst velocity.
"""
from __future__ import annotations
import uuid
import json
from datetime import datetime
from collections import defaultdict
from typing import List, Dict, Any, Tuple
from detection import Finding
from parser import NormalizedEvent

def calculate_incident_risk(findings: List[Finding], events: List[NormalizedEvent]) -> Tuple[int, str, str]:
    """
    Computes explainable risk score (0-100) and severity priority.
    Returns: (risk_score, severity, explanation_breakdown)
    """
    score = 0
    reasons = []

    # 1. Base rule weights
    rule_severities = [f.severity for f in findings]
    if "Critical" in rule_severities:
        score += 45
        reasons.append("Triggered Critical-tier rule(s)")
    elif "High" in rule_severities:
        score += 30
        reasons.append("Triggered High-tier rule(s)")
    else:
        score += 15
        reasons.append("Triggered Medium-tier rule(s)")

    # 2. Multi-vector cross-correlation bonus
    sources = {e.source for e in events}
    if "ssh" in sources and "web" in sources:
        score += 25
        reasons.append("Cross-vector correlation: Same IP actively attacked both SSH and Web services")

    # 3. Burst velocity impact
    max_burst = max([f.burst_count for f in findings], default=0)
    if max_burst >= 25:
        score += 20
        reasons.append(f"Extreme velocity spike ({max_burst} events/min)")
    elif max_burst >= 10:
        score += 10
        reasons.append(f"Elevated velocity burst ({max_burst} events/min)")

    # 4. Volume penalty
    total_events = len(events)
    if total_events >= 50:
        score += 10
        reasons.append(f"High cumulative volume ({total_events} attempts)")
    elif total_events >= 20:
        score += 5
        reasons.append(f"Repeated persistence ({total_events} attempts)")

    # Cap score at 100
    risk_score = min(score, 100)

    # Determine Priority Level
    if risk_score >= 75:
        priority = "Critical"
    elif risk_score >= 55:
        priority = "High"
    elif risk_score >= 35:
        priority = "Medium"
    else:
        priority = "Low"

    explanation = "; ".join(reasons)
    return risk_score, priority, explanation

def correlate_findings_into_incidents(
    findings: List[Finding],
    events: List[NormalizedEvent],
    client_id: str,
    server_id: str
) -> List[Dict[str, Any]]:
    """
    Groups findings by source IP into structured incidents.
    Constructs timeline and links underlying forensic evidence.
    """
    if not findings:
        return []

    # Map findings and events by IP
    ip_findings = defaultdict(list)
    for f in findings:
        ip_findings[f.ip].append(f)

    ip_events = defaultdict(list)
    for e in events:
        ip_events[e.ip].append(e)

    incidents = []
    now_str = datetime.utcnow().isoformat()

    for ip, f_list in ip_findings.items():
        rel_events = ip_events.get(ip, [])
        risk_score, priority, risk_reason = calculate_incident_risk(f_list, rel_events)

        rules = list({f.rule_name for f in f_list})
        sources = list({e.source for e in rel_events})

        # Formulate descriptive title
        if "ssh" in sources and "web" in sources:
            title = f"Multi-Vector Intrusion Attempt from {ip} ({', '.join(rules[:2])})"
        else:
            title = f"{f_list[0].rule_name} Activity from {ip}"

        first_seen = min([f.first_seen for f in f_list], default=now_str)
        last_seen = max([f.last_seen for f in f_list], default=now_str)

        incident_id = str(uuid.uuid4())
        incidents.append({
            "id": incident_id,
            "client_id": client_id,
            "server_id": server_id,
            "title": title,
            "ip": ip,
            "severity": priority,
            "status": "Open",
            "findings_count": len(f_list),
            "events_count": len(rel_events),
            "risk_score": risk_score,
            "vectors": ", ".join(sources).upper(),
            "notes": f"Automated correlation: {risk_reason}",
            "resolution_notes": "",
            "first_seen": first_seen,
            "last_seen": last_seen,
            "created_at": now_str,
            "updated_at": now_str,
            "findings": [f.__dict__ for f in f_list],
            "related_events": rel_events
        })

    # Sort by risk score descending
    incidents.sort(key=lambda i: i["risk_score"], reverse=True)
    return incidents
