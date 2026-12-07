import React, { useState, useEffect } from 'react';
import {
  Siren,
  Clock,
  CheckCircle2,
  Save,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';

export default function IncidentsView({
  servers,
  selectedIncidentId,
  onClearSelectedIncident,
  onNavigate,
  api
}) {
  const [incidents, setIncidents] = useState([]);
  const [activeIncident, setActiveIncident] = useState(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');

  const [statusDraft, setStatusDraft] = useState('Open');
  const [notesDraft, setNotesDraft] = useState('');
  const [resolutionDraft, setResolutionDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchIncidents = async () => {
    try {
      setLoadingList(true);
      const res = await api.getIncidents(statusFilter || undefined, severityFilter || undefined);
      setIncidents(res || []);
    } catch (err) {
      console.error('Failed to load incidents:', err);
    } finally {
      setLoadingList(false);
    }
  };

  const fetchIncidentDetail = async (id) => {
    try {
      setLoadingDetail(true);
      const res = await api.getIncidentDetail(id);
      setActiveIncident(res);
      setStatusDraft(res.status || 'Open');
      setNotesDraft(res.notes || '');
      setResolutionDraft(res.resolution_notes || '');
      setSaveSuccess(false);
    } catch (err) {
      console.error('Failed to load incident detail:', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, [statusFilter, severityFilter]);

  useEffect(() => {
    if (selectedIncidentId) {
      fetchIncidentDetail(selectedIncidentId);
    }
  }, [selectedIncidentId]);

  const handleSelectIncident = (id) => {
    fetchIncidentDetail(id);
  };

  const handleSaveIncidentUpdates = async () => {
    if (!activeIncident) return;
    try {
      setSavingNotes(true);
      await api.updateIncident(activeIncident.id, {
        status: statusDraft,
        notes: notesDraft,
        resolution_notes: resolutionDraft
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      fetchIncidents();
      fetchIncidentDetail(activeIncident.id);
    } catch (err) {
      alert(err.message || 'Failed to update incident.');
    } finally {
      setSavingNotes(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Carbon Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '24px' }}>
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--cds-interactive-01)', marginBottom: '4px' }}>
            Security Operations Workbench
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 400, color: '#ffffff', letterSpacing: '-0.2px' }}>
            Incident Management & Forensic Workbench
          </h1>
          <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Correlated multi-vector attacks, chronological progression timelines, and audit tracking.
          </p>
        </div>

        {activeIncident && (
          <button
            onClick={() => { setActiveIncident(null); if (onClearSelectedIncident) onClearSelectedIncident(); }}
            className="btn btn-secondary"
          >
            <ChevronLeft style={{ width: '16px', height: '16px' }} />
            <span>Return to Incident Catalog</span>
          </button>
        )}
      </div>

      {!activeIncident ? (
        /* Incident Catalog */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Carbon Filter Bar */}
          <div className="cds--tile" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
              {['', 'Open', 'Investigating', 'Resolved'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  style={{
                    height: '28px',
                    padding: '0 12px',
                    fontSize: '12px',
                    fontWeight: statusFilter === st ? 600 : 400,
                    border: 'none',
                    backgroundColor: statusFilter === st ? 'var(--cds-interactive-01)' : 'var(--cds-layer-02)',
                    color: statusFilter === st ? '#ffffff' : 'var(--cds-text-secondary)',
                    cursor: 'pointer'
                  }}
                >
                  {st || 'All Statuses'}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '4px' }}>
              {['', 'Critical', 'High', 'Medium'].map((sev) => (
                <button
                  key={sev}
                  onClick={() => setSeverityFilter(sev)}
                  style={{
                    height: '28px',
                    padding: '0 10px',
                    fontSize: '12px',
                    fontWeight: severityFilter === sev ? 600 : 400,
                    border: 'none',
                    backgroundColor: severityFilter === sev ? '#525252' : 'transparent',
                    color: severityFilter === sev ? '#ffffff' : 'var(--cds-text-placeholder)',
                    cursor: 'pointer'
                  }}
                >
                  {sev || 'All Priorities'}
                </button>
              ))}
            </div>
          </div>

          {/* Incident Tiles */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {loadingList ? (
              <div style={{ padding: '60px', textAlign: 'center', color: 'var(--cds-text-placeholder)' }}>
                <div className="pulse-dot" style={{ margin: '0 auto 10px' }}></div>
                Querying incident catalog...
              </div>
            ) : incidents.length === 0 ? (
              <div className="cds--tile" style={{ padding: '60px', textAlign: 'center', color: 'var(--cds-text-placeholder)' }}>
                <Siren style={{ width: '36px', height: '36px', color: 'var(--cds-text-placeholder)', margin: '0 auto 12px' }} />
                <h3 style={{ fontSize: '16px', color: '#ffffff' }}>No active incidents match query criteria.</h3>
              </div>
            ) : (
              incidents.map((inc) => (
                <div
                  key={inc.id}
                  onClick={() => handleSelectIncident(inc.id)}
                  className="cds--tile clickable"
                  style={{
                    padding: '20px 24px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px',
                    backgroundColor: '#262626'
                  }}
                >
                  <div style={{ maxWidth: '70%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span className={`badge ${
                        inc.severity === 'Critical' ? 'badge-critical' :
                        inc.severity === 'High' ? 'badge-high' : 'badge-medium'
                      }`}>
                        {inc.severity}
                      </span>
                      <span className={`badge ${
                        inc.status === 'Resolved' ? 'badge-low' :
                        inc.status === 'Investigating' ? 'badge-high' : 'badge-cyan'
                      }`}>
                        {inc.status}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--cds-text-placeholder)' }}>
                        Vectors: <strong style={{ color: '#ffffff' }}>{inc.vectors}</strong>
                      </span>
                    </div>

                    <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#ffffff', marginBottom: '6px' }}>
                      {inc.title}
                    </h3>

                    <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontFamily: 'var(--cds-font-mono)', color: 'var(--cds-interactive-01)' }}>{inc.ip}</span>
                      <span>•</span>
                      <span>{inc.events_count} Correlated Events</span>
                      <span>•</span>
                      <span>First Seen: {new Date(inc.first_seen).toLocaleTimeString()}</span>
                    </div>
                  </div>

                  {/* Risk Score */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)', fontWeight: 600 }}>
                        Risk Score
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 700, color: inc.risk_score >= 75 ? 'var(--cds-support-error-text)' : 'var(--cds-support-high-text)' }}>
                        {inc.risk_score} / 100
                      </div>
                    </div>

                    <ChevronRight style={{ width: '18px', height: '18px', color: 'var(--cds-text-placeholder)' }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* Detailed Investigation Workspace */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Header Tile */}
          <div className="cds--tile" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span className={`badge ${
                    activeIncident.severity === 'Critical' ? 'badge-critical' :
                    activeIncident.severity === 'High' ? 'badge-high' : 'badge-medium'
                  }`}>
                    {activeIncident.severity} PRIORITY
                  </span>
                  <span className="badge badge-cyan">
                    ID: {activeIncident.id.slice(0, 8)}
                  </span>
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#ffffff' }}>
                  {activeIncident.title}
                </h2>
                <div style={{ fontSize: '13px', color: 'var(--cds-text-secondary)', marginTop: '4px' }}>
                  Source Entity: <span style={{ fontFamily: 'var(--cds-font-mono)', color: '#78a9ff', fontWeight: 600 }}>{activeIncident.ip}</span> • Target Asset: {activeIncident.server_name || 'Production Gateway'}
                </div>
              </div>

              {/* Status Update Control */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#161616', padding: '10px 14px', border: '1px solid var(--cds-border-subtle)' }}>
                <span style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', fontWeight: 500 }}>Status:</span>
                <select
                  className="input-control"
                  style={{ width: '150px', height: '32px', fontSize: '12px', padding: '0 8px' }}
                  value={statusDraft}
                  onChange={(e) => setStatusDraft(e.target.value)}
                >
                  <option value="Open">Open</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Resolved">Resolved</option>
                </select>
                <button
                  onClick={handleSaveIncidentUpdates}
                  disabled={savingNotes}
                  className="btn btn-primary"
                  style={{ minHeight: '32px', height: '32px', padding: '0 12px', fontSize: '12px' }}
                >
                  <Save style={{ width: '13px', height: '13px' }} />
                  {savingNotes ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>

            {/* Carbon Heuristic Risk Evaluation */}
            <div style={{ backgroundColor: '#161616', border: '1px solid var(--cds-border-subtle)', padding: '16px 20px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)', fontWeight: 600, letterSpacing: '0.5px' }}>
                  Explainable Risk Evaluation
                </span>
                <span style={{ fontSize: '16px', fontWeight: 700, color: activeIncident.risk_score >= 75 ? 'var(--cds-support-error-text)' : 'var(--cds-support-high-text)' }}>
                  Index: {activeIncident.risk_score} / 100
                </span>
              </div>
              <div style={{ width: '100%', height: '4px', backgroundColor: '#393939', overflow: 'hidden', marginBottom: '10px' }}>
                <div style={{ width: `${activeIncident.risk_score}%`, height: '100%', backgroundColor: activeIncident.risk_score >= 75 ? 'var(--cds-support-error)' : 'var(--cds-support-high)' }} />
              </div>
              <p style={{ fontSize: '13px', color: 'var(--cds-text-secondary)', lineHeight: 1.5 }}>
                <strong style={{ color: '#ffffff' }}>Correlation Rationale:</strong> {activeIncident.notes || 'Aggregated multi-vector signals.'}
              </p>
            </div>

            {/* Notes & Remediation Action Editor */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                  Investigator Notes & Operational Hypotheses
                </label>
                <textarea
                  rows={3}
                  className="input-control"
                  placeholder="Record investigation findings or threat actor attribution..."
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                  Resolution Summary & Remediation Action Taken
                </label>
                <textarea
                  rows={3}
                  className="input-control"
                  placeholder="Record firewall rule deployed or credential revocation details..."
                  value={resolutionDraft}
                  onChange={(e) => setResolutionDraft(e.target.value)}
                />
              </div>
            </div>

            {saveSuccess && (
              <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--cds-support-success-text)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <CheckCircle2 style={{ width: '14px', height: '14px' }} />
                <span>Incident updates successfully persisted in database.</span>
              </div>
            )}
          </div>

          {/* Chronological Evidence Timeline */}
          <div className="cds--tile" style={{ padding: '28px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff', marginBottom: '4px' }}>
              Chronological Forensic Progression
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', marginBottom: '24px' }}>
              Ordered event sequence captured for hostile source entity {activeIncident.ip}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', paddingLeft: '24px' }}>
              <div style={{ position: 'absolute', left: '7px', top: '8px', bottom: '8px', width: '2px', backgroundColor: '#393939' }} />

              {activeIncident.events?.map((evt, idx) => (
                <div key={idx} style={{ position: 'relative' }}>
                  <div style={{
                    position: 'absolute',
                    left: '-24px',
                    top: '6px',
                    width: '12px',
                    height: '12px',
                    backgroundColor: evt.is_suspicious ? 'var(--cds-support-error)' : 'var(--cds-interactive-01)',
                    border: '2px solid #161616'
                  }} />

                  <div style={{
                    backgroundColor: '#161616',
                    border: '1px solid var(--cds-border-subtle)',
                    padding: '12px 16px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className={`badge ${evt.source === 'ssh' ? 'badge-cyan' : 'badge-low'}`} style={{ fontSize: '10px' }}>
                          {evt.source.toUpperCase()}
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: 500, color: '#ffffff' }}>
                          {evt.detail}
                        </span>
                      </div>
                      <span style={{ fontSize: '12px', fontFamily: 'var(--cds-font-mono)', color: 'var(--cds-text-placeholder)' }}>
                        {evt.timestamp}
                      </span>
                    </div>

                    <div style={{ fontFamily: 'var(--cds-font-mono)', fontSize: '12px', color: 'var(--cds-text-secondary)', backgroundColor: '#121212', padding: '8px 12px', border: '1px solid #2e2e2e', marginTop: '6px', overflowX: 'auto' }}>
                      {evt.raw_line}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
