"""
LogSentinel Response Center & Remediation Generator
Provides actionable mitigation recommendations, copyable firewall rules (UFW/iptables),
and server hardening configurations.
"""
from typing import List, Dict, Any
from datetime import datetime

def generate_firewall_remediations(threat_ips: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Generates shell scripts and hardening snippets for response center."""
    now_str = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

    ufw_lines = [
        "#!/bin/bash",
        "# LogSentinel Automated UFW Mitigation Script",
        f"# Generated: {now_str}",
        "# Review each rule prior to execution to avoid unintended lockouts.",
        ""
    ]

    iptables_lines = [
        "#!/bin/bash",
        "# LogSentinel Automated iptables Mitigation Script",
        f"# Generated: {now_str}",
        ""
    ]

    for item in threat_ips:
        ip = item.get("ip")
        vector = item.get("primary_vector", "Suspicious Activity")
        count = item.get("total_events", item.get("event_count", 0))
        comment = f"LogSentinel: {vector} ({count} events)"
        ufw_lines.append(f"sudo ufw insert 1 deny from {ip} to any comment '{comment}'")
        iptables_lines.append(f'sudo iptables -I INPUT 1 -s {ip} -j DROP -m comment --comment "{comment}"')

    nginx_hardening = """# /etc/nginx/conf.d/logsentinel_hardening.conf
# 1. Block access to sensitive configuration files and environment vars
location ~* (/\\.|\\.(env|git|yml|yaml|ini|conf|bak|sql))$ {
    deny all;
    return 404;
}

# 2. Block direct access to common admin panels if not behind VPN
location ~* /(phpmyadmin|adminer|wp-login\\.php) {
    # allow 10.0.0.0/8; # uncomment and set your office IP/VPN
    deny all;
}

# 3. Prevent path traversal attempts
if ($request_uri ~* "(\\.\\./|\\.\\.\\\\)") {
    return 400;
}
"""

    sshd_hardening = """# /etc/ssh/sshd_config recommendations:
PermitRootLogin no
MaxAuthTries 4
PasswordAuthentication no
PubkeyAuthentication yes
ClientAliveInterval 300
ClientAliveCountMax 2
"""

    return {
        "ufw_script": "\n".join(ufw_lines),
        "iptables_script": "\n".join(iptables_lines),
        "nginx_snippet": nginx_hardening,
        "sshd_snippet": sshd_hardening,
        "recommended_steps": [
            {
                "title": "Apply Temporary IP Bans",
                "detail": "Use the generated UFW or iptables commands to drop active malicious traffic from verified hostile source IPs.",
                "type": "firewall"
            },
            {
                "title": "Harden SSH Authentication",
                "detail": "Disable root password logins (PermitRootLogin no) and transition operators to Ed25519 SSH keypairs.",
                "type": "ssh"
            },
            {
                "title": "Block Sensitive Path Enumeration",
                "detail": "Configure Nginx or Apache to immediately return 404/403 on requests targeting dotfiles (.env, .git) or admin consoles.",
                "type": "web"
            },
            {
                "title": "Verify Target Usernames",
                "detail": "Check system accounts against probe targets to confirm nonexistent service users (e.g. oracle, pi, deploy) remain locked.",
                "type": "audit"
            }
        ]
    }
