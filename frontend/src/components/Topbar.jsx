import React from 'react';
import { Server, Sparkles, RefreshCw, ShieldAlert, Radio, Activity } from 'lucide-react';

export default function Topbar({
  servers,
  selectedServer,
  setSelectedServer,
  onSeedDemo,
  onRefresh,
  loading,
  summary
}) {
  return (
    <header className="topbar">
      {/* Tactical Asset Scope Selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--cyber-cyan)', fontFamily: 'var(--font-heading)', fontSize: '13px', letterSpacing: '1px', textTransform: 'uppercase' }}>
          <Server style={{ width: '15px', height: '15px' }} />
          <span>Target Asset:</span>
        </div>
        <select
          value={selectedServer}
          onChange={(e) => setSelectedServer(e.target.value)}
          className="input-control"
          style={{
            width: '240px',
            height: '32px',
            fontSize: '12px',
            padding: '0 10px',
            background: 'rgba(5, 14, 28, 0.95)',
            borderColor: 'var(--cyber-border)',
            color: '#f1f5f9'
          }}
        >
          <option value="">[ ALL MONITORED NODES ]</option>
          {servers?.map((srv) => (
            <option key={srv.id} value={srv.id}>
              {srv.name} ({srv.os_type || 'Linux'})
            </option>
          ))}
        </select>
      </div>

      {/* Cyber SOC Live Status & Telemetry Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Real-Time Defense Telemetry Tag */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '0 12px',
          backgroundColor: 'rgba(0, 230, 118, 0.1)',
          border: '1px solid var(--cyber-green)',
          boxShadow: '0 0 10px rgba(0, 230, 118, 0.25)',
          color: 'var(--cyber-green)',
          fontFamily: 'var(--font-mono)',
          fontSize: '11px',
          height: '30px',
          letterSpacing: '1px',
          textTransform: 'uppercase'
        }}>
          <span className="pulse-dot"></span>
          <span>DEFENSE RADAR: ACTIVE</span>
        </div>

        {/* 1-Click Attack Simulation */}
        <button
          onClick={onSeedDemo}
          className="btn btn-primary"
          title="Simulate multi-vector cyber attack stream"
          style={{ height: '30px', padding: '0 12px', fontSize: '11px' }}
        >
          <Sparkles style={{ width: '13px', height: '13px' }} />
          <span>Simulate Attack</span>
        </button>

        {/* Refresh Action */}
        <button
          onClick={onRefresh}
          className="btn btn-secondary"
          style={{ height: '30px', padding: '0 10px', minWidth: '32px', justifyContent: 'center' }}
          title="Refresh Cyber Telemetry"
        >
          <RefreshCw style={{ width: '13px', height: '13px', animation: loading ? 'radarSpin 1s infinite linear' : 'none' }} />
        </button>

        {/* Critical Alerts Count */}
        {summary?.alerts?.critical > 0 && (
          <div
            className="badge badge-critical"
            style={{ height: '30px', padding: '0 12px', cursor: 'pointer', fontFamily: 'var(--font-mono)' }}
            title="Active Critical Threats Detected"
          >
            <ShieldAlert style={{ width: '13px', height: '13px' }} />
            <span>{summary.alerts.critical} CRITICAL</span>
          </div>
        )}
      </div>
    </header>
  );
}
