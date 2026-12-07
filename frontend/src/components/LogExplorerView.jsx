import React, { useState, useEffect } from 'react';
import {
  Search,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter
} from 'lucide-react';

export default function LogExplorerView({
  servers,
  selectedServer,
  api
}) {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [loading, setLoading] = useState(false);

  // Filter States
  const [serverId, setServerId] = useState(selectedServer || '');
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');
  const [statusCode, setStatusCode] = useState('');
  const [suspiciousOnly, setSuspiciousOnly] = useState(false);

  const [expandedId, setExpandedId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.getLogs({
        server_id: serverId || undefined,
        search: search || undefined,
        source: source || undefined,
        status_code: statusCode || undefined,
        suspicious_only: suspiciousOnly || undefined,
        page,
        page_size: pageSize
      });
      setLogs(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, pageSize, serverId, source, statusCode, suspiciousOnly]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleCopyRaw = (id, raw) => {
    navigator.clipboard.writeText(raw);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Carbon Header */}
      <div style={{ borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '24px' }}>
        <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--cds-interactive-01)', marginBottom: '4px' }}>
          Forensics & Telemetry
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: 400, color: '#ffffff', letterSpacing: '-0.2px' }}>
          Log Telemetry Explorer
        </h1>
        <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
          Search, filter, and inspect normalized security events and raw evidence strings.
        </p>
      </div>

      {/* Carbon Data Table Toolbar */}
      <div className="cds--tile" style={{ padding: '16px' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ flex: 2, minWidth: '240px', position: 'relative' }}>
              <input
                type="text"
                placeholder="Search by IP, username, requested path, or log payload..."
                className="input-control"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '36px' }}
              />
              <Search style={{ position: 'absolute', left: '12px', top: '12px', width: '15px', height: '15px', color: 'var(--cds-text-placeholder)' }} />
            </div>

            <div style={{ flex: 1, minWidth: '180px' }}>
              <select
                className="input-control"
                value={serverId}
                onChange={(e) => { setServerId(e.target.value); setPage(1); }}
              >
                <option value="">All Monitored Assets</option>
                {servers?.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div style={{ flex: 1, minWidth: '130px' }}>
              <select
                className="input-control"
                value={source}
                onChange={(e) => { setSource(e.target.value); setPage(1); }}
              >
                <option value="">All Vectors</option>
                <option value="ssh">SSH Auth Only</option>
                <option value="web">Web Access Only</option>
              </select>
            </div>

            <div style={{ flex: 1, minWidth: '140px' }}>
              <select
                className="input-control"
                value={statusCode}
                onChange={(e) => { setStatusCode(e.target.value); setPage(1); }}
              >
                <option value="">All HTTP Codes</option>
                <option value="200">200 OK</option>
                <option value="401">401 Unauthorized</option>
                <option value="403">403 Forbidden</option>
                <option value="404">404 Not Found</option>
                <option value="500">500 Server Error</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ padding: '0 20px' }}>
              Search
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px solid var(--cds-border-subtle)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: 'var(--cds-text-secondary)' }}>
              <input
                type="checkbox"
                checked={suspiciousOnly}
                onChange={(e) => { setSuspiciousOnly(e.target.checked); setPage(1); }}
                style={{ accentColor: 'var(--cds-interactive-01)', width: '16px', height: '16px' }}
              />
              <span>Filter: Flagged Anomaly Events Only</span>
            </label>

            <span style={{ fontSize: '12px', color: 'var(--cds-text-placeholder)' }}>
              Showing {logs.length} of {total.toLocaleString()} total events
            </span>
          </div>
        </form>
      </div>

      {/* Carbon Data Table */}
      <div className="cds--tile" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="cyber-table">
            <thead>
              <tr>
                <th style={{ width: '180px' }}>Timestamp (UTC)</th>
                <th>Asset</th>
                <th>Vector</th>
                <th>Source IP</th>
                <th>Normalized Event Details</th>
                <th>Code</th>
                <th style={{ width: '100px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px', color: 'var(--cds-text-placeholder)' }}>
                    <div className="pulse-dot" style={{ margin: '0 auto 10px' }}></div>
                    Executing forensic database query...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px', color: 'var(--cds-text-placeholder)' }}>
                    No log records match the specified query parameters.
                  </td>
                </tr>
              ) : (
                logs.map((evt) => {
                  const isExpanded = expandedId === evt.id;
                  return (
                    <React.Fragment key={evt.id}>
                      <tr
                        style={{
                          backgroundColor: evt.is_suspicious ? 'rgba(218, 30, 40, 0.08)' : 'inherit',
                          borderLeft: evt.is_suspicious ? '3px solid var(--cds-support-error)' : '3px solid transparent'
                        }}
                      >
                        <td style={{ fontFamily: 'var(--cds-font-mono)', fontSize: '12px', color: 'var(--cds-text-secondary)' }}>
                          {evt.timestamp}
                        </td>
                        <td style={{ fontSize: '13px', color: 'var(--cds-text-secondary)', whiteSpace: 'nowrap' }}>
                          {evt.server_name}
                        </td>
                        <td>
                          <span className={`badge ${evt.source === 'ssh' ? 'badge-cyan' : 'badge-low'}`} style={{ fontSize: '11px' }}>
                            {evt.source.toUpperCase()}
                          </span>
                        </td>
                        <td style={{ fontFamily: 'var(--cds-font-mono)', fontWeight: 600, color: '#78a9ff' }}>
                          {evt.ip}
                        </td>
                        <td>
                          <div style={{ fontSize: '13px', color: '#ffffff' }}>
                            {evt.detail}
                          </div>
                          {evt.path && (
                            <div style={{ fontFamily: 'var(--cds-font-mono)', fontSize: '12px', color: 'var(--cds-text-placeholder)', marginTop: '2px' }}>
                              {evt.method} {evt.path}
                            </div>
                          )}
                        </td>
                        <td>
                          {evt.status_code ? (
                            <span className={`badge ${evt.status_code >= 400 ? 'badge-high' : 'badge-low'}`} style={{ fontSize: '11px' }}>
                              {evt.status_code}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--cds-text-placeholder)', fontSize: '12px' }}>—</span>
                          )}
                        </td>
                        <td>
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : evt.id)}
                            className="btn btn-secondary"
                            style={{ minHeight: '28px', height: '28px', padding: '0 8px', fontSize: '11px' }}
                          >
                            {isExpanded ? 'Hide Raw' : 'View Raw'}
                          </button>
                        </td>
                      </tr>

                      {/* Carbon Expandable Evidence Drawer */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={7} style={{ backgroundColor: '#121212', padding: '16px 20px', borderTop: '1px solid #393939' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                              <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)', letterSpacing: '0.5px' }}>
                                Raw Log String Forensics
                              </span>
                              <button
                                onClick={() => handleCopyRaw(evt.id, evt.raw_line)}
                                className="btn btn-secondary"
                                style={{ minHeight: '24px', height: '24px', padding: '0 8px', fontSize: '11px' }}
                              >
                                {copiedId === evt.id ? (
                                  <>
                                    <Check style={{ width: '12px', height: '12px', color: 'var(--cds-support-success)' }} />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy style={{ width: '12px', height: '12px' }} />
                                    Copy Raw Line
                                  </>
                                )}
                              </button>
                            </div>
                            <pre className="code-block" style={{ margin: 0 }}>
                              {evt.raw_line}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Carbon Pagination Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderTop: '1px solid var(--cds-border-subtle)', backgroundColor: '#161616' }}>
          <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>
            Page {page} of {totalPages} ({total} events)
          </div>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1 || loading}
              className="btn btn-secondary"
              style={{ minHeight: '32px', height: '32px', padding: '0 12px', fontSize: '12px' }}
            >
              <ChevronLeft style={{ width: '14px', height: '14px' }} />
              Previous
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages || loading}
              className="btn btn-secondary"
              style={{ minHeight: '32px', height: '32px', padding: '0 12px', fontSize: '12px' }}
            >
              Next
              <ChevronRight style={{ width: '14px', height: '14px' }} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
