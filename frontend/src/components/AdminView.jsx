import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Users,
  Clock,
  Lock,
  Database
} from 'lucide-react';

export default function AdminView({ api, user }) {
  const [clients, setClients] = useState([]);
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [cRes, aRes] = await Promise.all([
        api.getAdminClients(),
        api.getAdminAudits()
      ]);
      setClients(cRes || []);
      setAudits(aRes || []);
    } catch (err) {
      console.error('Failed to load admin telemetry:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Carbon Header */}
      <div style={{ borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <span className="badge badge-critical" style={{ fontSize: '11px' }}>
            Administrator Access Only
          </span>
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: 400, color: '#ffffff', letterSpacing: '-0.2px' }}>
          Platform Administration & Security Auditing
        </h1>
        <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
          Tenant oversight, cross-organization telemetry, system health, and immutable audit trails.
        </p>
      </div>

      {/* Carbon Summary Tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1px', backgroundColor: 'var(--cds-border-subtle)' }}>
        <div className="cds--tile" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--cds-text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>
            <span>Registered Tenants</span>
            <Users style={{ width: '16px', height: '16px', color: 'var(--cds-interactive-01)' }} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 300, color: '#ffffff', margin: '8px 0' }}>
            {clients.length}
          </div>
          <span className="badge badge-low" style={{ fontSize: '11px' }}>Active Partitioning</span>
        </div>

        <div className="cds--tile" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--cds-text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>
            <span>Audited Records</span>
            <Clock style={{ width: '16px', height: '16px', color: 'var(--cds-interactive-01)' }} />
          </div>
          <div style={{ fontSize: '32px', fontWeight: 300, color: '#ffffff', margin: '8px 0' }}>
            {audits.length}
          </div>
          <span className="badge badge-cyan" style={{ fontSize: '11px' }}>Audit Stream Active</span>
        </div>

        <div className="cds--tile" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--cds-text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>
            <span>Database Engine</span>
            <Database style={{ width: '16px', height: '16px', color: 'var(--cds-support-success)' }} />
          </div>
          <div style={{ fontSize: '20px', fontWeight: 500, color: '#ffffff', margin: '14px 0 10px 0' }}>
            SQLite 3 (WAL)
          </div>
          <span className="badge badge-low" style={{ fontSize: '11px' }}>Indexed & Optimized</span>
        </div>

        <div className="cds--tile" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--cds-text-secondary)', fontSize: '12px', textTransform: 'uppercase' }}>
            <span>Isolation Standard</span>
            <Lock style={{ width: '16px', height: '16px', color: 'var(--cds-support-high-text)' }} />
          </div>
          <div style={{ fontSize: '20px', fontWeight: 500, color: '#ffffff', margin: '14px 0 10px 0' }}>
            Enforced
          </div>
          <span className="badge badge-cyan" style={{ fontSize: '11px' }}>Strict Tenant Partition</span>
        </div>
      </div>

      {/* Registered Clients Table */}
      <div className="cds--tile" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--cds-border-subtle)' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>Registered Client Organizations</h3>
          <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>Multi-tenant organizations onboarded to IBM LogSentinel</p>
        </div>

        <table className="cyber-table">
          <thead>
            <tr>
              <th>Client Organization</th>
              <th>Subscription Plan</th>
              <th>Users</th>
              <th>Monitored Assets</th>
              <th>Log Events</th>
              <th>Findings</th>
              <th>Onboarded At</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.id}>
                <td style={{ fontWeight: 600, color: '#ffffff' }}>{c.org_name}</td>
                <td><span className="badge badge-cyan">{c.plan}</span></td>
                <td>{c.user_count}</td>
                <td>{c.server_count} nodes</td>
                <td style={{ fontFamily: 'var(--cds-font-mono)' }}>{c.event_count}</td>
                <td style={{ color: c.finding_count > 0 ? 'var(--cds-support-high-text)' : 'var(--cds-text-secondary)', fontWeight: 600 }}>
                  {c.finding_count}
                </td>
                <td style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>
                  {new Date(c.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit Trail Table */}
      <div className="cds--tile" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--cds-border-subtle)' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>Security Audit Log</h3>
          <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>Immutable log of administrative, authentication, and investigation operations</p>
        </div>

        <table className="cyber-table">
          <thead>
            <tr>
              <th>Timestamp (UTC)</th>
              <th>Operation</th>
              <th>Operator</th>
              <th>Target</th>
              <th>Details & Forensic Metadata</th>
              <th>Origin IP</th>
            </tr>
          </thead>
          <tbody>
            {audits.map((a) => (
              <tr key={a.id}>
                <td style={{ fontFamily: 'var(--cds-font-mono)', fontSize: '12px', color: 'var(--cds-text-secondary)' }}>
                  {a.created_at?.slice(0, 19).replace('T', ' ')}
                </td>
                <td>
                  <span className="badge badge-cyan" style={{ fontSize: '11px' }}>
                    {a.action}
                  </span>
                </td>
                <td style={{ fontSize: '13px', color: '#ffffff' }}>
                  {a.user_email || 'System'}
                </td>
                <td style={{ fontSize: '13px', color: 'var(--cds-text-secondary)' }}>
                  {a.target_type}
                </td>
                <td style={{ fontSize: '13px', color: '#ffffff' }}>
                  {a.details}
                </td>
                <td style={{ fontFamily: 'var(--cds-font-mono)', fontSize: '12px', color: 'var(--cds-text-secondary)' }}>
                  {a.ip_address}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
