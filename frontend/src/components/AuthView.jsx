import React, { useState } from 'react';
import {
  Shield,
  Lock,
  Mail,
  Building,
  User,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  Radio
} from 'lucide-react';

export default function AuthView({ onAuthSuccess, api }) {
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [fullName, setFullName] = useState('');

  const handleLogin = async (loginEmail, loginPwd) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.login(loginEmail || email, loginPwd || password);
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!orgName.trim() || !fullName.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all registration fields.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const res = await api.register({
        org_name: orgName,
        full_name: fullName,
        email,
        password
      });
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      background: 'radial-gradient(circle at center, #06152d 0%, #020409 100%)'
    }}>
      <div style={{ width: '100%', maxWidth: '460px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Cyber Security Brand Block */}
        <div style={{ textAlign: 'center', marginBottom: '8px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '42px',
            height: '42px',
            background: 'rgba(0, 229, 255, 0.15)',
            border: '1px solid var(--cyber-cyan)',
            boxShadow: '0 0 16px var(--cyber-cyan-glow)',
            marginBottom: '14px'
          }}>
            <Shield style={{ width: '22px', height: '22px', color: 'var(--cyber-cyan)' }} />
          </div>

          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '22px',
            fontWeight: 800,
            letterSpacing: '4px',
            color: '#ffffff',
            textShadow: '0 0 12px var(--cyber-cyan-glow)',
            textTransform: 'uppercase'
          }}>
            CYBER SECURITY CONTROL CENTER
          </h1>
          <p style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            letterSpacing: '2px',
            color: 'var(--cyber-cyan)',
            marginTop: '6px',
            textTransform: 'uppercase'
          }}>
            {isRegister ? 'OPERATOR ENROLLMENT PROTOCOL' : 'SECURITY CLEARANCE & ACCESS GATEWAY'}
          </p>
        </div>

        {/* HUD Card Container */}
        <div className="cyber-hud-card" style={{ padding: '30px' }}>
          {error && (
            <div style={{
              padding: '10px 14px',
              backgroundColor: 'rgba(255, 23, 68, 0.15)',
              color: 'var(--cyber-red)',
              border: '1px solid var(--cyber-red)',
              fontSize: '12px',
              fontFamily: 'var(--font-mono)',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle style={{ width: '15px', height: '15px', flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {isRegister ? (
            /* Register Form */
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--cyber-text-cyan)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>
                  DEFENSE LAB / ORGANIZATION
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Cyber Defense Labs"
                    className="input-control"
                    style={{ paddingLeft: '36px' }}
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                  />
                  <Building style={{ position: 'absolute', left: '12px', top: '11px', width: '15px', height: '15px', color: 'var(--cyber-text-dim)' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--cyber-text-cyan)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>
                  OPERATOR FULL NAME
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Connor"
                    className="input-control"
                    style={{ paddingLeft: '36px' }}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                  <User style={{ position: 'absolute', left: '12px', top: '11px', width: '15px', height: '15px', color: 'var(--cyber-text-dim)' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--cyber-text-cyan)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>
                  AUTHORIZED OPERATOR EMAIL
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    required
                    placeholder="operator@defense.io"
                    className="input-control"
                    style={{ paddingLeft: '36px' }}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Mail style={{ position: 'absolute', left: '12px', top: '11px', width: '15px', height: '15px', color: 'var(--cyber-text-dim)' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--cyber-text-cyan)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>
                  SECURITY CLEARANCE KEY / PASSWORD
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    className="input-control"
                    style={{ paddingLeft: '36px' }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Lock style={{ position: 'absolute', left: '12px', top: '11px', width: '15px', height: '15px', color: 'var(--cyber-text-dim)' }} />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ width: '100%', height: '42px', justifyContent: 'center', marginTop: '8px' }}
              >
                <span>{loading ? 'ENROLLING OPERATOR...' : 'ENROLL NEW OPERATOR'}</span>
                <ArrowRight style={{ width: '16px', height: '16px' }} />
              </button>

              <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--cyber-text-secondary)' }}>
                Already authorized?{' '}
                <button
                  type="button"
                  onClick={() => { setIsRegister(false); setError(''); }}
                  style={{ background: 'none', border: 'none', color: 'var(--cyber-cyan)', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Enter Clearance
                </button>
              </div>
            </form>
          ) : (
            /* Login Form */
            <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--cyber-text-cyan)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>
                  OPERATOR EMAIL IDENTITY
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    required
                    placeholder="demo@logsentinel.io"
                    className="input-control"
                    style={{ paddingLeft: '36px' }}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Mail style={{ position: 'absolute', left: '12px', top: '11px', width: '15px', height: '15px', color: 'var(--cyber-text-dim)' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--cyber-text-cyan)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>
                  SECURITY CLEARANCE KEY (PASSWORD)
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    className="input-control"
                    style={{ paddingLeft: '36px' }}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Lock style={{ position: 'absolute', left: '12px', top: '11px', width: '15px', height: '15px', color: 'var(--cyber-text-dim)' }} />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ width: '100%', height: '42px', justifyContent: 'center', marginTop: '8px' }}
              >
                <span>{loading ? 'AUTHENTICATING CLEARANCE...' : 'VERIFY & ACCESS CONTROL CENTER'}</span>
                <ArrowRight style={{ width: '16px', height: '16px' }} />
              </button>

              <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--cyber-text-secondary)' }}>
                New facility?{' '}
                <button
                  type="button"
                  onClick={() => { setIsRegister(true); setError(''); }}
                  style={{ background: 'none', border: 'none', color: 'var(--cyber-cyan)', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Enroll operator
                </button>
              </div>
            </form>
          )}

          {/* Instant Tactical Demo Access */}
          <div style={{ marginTop: '24px', paddingTop: '18px', borderTop: '1px solid rgba(0, 229, 255, 0.15)' }}>
            <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', color: 'var(--cyber-cyan)', fontWeight: 700, letterSpacing: '1px', marginBottom: '10px' }}>
              SIMULATED TELEMETRY PRESET PROFILES:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                onClick={() => {
                  setEmail('demo@logsentinel.io');
                  setPassword('password123');
                  handleLogin('demo@logsentinel.io', 'password123');
                }}
                className="btn btn-secondary"
                style={{ width: '100%', fontSize: '11px', justifyContent: 'space-between' }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                  SecOps Lead Operator (Sarah Connor)
                </span>
                <span className="badge badge-cyan" style={{ fontSize: '9px' }}>OPERATOR</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail('admin@logsentinel.io');
                  setPassword('admin123');
                  handleLogin('admin@logsentinel.io', 'admin123');
                }}
                className="btn btn-secondary"
                style={{ width: '100%', fontSize: '11px', justifyContent: 'space-between' }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck style={{ width: '13px', height: '13px', color: 'var(--cyber-red)' }} />
                  Defense Systems Administrator (SOC Admin)
                </span>
                <span className="badge badge-critical" style={{ fontSize: '9px' }}>ADMIN</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
