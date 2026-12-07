import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Copy,
  Check,
  Download,
  AlertTriangle,
  ShieldCheck
} from 'lucide-react';

export default function ResponseView({ api }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copiedType, setCopiedType] = useState(null);

  const fetchRemediations = async () => {
    try {
      setLoading(true);
      const res = await api.getRecommendations();
      setData(res);
    } catch (err) {
      console.error('Failed to load response recommendations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRemediations();
  }, []);

  const handleCopy = (type, text) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const handleDownloadSh = (filename, content) => {
    const blob = new Blob([content], { type: 'text/x-sh' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Carbon Header */}
      <div style={{ borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '24px' }}>
        <div style={{ fontSize: '12px', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', color: 'var(--cds-interactive-01)', marginBottom: '4px' }}>
          Automated Response
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: 400, color: '#ffffff', letterSpacing: '-0.2px' }}>
          Remediation & Response Center
        </h1>
        <p style={{ color: 'var(--cds-text-secondary)', fontSize: '14px', marginTop: '4px' }}>
          Actionable firewall ban scripts, kernel packet filtering, and host configuration hardening.
        </p>
      </div>

      {/* Carbon Warning Banner */}
      <div style={{
        padding: '16px 20px',
        backgroundColor: 'var(--cds-support-warning-bg)',
        borderLeft: '4px solid var(--cds-support-warning)',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '14px'
      }}>
        <AlertTriangle style={{ width: '20px', height: '20px', color: 'var(--cds-support-warning)', flexShrink: 0, marginTop: '2px' }} />
        <div style={{ fontSize: '13px', color: '#ffffff', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--cds-support-warning)' }}>Human-in-the-Loop Operational Policy:</strong> LogSentinel automatically synthesizes exact UFW and iptables ban commands based on verified forensic telemetry. Rules are <span style={{ textDecoration: 'underline' }}>not executed automatically</span> on remote hosts to ensure your operations team can inspect source ranges and prevent service interruptions.
        </div>
      </div>

      {/* Recommended Steps Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        {data?.recommended_steps?.map((step, idx) => (
          <div key={idx} className="cds--tile" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <ShieldCheck style={{ width: '18px', height: '18px', color: 'var(--cds-interactive-01)' }} />
              <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>{step.title}</h4>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--cds-text-secondary)', lineHeight: 1.5 }}>
              {step.detail}
            </p>
          </div>
        ))}
      </div>

      {/* UFW & Iptables Scripts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '24px' }}>
        {/* UFW Ban Script */}
        <div className="cds--tile" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '12px' }}>
            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>UFW Firewall Rules</h3>
              <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>Debian & Ubuntu Uncomplicated Firewall commands</p>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleCopy('ufw', data?.ufw_script || '')}
                className="btn btn-secondary"
                style={{ minHeight: '32px', height: '32px', padding: '0 10px', fontSize: '12px' }}
              >
                {copiedType === 'ufw' ? <Check style={{ width: '13px', height: '13px', color: 'var(--cds-support-success)' }} /> : <Copy style={{ width: '13px', height: '13px' }} />}
                {copiedType === 'ufw' ? 'Copied' : 'Copy'}
              </button>
              <button
                onClick={() => handleDownloadSh('logsentinel_ufw.sh', data?.ufw_script || '')}
                className="btn btn-outline"
                style={{ minHeight: '32px', height: '32px', padding: '0 10px', fontSize: '12px' }}
              >
                <Download style={{ width: '13px', height: '13px' }} />
                Download .sh
              </button>
            </div>
          </div>

          <pre className="code-block" style={{ height: '220px' }}>
            {data?.ufw_script || '# Loading generated UFW rules...'}
          </pre>
        </div>

        {/* iptables Drop Script */}
        <div className="cds--tile" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '12px' }}>
            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>iptables Packet Filters</h3>
              <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>Kernel-level IP packet dropping rules</p>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleCopy('iptables', data?.iptables_script || '')}
                className="btn btn-secondary"
                style={{ minHeight: '32px', height: '32px', padding: '0 10px', fontSize: '12px' }}
              >
                {copiedType === 'iptables' ? <Check style={{ width: '13px', height: '13px', color: 'var(--cds-support-success)' }} /> : <Copy style={{ width: '13px', height: '13px' }} />}
                {copiedType === 'iptables' ? 'Copied' : 'Copy'}
              </button>
              <button
                onClick={() => handleDownloadSh('logsentinel_iptables.sh', data?.iptables_script || '')}
                className="btn btn-outline"
                style={{ minHeight: '32px', height: '32px', padding: '0 10px', fontSize: '12px' }}
              >
                <Download style={{ width: '13px', height: '13px' }} />
                Download .sh
              </button>
            </div>
          </div>

          <pre className="code-block" style={{ height: '220px' }}>
            {data?.iptables_script || '# Loading generated iptables rules...'}
          </pre>
        </div>
      </div>

      {/* Hardening Snippets */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))', gap: '24px' }}>
        {/* Nginx Hardening */}
        <div className="cds--tile" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '12px' }}>
            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>Nginx Hardening Configuration</h3>
              <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>Block dotfiles, path traversal, and sensitive endpoints</p>
            </div>
            <button
              onClick={() => handleCopy('nginx', data?.nginx_snippet || '')}
              className="btn btn-secondary"
              style={{ minHeight: '32px', height: '32px', padding: '0 10px', fontSize: '12px' }}
            >
              {copiedType === 'nginx' ? <Check style={{ width: '13px', height: '13px', color: 'var(--cds-support-success)' }} /> : <Copy style={{ width: '13px', height: '13px' }} />}
              {copiedType === 'nginx' ? 'Copied' : 'Copy'}
            </button>
          </div>

          <pre className="code-block" style={{ height: '200px' }}>
            {data?.nginx_snippet || ''}
          </pre>
        </div>

        {/* SSH Hardening */}
        <div className="cds--tile" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--cds-border-subtle)', paddingBottom: '12px' }}>
            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>sshd_config Hardening</h3>
              <p style={{ fontSize: '12px', color: 'var(--cds-text-secondary)' }}>Prevent root login and brute-force persistence</p>
            </div>
            <button
              onClick={() => handleCopy('sshd', data?.sshd_snippet || '')}
              className="btn btn-secondary"
              style={{ minHeight: '32px', height: '32px', padding: '0 10px', fontSize: '12px' }}
            >
              {copiedType === 'sshd' ? <Check style={{ width: '13px', height: '13px', color: 'var(--cds-support-success)' }} /> : <Copy style={{ width: '13px', height: '13px' }} />}
              {copiedType === 'sshd' ? 'Copied' : 'Copy'}
            </button>
          </div>

          <pre className="code-block" style={{ height: '200px' }}>
            {data?.sshd_snippet || ''}
          </pre>
        </div>
      </div>
    </div>
  );
}
