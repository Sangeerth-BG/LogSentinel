import React, { useState } from 'react';
import {
  Server,
  Plus,
  Trash2,
  Edit2,
  UploadCloud,
  Activity,
  X
} from 'lucide-react';

export default function ServersView({
  servers,
  onRefresh,
  onSelectServerForUpload,
  api
}) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingServer, setEditingServer] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    os_type: 'Ubuntu 22.04 LTS',
    server_type: 'Production Web Server',
    log_sources: 'SSH, Apache/Nginx',
    collection_mode: 'File Upload'
  });

  const handleOpenAdd = () => {
    setEditingServer(null);
    setFormData({
      name: '',
      os_type: 'Ubuntu 22.04 LTS',
      server_type: 'Production Web Server',
      log_sources: 'SSH, Apache/Nginx',
      collection_mode: 'File Upload'
    });
    setError('');
    setShowAddModal(true);
  };

  const handleOpenEdit = (srv) => {
    setEditingServer(srv);
    setFormData({
      name: srv.name,
      os_type: srv.os_type || 'Ubuntu 22.04 LTS',
      server_type: srv.server_type || 'Production Web Server',
      log_sources: srv.log_sources || 'SSH, Apache/Nginx',
      collection_mode: srv.collection_mode || 'File Upload'
    });
    setError('');
    setShowAddModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Please provide an asset name.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      if (editingServer) {
        await api.updateServer(editingServer.id, formData);
      } else {
        await api.createServer(formData);
      }
      setShowAddModal(false);
      onRefresh();
    } catch (err) {
      setError(err.message || 'Failed to save asset record.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (srv) => {
    if (window.confirm(`Delete monitored asset "${srv.name}" and all associated log records?`)) {
      try {
        await api.deleteServer(srv.id);
        onRefresh();
      } catch (err) {
        alert(err.message || 'Failed to delete asset.');
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Carbon Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '24px' }}>
        <div>
          <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--cds-interactive-01)', marginBottom: '4px' }}>
            Infrastructure Inventory
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 400, color: '#ffffff', letterSpacing: '-0.2px' }}>
            Monitored Assets & Servers
          </h1>
          <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
            Configure client infrastructure nodes, log sources, and collection modes.
          </p>
        </div>

        <button onClick={handleOpenAdd} className="btn btn-primary">
          <span>Register New Asset</span>
          <Plus style={{ width: '16px', height: '16px' }} />
        </button>
      </div>

      {/* Servers Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '16px' }}>
        {servers?.map((srv) => (
          <div key={srv.id} className="cds--tile" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '36px', height: '36px', backgroundColor: '#161616', border: '1px solid var(--cds-border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Server style={{ width: '18px', height: '18px', color: 'var(--cds-interactive-01)' }} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#ffffff' }}>{srv.name}</h3>
                    <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>{srv.server_type}</div>
                  </div>
                </div>

                <span className="badge badge-low" style={{ fontSize: '11px' }}>
                  {srv.status || 'Active'}
                </span>
              </div>

              {/* Carbon Metadata Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', backgroundColor: '#161616', padding: '12px 14px', border: '1px solid var(--cds-border-subtle)', marginBottom: '18px', fontSize: '12px' }}>
                <div>
                  <span style={{ color: 'var(--cds-text-placeholder)', display: 'block', fontSize: '11px', textTransform: 'uppercase' }}>Operating System</span>
                  <span style={{ color: '#ffffff', fontWeight: 500 }}>{srv.os_type}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--cds-text-placeholder)', display: 'block', fontSize: '11px', textTransform: 'uppercase' }}>Log Sources</span>
                  <span style={{ color: '#ffffff', fontWeight: 500 }}>{srv.log_sources}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--cds-text-placeholder)', display: 'block', fontSize: '11px', textTransform: 'uppercase' }}>Ingestion Method</span>
                  <span style={{ color: 'var(--cds-interactive-01)', fontWeight: 500 }}>{srv.collection_mode}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--cds-text-placeholder)', display: 'block', fontSize: '11px', textTransform: 'uppercase' }}>Threat Findings</span>
                  <span style={{ color: srv.finding_count > 0 ? 'var(--cds-support-error-text)' : 'var(--cds-text-secondary)', fontWeight: 600 }}>
                    {srv.finding_count || 0} findings
                  </span>
                </div>
              </div>

              <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '20px' }}>
                <Activity style={{ width: '13px', height: '13px', color: 'var(--cds-interactive-01)' }} />
                <span>{srv.event_count || 0} events indexed</span>
                {srv.last_upload_at && (
                  <span>• Active: {new Date(srv.last_upload_at).toLocaleDateString()}</span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--cds-border-subtle)', paddingTop: '16px' }}>
              <button
                onClick={() => onSelectServerForUpload(srv.id)}
                className="btn btn-outline"
                style={{ minHeight: '32px', height: '32px', padding: '0 12px', fontSize: '12px' }}
              >
                <span>Ingest Logs</span>
                <UploadCloud style={{ width: '13px', height: '13px' }} />
              </button>

              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => handleOpenEdit(srv)}
                  className="btn btn-secondary"
                  style={{ minHeight: '32px', height: '32px', padding: '0 10px', justifyContent: 'center' }}
                  title="Edit Asset"
                >
                  <Edit2 style={{ width: '13px', height: '13px' }} />
                </button>
                <button
                  onClick={() => handleDelete(srv)}
                  className="btn btn-danger"
                  style={{ minHeight: '32px', height: '32px', padding: '0 10px', justifyContent: 'center' }}
                  title="Delete Asset"
                >
                  <Trash2 style={{ width: '13px', height: '13px' }} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Carbon Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(22, 22, 22, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="cds--tile" style={{ width: '100%', maxWidth: '520px', padding: '32px', backgroundColor: '#262626', border: '1px solid var(--cds-border-strong)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cds-text-placeholder)', letterSpacing: '0.5px' }}>
                  Asset Configuration
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#ffffff' }}>
                  {editingServer ? 'Update Monitored Asset' : 'Register Infrastructure Node'}
                </h3>
              </div>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', color: 'var(--cds-text-placeholder)', cursor: 'pointer' }}>
                <X style={{ width: '20px', height: '20px' }} />
              </button>
            </div>

            {error && (
              <div style={{ padding: '10px 14px', backgroundColor: 'var(--cds-support-error-bg)', color: 'var(--cds-support-error-text)', border: '1px solid var(--cds-support-error)', fontSize: '13px', marginBottom: '16px' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                  Asset Name / Hostname
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gateway-Prod-01"
                  className="input-control"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                    Operating System
                  </label>
                  <select
                    className="input-control"
                    value={formData.os_type}
                    onChange={(e) => setFormData({ ...formData, os_type: e.target.value })}
                  >
                    <option value="Ubuntu 22.04 LTS">Ubuntu 22.04 LTS</option>
                    <option value="Red Hat Enterprise Linux 9">Red Hat Enterprise Linux 9</option>
                    <option value="Debian 12 Bookworm">Debian 12 Bookworm</option>
                    <option value="Alpine Linux 3.19">Alpine Linux 3.19</option>
                    <option value="CentOS Stream 9">CentOS Stream 9</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                    Asset Classification
                  </label>
                  <select
                    className="input-control"
                    value={formData.server_type}
                    onChange={(e) => setFormData({ ...formData, server_type: e.target.value })}
                  >
                    <option value="Production Web Server">Production Web Server</option>
                    <option value="API Gateway Node">API Gateway Node</option>
                    <option value="SSH Bastion Host">SSH Bastion Host</option>
                    <option value="Database Proxy">Database Proxy</option>
                    <option value="Staging Environment">Staging Environment</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                  Log Sources
                </label>
                <select
                  className="input-control"
                  value={formData.log_sources}
                  onChange={(e) => setFormData({ ...formData, log_sources: e.target.value })}
                >
                  <option value="SSH, Apache/Nginx">SSH & Apache/Nginx (Full Stack)</option>
                  <option value="SSH Only">SSH Authentication Only (/var/log/auth.log)</option>
                  <option value="Nginx Access Only">Nginx Web Access Only (/var/log/nginx/access.log)</option>
                  <option value="Apache Access Only">Apache Web Access Only (/var/log/apache2/access.log)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--cds-text-secondary)', marginBottom: '6px' }}>
                  Collection Mode
                </label>
                <select
                  className="input-control"
                  value={formData.collection_mode}
                  onChange={(e) => setFormData({ ...formData, collection_mode: e.target.value })}
                >
                  <option value="File Upload">Client File Upload (Manual / Periodic)</option>
                  <option value="Authorized Agent">LogSentinel Agent (Continuous Streaming)</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Saving...' : (editingServer ? 'Update Asset' : 'Register Asset')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
