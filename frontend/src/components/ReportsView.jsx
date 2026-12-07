import React, { useState, useEffect } from 'react';
import {
  FileText,
  FileSpreadsheet,
  FileCode,
  ShieldCheck
} from 'lucide-react';

export default function ReportsView({ api, user }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await api.getReports();
      setReports(res || []);
    } catch (err) {
      console.error('Failed to load reports summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleExportCsv = async () => {
    try {
      setExportingCsv(true);
      const blob = await api.exportCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ibm_logsentinel_findings_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Failed to export CSV report.');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleExportJson = async () => {
    try {
      setExportingJson(true);
      const data = await api.exportJson();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ibm_logsentinel_assessment_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Failed to export JSON report.');
    } finally {
      setExportingJson(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Carbon Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '24px' }}>
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--cds-interactive-01)', marginBottom: '4px' }}>
            Compliance & Governance
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 400, color: '#ffffff', letterSpacing: '-0.2px' }}>
            Security Audit & Compliance Reports
          </h1>
          <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Export forensic evidence, incident assessments, and perimeter telemetry in standard CSV and JSON formats.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleExportCsv}
            disabled={exportingCsv}
            className="btn btn-primary"
          >
            <span>{exportingCsv ? 'Exporting...' : 'Export CSV Findings'}</span>
            <FileSpreadsheet style={{ width: '16px', height: '16px' }} />
          </button>
          <button
            onClick={handleExportJson}
            disabled={exportingJson}
            className="btn btn-secondary"
          >
            <span>{exportingJson ? 'Exporting...' : 'Export JSON Telemetry'}</span>
            <FileCode style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      </div>

      {/* Carbon Executive Brief Card */}
      <div className="cds--tile" style={{ padding: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <ShieldCheck style={{ width: '24px', height: '24px', color: 'var(--cds-interactive-01)' }} />
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff' }}>
              Executive Compliance & Security Assessment
            </h3>
            <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>
              Client Tenant: <strong style={{ color: '#ffffff' }}>{user?.org_name}</strong> • Account: {user?.email}
            </div>
          </div>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--cds-text-secondary)', lineHeight: 1.6, marginBottom: '20px' }}>
          This security audit document compiles all ingested SSH authentication events and Apache/Nginx web server access logs. All findings are derived using explainable heuristic evaluation, sliding-window burst detection, and multi-vector IP correlation. Reports contain zero unredacted credential secrets.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1px', backgroundColor: 'var(--cds-border-subtle)' }}>
          <div style={{ backgroundColor: '#161616', padding: '16px' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)' }}>Audit Standard</span>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff', marginTop: '4px' }}>NIST CSF & CIS Controls</div>
          </div>
          <div style={{ backgroundColor: '#161616', padding: '16px' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)' }}>Tenant Partitioning</span>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--cds-support-success-text)', marginTop: '4px' }}>Enforced on Backend</div>
          </div>
          <div style={{ backgroundColor: '#161616', padding: '16px' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)' }}>Rule Heuristics</span>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--cds-interactive-01)', marginTop: '4px' }}>7 Core Heuristics</div>
          </div>
          <div style={{ backgroundColor: '#161616', padding: '16px' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)' }}>Generated Timestamp</span>
            <div style={{ fontSize: '13px', fontWeight: 500, color: '#ffffff', marginTop: '4px', fontFamily: 'var(--cds-font-mono)' }}>{new Date().toISOString().slice(0, 19)}Z</div>
          </div>
        </div>
      </div>

      {/* Carbon Table for Per-Asset Breakdown */}
      <div className="cds--tile" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--cds-border-subtle)' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>Monitored Infrastructure Audit Ledger</h3>
          <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>Inventory of analyzed servers, upload batches, and threat observations</p>
        </div>

        <table className="cyber-table">
          <thead>
            <tr>
              <th>Asset Identifier</th>
              <th>Ingestion Batches</th>
              <th>Flagged Findings</th>
              <th>Correlated Incidents</th>
              <th>Latest Activity</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((srv) => (
              <tr key={srv.server_id}>
                <td style={{ fontWeight: 600, color: '#ffffff' }}>{srv.server_name}</td>
                <td>{srv.upload_count} batches</td>
                <td style={{ color: srv.finding_count > 0 ? 'var(--cds-support-high-text)' : 'var(--cds-text-secondary)', fontWeight: 600 }}>
                  {srv.finding_count} findings
                </td>
                <td style={{ color: srv.incident_count > 0 ? 'var(--cds-support-error-text)' : 'var(--cds-text-secondary)', fontWeight: 600 }}>
                  {srv.incident_count} incidents
                </td>
                <td style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>
                  {srv.latest_activity ? new Date(srv.latest_activity).toLocaleString() : 'No uploads'}
                </td>
                <td>
                  <span className="badge badge-low" style={{ fontSize: '11px' }}>
                    AUDITED
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
