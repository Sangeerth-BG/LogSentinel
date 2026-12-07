import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Globe,
  Clock,
  Terminal,
  Zap,
  ChevronDown,
  ChevronUp,
  Filter
} from 'lucide-react';

export default function AlertsView({
  servers,
  selectedServer,
  onNavigate,
  api
}) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [severityFilter, setSeverityFilter] = useState('');
  const [ruleFilter, setRuleFilter] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await api.getAlerts({
        server_id: selectedServer || undefined,
        severity: severityFilter || undefined,
        rule_name: ruleFilter || undefined
      });
      setAlerts(res || []);
    } catch (err) {
      console.error('Failed to load alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [selectedServer, severityFilter, ruleFilter]);

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Carbon Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '24px' }}>
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--cds-interactive-01)', marginBottom: '4px' }}>
            Threat Detection Engine
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 400, color: '#ffffff', letterSpacing: '-0.2px' }}>
            Security Detections & Rule Alerts
          </h1>
          <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Autonomous rule detections evaluated over SSH and Web normalized event streams.
          </p>
        </div>

        <button onClick={() => onNavigate('response')} className="btn btn-secondary">
          <span>Remediation Center</span>
          <Terminal style={{ width: '16px', height: '16px' }} />
        </button>
      </div>

      {/* Carbon Filter Bar */}
      <div className="cds--tile" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: 'var(--cds-text-placeholder)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase' }}>
            <Filter style={{ width: '13px', height: '13px' }} />
            Severity:
          </span>
          {['', 'Critical', 'High', 'Medium', 'Low'].map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              style={{
                height: '28px',
                padding: '0 12px',
                fontSize: '12px',
                fontWeight: severityFilter === sev ? 600 : 400,
                border: 'none',
                backgroundColor: severityFilter === sev ? 'var(--cds-interactive-01)' : 'var(--cds-layer-02)',
                color: severityFilter === sev ? '#ffffff' : 'var(--cds-text-secondary)',
                cursor: 'pointer'
              }}
            >
              {sev || 'All Severities'}
            </button>
          ))}
        </div>

        <select
          className="input-control"
          style={{ width: '250px', height: '32px', fontSize: '12px', padding: '0 8px' }}
          value={ruleFilter}
          onChange={(e) => setRuleFilter(e.target.value)}
        >
          <option value="">All Detection Rules (7 Core)</option>
          <option value="SSH Brute-Force Pattern">SSH Brute-Force Pattern</option>
          <option value="Invalid-User Probing">Invalid-User Probing</option>
          <option value="Privileged-Account Targeting">Privileged-Account Targeting</option>
          <option value="Sensitive-Path Probing">Sensitive-Path Probing</option>
          <option value="HTTP Error Burst">HTTP Error Burst</option>
          <option value="Path Traversal Indicator">Path Traversal Indicator</option>
          <option value="Request Burst Spike">Request Burst Spike</option>
        </select>
      </div>

      {/* Findings List in Carbon Accordion/Tile layout */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--cds-text-placeholder)' }}>
            <div className="pulse-dot" style={{ margin: '0 auto 10px' }}></div>
            Retrieving threat detections...
          </div>
        ) : alerts.length === 0 ? (
          <div className="cds--tile" style={{ padding: '60px', textAlign: 'center', color: 'var(--cds-text-placeholder)' }}>
            <ShieldAlert style={{ width: '36px', height: '36px', color: 'var(--cds-text-placeholder)', margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '16px', color: '#ffffff' }}>No security findings match active filters.</h3>
            <p style={{ fontSize: '13px', marginTop: '6px' }}>Ingest server logs or click Simulate Attack to test detection heuristics.</p>
          </div>
        ) : (
          alerts.map((alert) => {
            const isExpanded = expandedId === alert.id;
            const borderColor = 
              alert.severity === 'Critical' ? 'var(--cds-support-error)' :
              alert.severity === 'High' ? 'var(--cds-support-high)' :
              alert.severity === 'Medium' ? 'var(--cds-support-warning)' : 'var(--cds-support-success)';

            return (
              <div
                key={alert.id}
                className="cds--tile"
                style={{
                  padding: '24px',
                  borderLeft: `4px solid ${borderColor}`,
                  backgroundColor: '#262626'
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className={`badge ${
                      alert.severity === 'Critical' ? 'badge-critical' :
                      alert.severity === 'High' ? 'badge-high' :
                      alert.severity === 'Medium' ? 'badge-medium' : 'badge-low'
                    }`}>
                      {alert.severity}
                    </span>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff' }}>
                      {alert.rule_name}
                    </h3>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--cds-text-placeholder)', display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--cds-font-mono)' }}>
                      <Clock style={{ width: '13px', height: '13px' }} />
                      <span>{alert.last_seen}</span>
                    </div>

                    <button
                      onClick={() => toggleExpand(alert.id)}
                      className="btn btn-secondary"
                      style={{ minHeight: '28px', height: '28px', padding: '0 10px', fontSize: '12px' }}
                    >
                      {isExpanded ? (
                        <>Hide Evidence <ChevronUp style={{ width: '13px', height: '13px' }} /></>
                      ) : (
                        <>Inspect Evidence <ChevronDown style={{ width: '13px', height: '13px' }} /></>
                      )}
                    </button>
                  </div>
                </div>

                {/* Metadata Strip */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap', backgroundColor: '#161616', padding: '10px 14px', border: '1px solid var(--cds-border-subtle)', marginBottom: '16px', fontSize: '12px' }}>
                  <div>
                    <span style={{ color: 'var(--cds-text-placeholder)', fontSize: '11px', display: 'block', textTransform: 'uppercase' }}>Offending IP</span>
                    <span style={{ fontFamily: 'var(--cds-font-mono)', fontWeight: 600, color: '#78a9ff' }}>{alert.ip}</span>
                  </div>

                  <div>
                    <span style={{ color: 'var(--cds-text-placeholder)', fontSize: '11px', display: 'block', textTransform: 'uppercase' }}>GeoIP Country</span>
                    <span style={{ color: '#ffffff', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Globe style={{ width: '12px', height: '12px', color: 'var(--cds-text-placeholder)' }} />
                      {alert.country || 'Unknown'} {alert.city ? `(${alert.city})` : ''}
                    </span>
                  </div>

                  <div>
                    <span style={{ color: 'var(--cds-text-placeholder)', fontSize: '11px', display: 'block', textTransform: 'uppercase' }}>Network Provider</span>
                    <span style={{ color: 'var(--cds-text-secondary)' }}>{alert.isp || 'N/A'}</span>
                  </div>

                  <div>
                    <span style={{ color: 'var(--cds-text-placeholder)', fontSize: '11px', display: 'block', textTransform: 'uppercase' }}>Event Frequency</span>
                    <span style={{ color: '#ffffff', fontWeight: 600 }}>{alert.event_count} observations</span>
                  </div>

                  {alert.burst_count > 0 && (
                    <div>
                      <span style={{ color: 'var(--cds-text-placeholder)', fontSize: '11px', display: 'block', textTransform: 'uppercase' }}>Velocity Burst</span>
                      <span style={{ color: 'var(--cds-support-high-text)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Zap style={{ width: '12px', height: '12px' }} />
                        {alert.burst_count} req/min
                      </span>
                    </div>
                  )}

                  <div>
                    <span style={{ color: 'var(--cds-text-placeholder)', fontSize: '11px', display: 'block', textTransform: 'uppercase' }}>Target Asset</span>
                    <span style={{ color: '#ffffff' }}>{alert.server_name}</span>
                  </div>
                </div>

                {/* Explanation & Remediation */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px', fontSize: '13px' }}>
                  <div>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--cds-text-placeholder)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                      Heuristic Evaluation Rationale
                    </span>
                    <p style={{ color: '#ffffff', marginTop: '4px', lineHeight: 1.5 }}>
                      {alert.explanation}
                    </p>
                  </div>

                  <div>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--cds-interactive-01)', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                      Recommended Action
                    </span>
                    <p style={{ color: 'var(--cds-text-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
                      {alert.recommendation}
                    </p>
                  </div>
                </div>

                {/* Evidence Drawer */}
                {isExpanded && (
                  <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--cds-border-subtle)' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)', fontWeight: 600, marginBottom: '8px', letterSpacing: '0.5px' }}>
                      Raw Forensic Strings (Captured Observations)
                    </div>
                    {alert.evidence && alert.evidence.length > 0 ? (
                      <div className="code-block">
                        {alert.evidence.map((line, lIdx) => (
                          <div key={lIdx} style={{ whiteSpace: 'pre-wrap', marginBottom: '4px' }}>
                            {line}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ color: 'var(--cds-text-placeholder)', fontSize: '12px' }}>No raw lines captured.</div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
