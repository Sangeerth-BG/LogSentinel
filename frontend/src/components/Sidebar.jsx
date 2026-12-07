import React from 'react';
import {
  LayoutDashboard,
  Server,
  UploadCloud,
  FileSearch,
  ShieldAlert,
  Siren,
  Terminal,
  FileText,
  ShieldCheck,
  LogOut,
  Shield,
  Radio
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, user, onLogout }) {
  const navItems = [
    { id: 'dashboard', label: 'CONTROL CENTER', icon: LayoutDashboard },
    { id: 'servers', label: 'MONITORED ASSETS', icon: Server },
    { id: 'upload', label: 'LOG INGESTION', icon: UploadCloud },
    { id: 'logs', label: 'FORENSIC EXPLORER', icon: FileSearch },
    { id: 'alerts', label: 'THREAT DETECTIONS', icon: ShieldAlert },
    { id: 'incidents', label: 'INCIDENT WORKBENCH', icon: Siren },
    { id: 'response', label: 'REMEDIATION CENTER', icon: Terminal },
    { id: 'reports', label: 'COMPLIANCE AUDIT', icon: FileText },
  ];

  if (user?.role === 'Administrator') {
    navItems.push({ id: 'admin', label: 'ADMIN CONSOLE', icon: ShieldCheck });
  }

  return (
    <aside className="sidebar">
      {/* Cyber SOC Brand Header */}
      <div style={{
        height: '52px',
        padding: '0 16px',
        borderBottom: '1px solid var(--cyber-border)',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        background: 'rgba(3, 8, 18, 0.98)',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.6)'
      }}>
        <div style={{
          width: '28px',
          height: '28px',
          background: 'rgba(0, 229, 255, 0.15)',
          border: '1px solid var(--cyber-cyan)',
          boxShadow: '0 0 10px var(--cyber-cyan-glow)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}>
          <Shield style={{ width: '16px', height: '16px', color: 'var(--cyber-cyan)' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: '13px',
            letterSpacing: '2px',
            color: '#ffffff',
            textShadow: '0 0 8px rgba(0, 229, 255, 0.5)'
          }}>
            LOG<span style={{ color: 'var(--cyber-cyan)' }}>SENTINEL</span>
          </span>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            letterSpacing: '1.5px',
            color: 'var(--cyber-text-secondary)',
            textTransform: 'uppercase'
          }}>
            CYBER SOC HUD v2.6
          </span>
        </div>
      </div>

      {/* Cyber Sidenav Category */}
      <div style={{
        padding: '16px 18px 8px 18px',
        fontSize: '10px',
        fontFamily: 'var(--font-mono)',
        fontWeight: 600,
        letterSpacing: '1.5px',
        textTransform: 'uppercase',
        color: 'var(--cyber-cyan-dim)',
        display: 'flex',
        alignItems: 'center',
        gap: '6px'
      }}>
        <Radio style={{ width: '10px', height: '10px' }} />
        <span>Operations Grid</span>
      </div>

      {/* Navigation Modules */}
      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto', padding: '0 6px' }}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                height: '42px',
                padding: '0 14px',
                backgroundColor: isActive ? 'rgba(0, 229, 255, 0.12)' : 'transparent',
                border: 'none',
                borderLeft: isActive ? '3px solid var(--cyber-cyan)' : '3px solid transparent',
                boxShadow: isActive ? 'inset 0 0 14px rgba(0, 229, 255, 0.15)' : 'none',
                color: isActive ? 'var(--cyber-cyan)' : 'var(--cyber-text-secondary)',
                fontFamily: 'var(--font-heading)',
                fontSize: '13px',
                fontWeight: isActive ? 700 : 500,
                letterSpacing: '1px',
                cursor: 'pointer',
                textAlign: 'left',
                width: '100%',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'rgba(0, 229, 255, 0.05)';
                  e.currentTarget.style.color = '#ffffff';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--cyber-text-secondary)';
                }
              }}
            >
              <Icon style={{ width: '16px', height: '16px', flexShrink: 0, color: isActive ? 'var(--cyber-cyan)' : 'inherit', filter: isActive ? 'drop-shadow(0 0 6px var(--cyber-cyan))' : 'none' }} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Operator Security Profile Drawer */}
      <div style={{
        padding: '16px',
        borderTop: '1px solid var(--cyber-border)',
        background: 'rgba(3, 8, 18, 0.98)'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '12px' }}>
          <div style={{
            fontSize: '13px',
            fontFamily: 'var(--font-heading)',
            fontWeight: 700,
            letterSpacing: '0.5px',
            color: '#ffffff',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {user?.full_name || 'SecOps Commander'}
          </div>
          <div style={{
            fontSize: '11px',
            fontFamily: 'var(--font-mono)',
            color: 'var(--cyber-text-dim)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {user?.org_name || 'Apex Defense Labs'}
          </div>
          <div style={{ marginTop: '6px' }}>
            <span className={`badge ${user?.role === 'Administrator' ? 'badge-critical' : 'badge-cyan'}`} style={{ fontSize: '10px' }}>
              SEC-LEVEL: {user?.role ? user.role.toUpperCase() : 'OPERATOR'}
            </span>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="btn btn-secondary"
          style={{ width: '100%', height: '34px', fontSize: '11px', justifyContent: 'center' }}
        >
          <LogOut style={{ width: '13px', height: '13px' }} />
          <span>TERMINATE SESSION</span>
        </button>
      </div>
    </aside>
  );
}
