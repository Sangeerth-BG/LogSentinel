import React, { useState } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Code
} from 'lucide-react';

const PRESET_SCENARIOS = {
  multi_vector: {
    name: 'Multi-Vector Attack (SSH Brute-Force + Sensitive Web Scan)',
    text: `Oct 24 09:10:01 srv-core sshd[18410]: Failed password for invalid user admin from 45.33.32.156 port 48112 ssh2
Oct 24 09:10:03 srv-core sshd[18411]: Failed password for invalid user admin from 45.33.32.156 port 48114 ssh2
Oct 24 09:10:05 srv-core sshd[18412]: Failed password for root from 45.33.32.156 port 48116 ssh2
Oct 24 09:10:07 srv-core sshd[18413]: Failed password for root from 45.33.32.156 port 48118 ssh2
Oct 24 09:10:09 srv-core sshd[18414]: Failed password for root from 45.33.32.156 port 48120 ssh2
Oct 24 09:10:11 srv-core sshd[18415]: Failed password for root from 45.33.32.156 port 48122 ssh2
Oct 24 09:10:14 srv-core sshd[18416]: Failed password for root from 45.33.32.156 port 48124 ssh2
Oct 24 09:10:17 srv-core sshd[18417]: Failed password for test from 45.33.32.156 port 48126 ssh2
45.33.32.156 - - [24/Oct/2026:09:12:00 +0000] "GET /.env HTTP/1.1" 404 153 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:09:12:02 +0000] "GET /wp-config.php HTTP/1.1" 404 153 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:09:12:04 +0000] "GET /phpmyadmin HTTP/1.1" 403 218 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:09:12:06 +0000] "GET /adminer.php HTTP/1.1" 404 153 "-" "curl/7.68.0"
45.33.32.156 - - [24/Oct/2026:09:12:08 +0000] "GET /../../etc/passwd HTTP/1.1" 400 180 "-" "curl/7.68.0"`
  },
  web_credential: {
    name: 'Web Credential Stuffing & Velocity Spike (401/403 Burst)',
    text: `185.220.101.4 - - [24/Oct/2026:09:20:00 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:02 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:04 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:06 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:08 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:10 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:12 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:14 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:16 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"
185.220.101.4 - - [24/Oct/2026:09:20:18 +0000] "POST /api/v1/login HTTP/1.1" 401 54 "-" "python-requests/2.28.0"`
  },
  git_env_recon: {
    name: 'Sensitive Endpoint Reconnaissance & Directory Traversal',
    text: `103.253.145.12 - - [24/Oct/2026:09:30:00 +0000] "GET /.git/config HTTP/1.1" 404 162 "-" "Go-http-client/1.1"
103.253.145.12 - - [24/Oct/2026:09:30:01 +0000] "GET /backup.zip HTTP/1.1" 404 162 "-" "Go-http-client/1.1"
103.253.145.12 - - [24/Oct/2026:09:30:02 +0000] "GET /config.php HTTP/1.1" 404 162 "-" "Go-http-client/1.1"
103.253.145.12 - - [24/Oct/2026:09:30:03 +0000] "GET /.env HTTP/1.1" 404 162 "-" "Go-http-client/1.1"
103.253.145.12 - - [24/Oct/2026:09:30:04 +0000] "GET /../../../../etc/shadow HTTP/1.1" 400 180 "-" "Go-http-client/1.1"`
  }
};

export default function UploadView({
  servers,
  selectedServer,
  onNavigate,
  api,
  onUploadSuccess
}) {
  const [targetServerId, setTargetServerId] = useState(selectedServer || servers[0]?.id || '');
  const [activeTab, setActiveTab] = useState('file');
  const [file, setFile] = useState(null);
  const [logText, setLogText] = useState('');
  const [sourceHint, setSourceHint] = useState('mixed');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleLoadScenario = (key) => {
    setLogText(PRESET_SCENARIOS[key].text);
    setActiveTab('text');
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!targetServerId) {
      setError('Please select a target server.');
      return;
    }

    if (activeTab === 'file' && !file) {
      setError('Please choose a log file to ingest.');
      return;
    }

    if (activeTab === 'text' && !logText.trim()) {
      setError('Please provide raw log content to analyze.');
      return;
    }

    try {
      setUploading(true);
      setError('');
      setResult(null);

      const formData = new FormData();
      formData.append('source_hint', sourceHint);

      if (activeTab === 'file' && file) {
        formData.append('file', file);
      } else {
        formData.append('log_text', logText);
      }

      const res = await api.uploadLogs(targetServerId, formData);
      setResult(res);
      if (onUploadSuccess) onUploadSuccess();
    } catch (err) {
      setError(err.message || 'Log ingestion failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Carbon Header */}
      <div style={{ borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '24px' }}>
        <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--cds-interactive-01)', marginBottom: '4px' }}>
          Data Pipeline
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: 400, color: '#ffffff', letterSpacing: '-0.2px' }}>
          Log Telemetry Ingestion
        </h1>
        <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
          Ingest raw SSH authentication and Apache/Nginx access logs for real-time normalization and heuristic correlation.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '24px' }}>
        {/* Left Column: Carbon Ingestion Form */}
        <div className="cds--tile" style={{ padding: '24px' }}>
          {error && (
            <div style={{ padding: '12px 16px', backgroundColor: 'var(--cds-support-error-bg)', color: 'var(--cds-support-error-text)', border: '1px solid var(--cds-support-error)', fontSize: '13px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertTriangle style={{ width: '16px', height: '16px', flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Target Server Selector */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                Target Infrastructure Asset
              </label>
              <select
                className="input-control"
                value={targetServerId}
                onChange={(e) => setTargetServerId(e.target.value)}
                required
              >
                {servers?.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.name} ({srv.os_type} • {srv.log_sources})
                  </option>
                ))}
              </select>
            </div>

            {/* Log Source Hint */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                Source Format Parser
              </label>
              <select
                className="input-control"
                value={sourceHint}
                onChange={(e) => setSourceHint(e.target.value)}
              >
                <option value="mixed">Auto-Detect / Combined (SSH auth.log + Apache/Nginx)</option>
                <option value="ssh">SSH Authentication Log (/var/log/auth.log)</option>
                <option value="nginx">Nginx Access Log (Combined Format)</option>
                <option value="apache">Apache Access Log (Combined Format)</option>
              </select>
            </div>

            {/* Carbon Underlined Tabs */}
            <div>
              <div style={{ display: 'flex', borderBottom: '1px solid var(--cds-border-subtle)', marginBottom: '16px' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('file')}
                  style={{
                    padding: '10px 16px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    borderBottom: activeTab === 'file' ? '2px solid var(--cds-interactive-01)' : '2px solid transparent',
                    color: activeTab === 'file' ? '#ffffff' : 'var(--cds-text-secondary)',
                    fontSize: '13px',
                    fontWeight: activeTab === 'file' ? 600 : 400,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <UploadCloud style={{ width: '15px', height: '15px' }} />
                  Upload Log File
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('text')}
                  style={{
                    padding: '10px 16px',
                    backgroundColor: 'transparent',
                    border: 'none',
                    borderBottom: activeTab === 'text' ? '2px solid var(--cds-interactive-01)' : '2px solid transparent',
                    color: activeTab === 'text' ? '#ffffff' : 'var(--cds-text-secondary)',
                    fontSize: '13px',
                    fontWeight: activeTab === 'text' ? 600 : 400,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Code style={{ width: '15px', height: '15px' }} />
                  Paste Raw Telemetry
                </button>
              </div>

              {activeTab === 'file' ? (
                <div style={{
                  border: '1px dashed #6f6f6f',
                  padding: '36px 20px',
                  textAlign: 'center',
                  backgroundColor: '#161616',
                  cursor: 'pointer',
                  position: 'relative'
                }}>
                  <input
                    type="file"
                    accept=".log,.txt"
                    onChange={handleFileChange}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      opacity: 0,
                      cursor: 'pointer'
                    }}
                  />
                  <UploadCloud style={{ width: '32px', height: '32px', color: 'var(--cds-interactive-01)', margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '14px', fontWeight: 500, color: '#ffffff' }}>
                    {file ? file.name : 'Select or drag log file to ingest'}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--cds-text-placeholder)', marginTop: '4px' }}>
                    {file ? `${(file.size / 1024).toFixed(1)} KB` : 'Supports auth.log, access.log, sample_10k.log (Max 25MB)'}
                  </div>
                </div>
              ) : (
                <div>
                  <textarea
                    rows={8}
                    placeholder="Paste raw SSH or web access log lines here..."
                    className="input-control"
                    style={{ fontFamily: 'var(--cds-font-mono)', fontSize: '12px', resize: 'vertical' }}
                    value={logText}
                    onChange={(e) => setLogText(e.target.value)}
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              <span>{uploading ? 'Parsing & Correlating Stream...' : 'Execute Ingestion Pipeline'}</span>
              <ArrowRight style={{ width: '16px', height: '16px' }} />
            </button>
          </form>
        </div>

        {/* Right Column: Pre-set Scenarios & Pipeline Feedback */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Carbon Quick Attack Scenarios */}
          <div className="cds--tile" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff', marginBottom: '4px', letterSpacing: '0.16px' }}>
              Standard Demonstration Attack Scenarios
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', marginBottom: '16px' }}>
              Select a pre-packaged intrusion dataset to test the detection heuristics and cross-vector correlation.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {Object.entries(PRESET_SCENARIOS).map(([key, item]) => (
                <div
                  key={key}
                  style={{
                    padding: '12px 16px',
                    backgroundColor: '#161616',
                    border: '1px solid var(--cds-border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                  onClick={() => handleLoadScenario(key)}
                >
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--cds-interactive-01)' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--cds-text-placeholder)' }}>
                      Click to load into ingestion buffer
                    </div>
                  </div>
                  <span className="btn btn-secondary" style={{ minHeight: '28px', height: '28px', padding: '0 8px', fontSize: '11px' }}>
                    Load Scenario
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Ingestion Result Box */}
          {result && (
            <div className="cds--tile" style={{ padding: '24px', borderLeft: '4px solid var(--cds-support-success)', backgroundColor: '#1c241c' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <CheckCircle2 style={{ width: '24px', height: '24px', color: 'var(--cds-support-success)' }} />
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#ffffff' }}>Ingestion Completed</h3>
                  <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>{result.filename} parsed and correlated</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '20px' }}>
                <div style={{ backgroundColor: '#161616', padding: '12px', textAlign: 'center', border: '1px solid var(--cds-border-subtle)' }}>
                  <div style={{ fontSize: '20px', fontWeight: 400, color: '#ffffff' }}>{result.parsed_events}</div>
                  <div style={{ fontSize: '10px', color: 'var(--cds-text-placeholder)', textTransform: 'uppercase' }}>Normalized Events</div>
                </div>
                <div style={{ backgroundColor: '#161616', padding: '12px', textAlign: 'center', border: '1px solid var(--cds-border-subtle)' }}>
                  <div style={{ fontSize: '20px', fontWeight: 400, color: 'var(--cds-support-high-text)' }}>{result.findings_detected}</div>
                  <div style={{ fontSize: '10px', color: 'var(--cds-text-placeholder)', textTransform: 'uppercase' }}>Threat Findings</div>
                </div>
                <div style={{ backgroundColor: '#161616', padding: '12px', textAlign: 'center', border: '1px solid var(--cds-border-subtle)' }}>
                  <div style={{ fontSize: '20px', fontWeight: 400, color: 'var(--cds-support-error-text)' }}>{result.incidents_created}</div>
                  <div style={{ fontSize: '10px', color: 'var(--cds-text-placeholder)', textTransform: 'uppercase' }}>Incidents Built</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => onNavigate('incidents')} className="btn btn-primary" style={{ flex: 1 }}>
                  <span>Review Incidents</span>
                  <ArrowRight style={{ width: '16px', height: '16px' }} />
                </button>
                <button onClick={() => onNavigate('logs')} className="btn btn-secondary">
                  Open Explorer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
