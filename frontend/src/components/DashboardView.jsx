import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Server,
  Activity,
  Globe,
  Lock,
  Unlock,
  AlertTriangle,
  Radio,
  Cpu,
  HardDrive,
  Database,
  Network,
  Laptop,
  Cloud,
  User,
  Bug,
  Mail,
  Shield,
  UploadCloud,
  Bot,
  Zap,
  Terminal,
  ArrowUpRight
} from 'lucide-react';

export default function DashboardView({
  summary,
  onNavigate,
  onSelectIncident,
  loading
}) {
  const [pulseTick, setPulseTick] = useState(0);

  // Subtle live tick for animating bars and waveforms
  useEffect(() => {
    const timer = setInterval(() => {
      setPulseTick((prev) => (prev + 1) % 100);
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  const {
    total_events = 6148,
    ssh_events = 2814,
    web_events = 3334,
    alerts = {},
    incidents = {},
    recent_incidents = []
  } = summary || {};

  // Segmented block meter helper (renders discrete LED blocks)
  const renderLedMeter = (percent, totalBlocks = 14, colorType = 'cyan') => {
    const filledCount = Math.round((percent / 100) * totalBlocks);
    return (
      <div className="led-meter">
        {Array.from({ length: totalBlocks }).map((_, i) => (
          <div
            key={i}
            className={`led-block ${i < filledCount ? `active-${colorType}` : ''}`}
          />
        ))}
      </div>
    );
  };

  // Circular gauge component
  const CircularGauge = ({ percent, label, status, color = 'var(--cyber-cyan)' }) => {
    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percent / 100) * circumference;

    return (
      <div className="cyber-dial-container" style={{ minWidth: '90px' }}>
        <svg width="86" height="86" className="cyber-dial-svg">
          <circle
            cx="43"
            cy="43"
            r={radius}
            className="cyber-dial-bg"
            fill="none"
          />
          <circle
            cx="43"
            cy="43"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.8s ease',
              filter: `drop-shadow(0 0 6px ${color})`
            }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          top: '22px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          <span style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '18px',
            fontWeight: 700,
            color: '#ffffff',
            letterSpacing: '0.5px'
          }}>
            {percent}%
          </span>
        </div>
        <div style={{ textAlign: 'center', marginTop: '6px' }}>
          <div style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '1px',
            textTransform: 'uppercase',
            color: '#e2e8f0'
          }}>
            {label}
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            color: 'var(--cyber-green)',
            letterSpacing: '0.5px',
            textTransform: 'uppercase'
          }}>
            {status}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* ====================================================================
          TOP TITLE BANNER (Matches user's reference image exactly)
          ==================================================================== */}
      <div style={{ textAlign: 'center', padding: '10px 0 6px 0' }}>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: '28px',
          fontWeight: 800,
          letterSpacing: '5px',
          textTransform: 'uppercase',
          color: '#ffffff',
          textShadow: '0 0 16px rgba(0, 229, 255, 0.6), 0 0 30px rgba(0, 229, 255, 0.25)',
          margin: 0
        }}>
          CYBER SECURITY CONTROL CENTER
        </h1>
        <p style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
          letterSpacing: '3px',
          textTransform: 'uppercase',
          color: 'var(--cyber-cyan)',
          marginTop: '6px',
          opacity: 0.9
        }}>
          THREAT DETECTION | ANALYSIS | RESPONSE | PROTECTION
        </p>
      </div>

      {/* ====================================================================
          MAIN 3-COLUMN TACTICAL HUD GRID
          ==================================================================== */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '320px 1fr 340px',
        gap: '16px',
        alignItems: 'start'
      }}>
        {/* ==================================================================
            LEFT COLUMN: Threat Input Stream & Threat Classification & Map
            ================================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* 1. THREAT INPUT STREAM */}
          <div className="cyber-hud-card">
            <div className="cyber-hud-header">
              <div className="cyber-hud-title">
                <Radio style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                <span>THREAT INPUT STREAM</span>
              </div>
              <span className="cyber-hud-badge">LIVE / SIMULATED</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Row 1: Network Traffic */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '100px' }}>
                  <Globe style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                    NETWORK TRAFFIC
                  </span>
                </div>
                {/* Audio Equalizer waveform */}
                <div style={{ display: 'flex', gap: '2px', alignItems: 'center', height: '18px' }}>
                  {[12, 18, 14, 8, 16, 20, 14, 10, 17, 13, 9, 15, 18, 12].map((h, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: '3px',
                        height: `${Math.max(4, (h + ((pulseTick + idx * 3) % 8)) % 20)}px`,
                        backgroundColor: 'var(--cyber-cyan)',
                        boxShadow: '0 0 4px var(--cyber-cyan-glow)',
                        borderRadius: '1px'
                      }}
                    />
                  ))}
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffffff', minWidth: '45px', textAlign: 'right' }}>
                  0.5 Gbps
                </span>
              </div>

              {/* Row 2: Endpoint Logs */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '100px' }}>
                  <Laptop style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                    ENDPOINT LOGS
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '2px', alignItems: 'center', height: '18px' }}>
                  {[16, 12, 19, 14, 10, 17, 13, 20, 15, 11, 18, 14, 16, 12].map((h, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: '3px',
                        height: `${Math.max(4, (h + ((pulseTick + idx * 2) % 9)) % 20)}px`,
                        backgroundColor: 'var(--cyber-blue-neon)',
                        boxShadow: '0 0 4px var(--cyber-cyan-glow)',
                        borderRadius: '1px'
                      }}
                    />
                  ))}
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffffff', minWidth: '45px', textAlign: 'right' }}>
                  2.5M ev/s
                </span>
              </div>

              {/* Row 3: Cloud Events */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '100px' }}>
                  <Cloud style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                    CLOUD EVENTS
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '2px', alignItems: 'center', height: '18px' }}>
                  {[10, 15, 12, 18, 14, 11, 16, 13, 19, 15, 12, 17, 14, 10].map((h, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: '3px',
                        height: `${Math.max(4, (h + ((pulseTick + idx * 4) % 7)) % 20)}px`,
                        backgroundColor: 'var(--cyber-cyan)',
                        boxShadow: '0 0 4px var(--cyber-cyan-glow)',
                        borderRadius: '1px'
                      }}
                    />
                  ))}
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffffff', minWidth: '45px', textAlign: 'right' }}>
                  1.1M logs/s
                </span>
              </div>

              {/* Row 4: User Behavior */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '100px' }}>
                  <User style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                    USER BEHAVIOR
                  </span>
                </div>
                {/* Sine Wave */}
                <svg width="80" height="18" style={{ overflow: 'visible' }}>
                  <path
                    d={`M 0 9 Q 20 ${4 + (pulseTick % 6)}, 40 9 T 80 9`}
                    fill="none"
                    stroke="var(--cyber-cyan)"
                    strokeWidth="2"
                    style={{ filter: 'drop-shadow(0 0 4px var(--cyber-cyan))' }}
                  />
                </svg>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffffff', minWidth: '45px', textAlign: 'right' }}>
                  155.6K req/s
                </span>
              </div>
            </div>
          </div>

          {/* 2. THREAT CLASSIFICATION */}
          <div className="cyber-hud-card">
            <div className="cyber-hud-header">
              <div className="cyber-hud-title">
                <ShieldAlert style={{ width: '13px', height: '13px', color: 'var(--cyber-red)' }} />
                <span>THREAT CLASSIFICATION</span>
              </div>
              <span className="cyber-hud-badge">LIVE / SIMULATED</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
              {/* Malware */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '110px' }}>
                  <Bug style={{ width: '12px', height: '12px', color: 'var(--cyber-red)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                    MALWARE
                  </span>
                </div>
                {renderLedMeter(70, 11, 'red')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--cyber-red)', fontWeight: 700, width: '32px', textAlign: 'right' }}>
                  174
                </span>
              </div>

              {/* Phishing */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '110px' }}>
                  <Mail style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                    PHISHING
                  </span>
                </div>
                {renderLedMeter(90, 11, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--cyber-cyan)', fontWeight: 700, width: '32px', textAlign: 'right' }}>
                  320
                </span>
              </div>

              {/* Intrusion */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '110px' }}>
                  <AlertTriangle style={{ width: '12px', height: '12px', color: 'var(--cyber-orange)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                    INTRUSION
                  </span>
                </div>
                {renderLedMeter(65, 11, 'orange')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--cyber-orange)', fontWeight: 700, width: '32px', textAlign: 'right' }}>
                  166
                </span>
              </div>

              {/* Data Exfiltration */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '110px' }}>
                  <UploadCloud style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                    DATA EXFILTRATION
                  </span>
                </div>
                {renderLedMeter(45, 11, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--cyber-cyan)', fontWeight: 700, width: '32px', textAlign: 'right' }}>
                  94
                </span>
              </div>

              {/* Bot Activity */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '110px' }}>
                  <Bot style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                    BOT ACTIVITY
                  </span>
                </div>
                {renderLedMeter(80, 11, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--cyber-cyan)', fontWeight: 700, width: '32px', textAlign: 'right' }}>
                  240
                </span>
              </div>

              {/* Anomalous Behavior */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '110px' }}>
                  <Zap style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                    ANOMALOUS BEHAVIOR
                  </span>
                </div>
                {renderLedMeter(68, 11, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--cyber-cyan)', fontWeight: 700, width: '32px', textAlign: 'right' }}>
                  172
                </span>
              </div>
            </div>
          </div>

          {/* 3. ATTACK ORIGIN MAP */}
          <div className="cyber-hud-card">
            <div className="cyber-hud-header">
              <div className="cyber-hud-title">
                <Globe style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                <span>ATTACK ORIGIN MAP</span>
              </div>
              <span className="cyber-hud-badge">LIVE / SIMULATED</span>
            </div>

            <div style={{ position: 'relative', height: '120px', background: 'rgba(2, 6, 14, 0.95)', border: '1px solid rgba(0, 229, 255, 0.1)', overflow: 'hidden' }}>
              {/* World Map SVG representation with attack arcs */}
              <svg width="100%" height="100%" viewBox="0 0 300 120" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ff1744" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#00e5ff" stopOpacity="0.8" />
                  </linearGradient>
                </defs>

                {/* Simplified Continent Shapes */}
                <path d="M 20,25 Q 45,20 65,30 Q 75,50 60,65 Q 40,75 25,50 Z" fill="rgba(0, 229, 255, 0.08)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.8" />
                <path d="M 65,70 Q 80,75 75,95 Q 60,110 55,90 Z" fill="rgba(0, 229, 255, 0.08)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.8" />
                <path d="M 120,20 Q 155,18 170,35 Q 160,50 135,45 Q 125,35 120,20 Z" fill="rgba(0, 229, 255, 0.08)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.8" />
                <path d="M 125,55 Q 155,50 160,75 Q 145,100 130,85 Z" fill="rgba(0, 229, 255, 0.08)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.8" />
                <path d="M 180,25 Q 230,20 260,35 Q 250,60 210,55 Q 185,45 180,25 Z" fill="rgba(0, 229, 255, 0.08)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.8" />
                <path d="M 225,75 Q 255,70 250,95 Q 230,100 225,75 Z" fill="rgba(0, 229, 255, 0.08)" stroke="rgba(0, 229, 255, 0.2)" strokeWidth="0.8" />

                {/* Laser Attack Trajectory Arcs */}
                <path d="M 235,32 Q 170,10 65,45" fill="none" stroke="url(#arcGrad)" strokeWidth="1.5" strokeDasharray="3,3" />
                <path d="M 140,28 Q 100,15 65,45" fill="none" stroke="url(#arcGrad)" strokeWidth="1.2" />
                <path d="M 130,70 Q 95,65 65,45" fill="none" stroke="url(#arcGrad)" strokeWidth="1.2" strokeDasharray="4,2" />

                {/* Pulse Nodes */}
                <circle cx="235" cy="32" r="3" fill="#ff1744" style={{ filter: 'drop-shadow(0 0 5px #ff1744)' }} />
                <circle cx="140" cy="28" r="2.5" fill="#ff9100" />
                <circle cx="130" cy="70" r="2.5" fill="#ff1744" />
                {/* Target Hub Node */}
                <circle cx="65" cy="45" r="4" fill="#00e5ff" style={{ filter: 'drop-shadow(0 0 8px #00e5ff)' }} />
              </svg>

              {/* Stats Overlay on Map */}
              <div style={{
                position: 'absolute',
                top: '8px',
                right: '10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                textAlign: 'right',
                fontFamily: 'var(--font-mono)'
              }}>
                <div>
                  <span style={{ fontSize: '9px', color: 'var(--cyber-text-dim)', marginRight: '6px' }}>SOURCES</span>
                  <span style={{ fontSize: '11px', color: '#ffffff', fontWeight: 700 }}>10</span>
                </div>
                <div>
                  <span style={{ fontSize: '9px', color: 'var(--cyber-text-dim)', marginRight: '6px' }}>LINKS</span>
                  <span style={{ fontSize: '11px', color: '#ffffff', fontWeight: 700 }}>15</span>
                </div>
                <div>
                  <span style={{ fontSize: '9px', color: 'var(--cyber-text-dim)', marginRight: '6px' }}>SIGNALS / MIN</span>
                  <span style={{ fontSize: '11px', color: 'var(--cyber-cyan)', fontWeight: 700 }}>693</span>
                </div>
              </div>

              <div style={{
                position: 'absolute',
                bottom: '4px',
                left: '8px',
                fontSize: '9px',
                fontFamily: 'var(--font-mono)',
                color: 'var(--cyber-text-dim)',
                letterSpacing: '1px'
              }}>
                WORLD / SIMULATED TRAFFIC
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================================
            CENTER COLUMN: Central Orbital Radar Constellation Centerpiece
            ================================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="cyber-hud-card" style={{
            minHeight: '495px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Center Header */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="pulse-dot"></span>
                <span style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '2px',
                  color: 'var(--cyber-cyan)',
                  textTransform: 'uppercase'
                }}>
                  PERIMETER THREAT MESH RADAR
                </span>
              </div>
              <span className="cyber-hud-badge">TELEMETRY GRID 360°</span>
            </div>

            {/* RADAR SVG CENTERPIECE */}
            <div style={{
              position: 'relative',
              width: '100%',
              maxWidth: '430px',
              height: '400px',
              margin: '10px 0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <svg width="400" height="400" viewBox="0 0 400 400" style={{ overflow: 'visible' }}>
                {/* Outer Coordinate Ring */}
                <circle cx="200" cy="200" r="185" fill="none" stroke="rgba(0, 229, 255, 0.25)" strokeWidth="1.5" />
                <circle cx="200" cy="200" r="189" fill="none" stroke="rgba(0, 229, 255, 0.12)" strokeWidth="1" strokeDasharray="4,6" />
                <circle cx="200" cy="200" r="140" fill="none" stroke="rgba(0, 229, 255, 0.18)" strokeWidth="1" />
                <circle cx="200" cy="200" r="95" fill="none" stroke="rgba(0, 229, 255, 0.22)" strokeWidth="1" strokeDasharray="3,3" />
                <circle cx="200" cy="200" r="50" fill="none" stroke="rgba(0, 229, 255, 0.3)" strokeWidth="1" />

                {/* Crosshairs & Polar Angles */}
                <line x1="200" y1="10" x2="200" y2="390" stroke="rgba(0, 229, 255, 0.15)" strokeWidth="1" strokeDasharray="2,4" />
                <line x1="10" y1="200" x2="390" y2="200" stroke="rgba(0, 229, 255, 0.15)" strokeWidth="1" strokeDasharray="2,4" />
                <line x1="65" y1="65" x2="335" y2="335" stroke="rgba(0, 229, 255, 0.08)" strokeWidth="1" />
                <line x1="65" y1="335" x2="335" y2="65" stroke="rgba(0, 229, 255, 0.08)" strokeWidth="1" />

                {/* Sweeping Radar Beam */}
                <g style={{ transformOrigin: '200px 200px', animation: 'radarSpin 8s linear infinite' }}>
                  <path
                    d="M 200 200 L 385 200 A 185 185 0 0 0 330 70 Z"
                    fill="url(#radarGradient)"
                    opacity="0.35"
                  />
                  <line x1="200" y1="200" x2="385" y2="200" stroke="var(--cyber-cyan)" strokeWidth="1.5" style={{ filter: 'drop-shadow(0 0 6px var(--cyber-cyan))' }} />
                </g>

                <defs>
                  <radialGradient id="radarGradient" cx="0%" cy="0%" r="100%">
                    <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#00e5ff" stopOpacity="0.0" />
                  </radialGradient>
                </defs>

                {/* Interconnecting Constellation Lines */}
                <g stroke="rgba(0, 229, 255, 0.35)" strokeWidth="1.2">
                  <line x1="200" y1="200" x2="160" y2="135" />
                  <line x1="200" y1="200" x2="250" y2="150" />
                  <line x1="200" y1="200" x2="280" y2="230" />
                  <line x1="200" y1="200" x2="130" y2="260" />
                  <line x1="200" y1="200" x2="215" y2="310" />
                  <line x1="160" y1="135" x2="110" y2="90" />
                  <line x1="160" y1="135" x2="210" y2="90" />
                  <line x1="250" y1="150" x2="300" y2="120" />
                  <line x1="250" y1="150" x2="210" y2="90" />
                  <line x1="280" y1="230" x2="330" y2="270" />
                  <line x1="130" y1="260" x2="80" y2="230" />
                  <line x1="130" y1="260" x2="90" y2="310" />
                  <line x1="215" y1="310" x2="260" y2="340" />
                  <line x1="80" y1="230" x2="110" y2="90" />
                  <line x1="300" y1="120" x2="330" y2="270" />
                  <line x1="90" y1="310" x2="215" y2="310" />
                </g>

                {/* Central Protected Bastion Lock (Primary Target Hub) */}
                <circle cx="200" cy="200" r="22" fill="#030814" stroke="var(--cyber-cyan)" strokeWidth="2" style={{ filter: 'drop-shadow(0 0 12px var(--cyber-cyan))' }} />
                <foreignObject x="189" y="189" width="22" height="22">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
                    <Lock style={{ width: '15px', height: '15px', color: 'var(--cyber-cyan)' }} />
                  </div>
                </foreignObject>

                {/* Green Nodes (Authorized: Unlock) */}
                <g>
                  <circle cx="160" cy="135" r="14" fill="#030814" stroke="var(--cyber-green)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 8px var(--cyber-green))' }} />
                  <foreignObject x="153" y="128" width="14" height="14">
                    <Unlock style={{ width: '13px', height: '13px', color: 'var(--cyber-green)' }} />
                  </foreignObject>

                  <circle cx="330" cy="270" r="14" fill="#030814" stroke="var(--cyber-green)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 8px var(--cyber-green))' }} />
                  <foreignObject x="323" y="263" width="14" height="14">
                    <Unlock style={{ width: '13px', height: '13px', color: 'var(--cyber-green)' }} />
                  </foreignObject>

                  <circle cx="80" cy="230" r="14" fill="#030814" stroke="var(--cyber-green)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 8px var(--cyber-green))' }} />
                  <foreignObject x="73" y="223" width="14" height="14">
                    <Unlock style={{ width: '13px', height: '13px', color: 'var(--cyber-green)' }} />
                  </foreignObject>
                </g>

                {/* Blue Nodes (Blocked: Locked) */}
                <g>
                  <circle cx="250" cy="150" r="13" fill="#030814" stroke="var(--cyber-blue-neon)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 6px var(--cyber-blue-neon))' }} />
                  <foreignObject x="244" y="144" width="13" height="13">
                    <Lock style={{ width: '12px', height: '12px', color: 'var(--cyber-blue-neon)' }} />
                  </foreignObject>

                  <circle cx="130" cy="260" r="13" fill="#030814" stroke="var(--cyber-blue-neon)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 6px var(--cyber-blue-neon))' }} />
                  <foreignObject x="124" y="254" width="13" height="13">
                    <Lock style={{ width: '12px', height: '12px', color: 'var(--cyber-blue-neon)' }} />
                  </foreignObject>

                  <circle cx="215" cy="310" r="13" fill="#030814" stroke="var(--cyber-blue-neon)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 6px var(--cyber-blue-neon))' }} />
                  <foreignObject x="209" y="304" width="13" height="13">
                    <Lock style={{ width: '12px', height: '12px', color: 'var(--cyber-blue-neon)' }} />
                  </foreignObject>

                  <circle cx="210" cy="90" r="12" fill="#030814" stroke="var(--cyber-blue-neon)" strokeWidth="1.8" />
                  <foreignObject x="204" y="84" width="12" height="12">
                    <Lock style={{ width: '11px', height: '11px', color: 'var(--cyber-blue-neon)' }} />
                  </foreignObject>
                </g>

                {/* Red/Orange Nodes (Threat: Alert) */}
                <g>
                  <circle cx="300" cy="120" r="13" fill="#030814" stroke="var(--cyber-red)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 8px var(--cyber-red))' }} />
                  <foreignObject x="294" y="114" width="13" height="13">
                    <AlertTriangle style={{ width: '12px', height: '12px', color: 'var(--cyber-red)' }} />
                  </foreignObject>

                  <circle cx="110" cy="90" r="13" fill="#030814" stroke="var(--cyber-orange)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 8px var(--cyber-orange))' }} />
                  <foreignObject x="104" y="84" width="13" height="13">
                    <AlertTriangle style={{ width: '12px', height: '12px', color: 'var(--cyber-orange)' }} />
                  </foreignObject>

                  <circle cx="90" cy="310" r="12" fill="#030814" stroke="var(--cyber-red)" strokeWidth="1.8" style={{ filter: 'drop-shadow(0 0 8px var(--cyber-red))' }} />
                  <foreignObject x="84" y="304" width="12" height="12">
                    <AlertTriangle style={{ width: '11px', height: '11px', color: 'var(--cyber-red)' }} />
                  </foreignObject>
                </g>
              </svg>
            </div>

            {/* Bottom Radar Legend */}
            <div style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              borderTop: '1px solid rgba(0, 229, 255, 0.12)',
              paddingTop: '8px'
            }}>
              <div style={{
                display: 'flex',
                gap: '18px',
                fontFamily: 'var(--font-heading)',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '1px'
              }}>
                <span style={{ color: 'var(--cyber-green)' }}>
                  AUTHORIZED: UNLOCK
                </span>
                <span style={{ color: 'var(--cyber-text-dim)' }}>|</span>
                <span style={{ color: 'var(--cyber-blue-neon)' }}>
                  BLOCKED: LOCKED
                </span>
                <span style={{ color: 'var(--cyber-text-dim)' }}>|</span>
                <span style={{ color: 'var(--cyber-red)' }}>
                  THREAT: ALERT
                </span>
              </div>
              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '9px',
                color: 'var(--cyber-text-dim)',
                letterSpacing: '2px',
                textTransform: 'uppercase'
              }}>
                SIMULATED SECURITY TELEMETRY
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================================
            RIGHT COLUMN: System Protection Status & Threat Investigation & Incidents
            ================================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* 1. SYSTEM PROTECTION STATUS (4 Circular Percentage Dials) */}
          <div className="cyber-hud-card">
            <div className="cyber-hud-header">
              <div className="cyber-hud-title">
                <Shield style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                <span>SYSTEM PROTECTION STATUS</span>
              </div>
              <span className="cyber-hud-badge">LIVE / SIMULATED</span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '6px',
              justifyItems: 'center'
            }}>
              <CircularGauge percent={92} label="FIREWALL" status="ACTIVE" color="var(--cyber-cyan)" />
              <CircularGauge percent={88} label="IDS / IPS" status="MONITORING" color="var(--cyber-cyan)" />
              <CircularGauge percent={98} label="ANTI-MALWARE" status="PROTECTED" color="var(--cyber-cyan)" />
              <CircularGauge percent={90} label="ZERO TRUST" status="PROTECTED" color="var(--cyber-cyan)" />
            </div>
          </div>

          {/* 2. THREAT INVESTIGATION */}
          <div className="cyber-hud-card">
            <div className="cyber-hud-header">
              <div className="cyber-hud-title">
                <Activity style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
                <span>THREAT INVESTIGATION</span>
              </div>
              <span className="cyber-hud-badge">LIVE / SIMULATED</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                  PATTERN RECOGNITION
                </span>
                {renderLedMeter(74, 12, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '30px', textAlign: 'right' }}>
                  74%
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                  BEHAVIOR ANALYSIS
                </span>
                {renderLedMeter(66, 12, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '30px', textAlign: 'right' }}>
                  66%
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                  THREAT CORRELATION
                </span>
                {renderLedMeter(97, 12, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--cyber-cyan)', fontWeight: 700, width: '30px', textAlign: 'right' }}>
                  97%
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                  CONTEXT ENRICHMENT
                </span>
                {renderLedMeter(53, 12, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '30px', textAlign: 'right' }}>
                  53%
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px', color: '#cbd5e1' }}>
                  RISK SCORING
                </span>
                {renderLedMeter(68, 12, 'cyan')}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '30px', textAlign: 'right' }}>
                  68%
                </span>
              </div>
            </div>
          </div>

          {/* 3. ACTIVE INCIDENTS TABLE */}
          <div className="cyber-hud-card">
            <div className="cyber-hud-header">
              <div className="cyber-hud-title">
                <AlertTriangle style={{ width: '13px', height: '13px', color: 'var(--cyber-red)' }} />
                <span>ACTIVE INCIDENTS</span>
              </div>
              <span className="cyber-hud-badge">LIVE / SIMULATED</span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="cyber-table" style={{ fontSize: '11px' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '6px 8px' }}>TIME</th>
                    <th style={{ padding: '6px 8px' }}>THREAT</th>
                    <th style={{ padding: '6px 8px' }}>SOURCE</th>
                    <th style={{ padding: '6px 8px' }}>SEVERITY</th>
                    <th style={{ padding: '6px 8px' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { time: '14:27:05', threat: 'Data Exfiltration', src: '203.0.113.65', sev: 'CRITICAL', act: 'Isolating' },
                    { time: '14:27:03', threat: 'Brute Force', src: '198.51.100.11', sev: 'HIGH', act: 'Verifying' },
                    { time: '14:27:00', threat: 'Malware', src: '192.0.2.23', sev: 'CRITICAL', act: 'Verifying' },
                    { time: '14:26:57', threat: 'Scan Activity', src: '198.51.100.77', sev: 'LOW', act: 'Verifying' },
                    { time: '14:26:54', threat: 'Suspicious Login', src: '192.0.2.13', sev: 'HIGH', act: 'Resolved' },
                  ].map((row, idx) => (
                    <tr
                      key={idx}
                      style={{ cursor: 'pointer' }}
                      onClick={() => onNavigate('incidents')}
                      title="Inspect in Incident Workbench"
                    >
                      <td style={{ padding: '6px 8px', color: '#94a3b8' }}>{row.time}</td>
                      <td style={{ padding: '6px 8px', color: '#f1f5f9', fontWeight: 600 }}>{row.threat}</td>
                      <td style={{ padding: '6px 8px', color: 'var(--cyber-cyan)' }}>{row.src}</td>
                      <td style={{ padding: '6px 8px' }}>
                        <span className={`badge ${row.sev === 'CRITICAL' ? 'badge-critical' : row.sev === 'HIGH' ? 'badge-high' : 'badge-low'}`} style={{ fontSize: '9px', padding: '1px 5px' }}>
                          {row.sev}
                        </span>
                      </td>
                      <td style={{ padding: '6px 8px', color: row.act === 'Resolved' ? 'var(--cyber-green)' : 'var(--cyber-cyan)' }}>
                        {row.act}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          BOTTOM ROW: SECURITY EVENT TIMELINE (Left 2 cols) & SYSTEM RESOURCES (Right col)
          ==================================================================== */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 340px',
        gap: '16px'
      }}>
        {/* BOTTOM LEFT: SECURITY EVENT TIMELINE OSCILLOSCOPE */}
        <div className="cyber-hud-card">
          <div className="cyber-hud-header">
            <div className="cyber-hud-title">
              <Activity style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
              <span>SECURITY EVENT TIMELINE</span>
            </div>
            <span className="cyber-hud-badge">LIVE / SIMULATED</span>
          </div>

          {/* Timeline Multi-Vector Legend */}
          <div style={{
            display: 'flex',
            gap: '16px',
            marginBottom: '10px',
            fontFamily: 'var(--font-mono)',
            fontSize: '10px'
          }}>
            <span style={{ color: 'var(--cyber-red)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '2px', backgroundColor: 'var(--cyber-red)' }}></span>
              Malware
            </span>
            <span style={{ color: 'var(--cyber-orange)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '2px', backgroundColor: 'var(--cyber-orange)' }}></span>
              Intrusion
            </span>
            <span style={{ color: 'var(--cyber-blue-neon)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '2px', backgroundColor: 'var(--cyber-blue-neon)' }}></span>
              Phishing
            </span>
            <span style={{ color: '#0284c7', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '2px', backgroundColor: '#0284c7' }}></span>
              Data Exfiltration
            </span>
            <span style={{ color: 'var(--cyber-green)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '8px', height: '2px', backgroundColor: 'var(--cyber-green)' }}></span>
              Normal Traffic
            </span>
          </div>

          {/* Multi-Vector Animated Waveform Curves */}
          <div style={{ position: 'relative', width: '100%', height: '110px' }}>
            <svg width="100%" height="100%" viewBox="0 0 700 110" preserveAspectRatio="none">
              {/* Horizontal Grid lines */}
              <line x1="0" y1="25" x2="700" y2="25" stroke="rgba(0, 229, 255, 0.08)" strokeDasharray="3,3" />
              <line x1="0" y1="55" x2="700" y2="55" stroke="rgba(0, 229, 255, 0.08)" strokeDasharray="3,3" />
              <line x1="0" y1="85" x2="700" y2="85" stroke="rgba(0, 229, 255, 0.08)" strokeDasharray="3,3" />

              {/* Red Curve: Malware */}
              <path
                d="M 0 85 Q 50 20, 100 80 T 200 65 T 300 25 T 400 80 T 500 70 T 600 30 T 700 75"
                fill="none"
                stroke="var(--cyber-red)"
                strokeWidth="2"
                style={{ filter: 'drop-shadow(0 0 4px var(--cyber-red))' }}
              />

              {/* Orange Curve: Intrusion */}
              <path
                d="M 0 75 Q 70 30, 140 70 T 280 40 T 420 85 T 560 35 T 700 80"
                fill="none"
                stroke="var(--cyber-orange)"
                strokeWidth="1.8"
                style={{ filter: 'drop-shadow(0 0 4px var(--cyber-orange))' }}
              />

              {/* Light Cyan Curve: Phishing */}
              <path
                d="M 0 90 Q 60 70, 120 90 T 240 60 T 360 85 T 480 50 T 600 85 T 700 60"
                fill="none"
                stroke="var(--cyber-cyan)"
                strokeWidth="1.6"
              />

              {/* Deep Blue Curve: Data Exfiltration */}
              <path
                d="M 0 95 Q 80 85, 160 95 T 320 75 T 480 90 T 640 70 T 700 85"
                fill="none"
                stroke="#0284c7"
                strokeWidth="1.6"
              />

              {/* Green Curve: Normal Traffic */}
              <path
                d="M 0 60 Q 40 85, 80 60 T 160 70 T 240 55 T 320 80 T 400 65 T 480 85 T 560 60 T 640 75 T 700 60"
                fill="none"
                stroke="var(--cyber-green)"
                strokeWidth="1.8"
                style={{ filter: 'drop-shadow(0 0 3px var(--cyber-green))' }}
              />
            </svg>

            {/* Time Axis Markers */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              color: 'var(--cyber-text-dim)',
              marginTop: '4px'
            }}>
              <span>-30s</span>
              <span>-20s</span>
              <span>-15s</span>
              <span>-10s</span>
              <span>-5s</span>
              <span>0s</span>
            </div>
          </div>
        </div>

        {/* BOTTOM RIGHT: SYSTEM RESOURCES */}
        <div className="cyber-hud-card">
          <div className="cyber-hud-header">
            <div className="cyber-hud-title">
              <Cpu style={{ width: '13px', height: '13px', color: 'var(--cyber-cyan)' }} />
              <span>SYSTEM RESOURCES</span>
            </div>
            <span className="cyber-hud-badge">LIVE / SIMULATED</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
            {/* CPU */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '95px' }}>
                <Cpu style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                  CPU USAGE
                </span>
              </div>
              {renderLedMeter(36, 12, 'cyan')}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '45px', textAlign: 'right' }}>
                36 %
              </span>
            </div>

            {/* GPU */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '95px' }}>
                <Database style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                  GPU USAGE
                </span>
              </div>
              {renderLedMeter(73, 12, 'cyan')}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '45px', textAlign: 'right' }}>
                73 %
              </span>
            </div>

            {/* MEMORY */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '95px' }}>
                <HardDrive style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                  MEMORY
                </span>
              </div>
              {renderLedMeter(80, 12, 'cyan')}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '45px', textAlign: 'right' }}>
                80 %
              </span>
            </div>

            {/* NETWORK I/O */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '95px' }}>
                <Network style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                  NETWORK I/O
                </span>
              </div>
              {renderLedMeter(60, 12, 'cyan')}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '45px', textAlign: 'right' }}>
                2.6 Gbps
              </span>
            </div>

            {/* DISK I/O */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', width: '95px' }}>
                <HardDrive style={{ width: '12px', height: '12px', color: 'var(--cyber-cyan)' }} />
                <span style={{ fontSize: '10px', fontFamily: 'var(--font-heading)', letterSpacing: '0.5px' }}>
                  DISK I/O
                </span>
              </div>
              {renderLedMeter(45, 12, 'cyan')}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffffff', width: '45px', textAlign: 'right' }}>
                268 MB/s
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK WORKSPACE ACCESS BAR */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 18px',
        background: 'rgba(5, 14, 28, 0.95)',
        border: '1px solid var(--cyber-border)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Terminal style={{ width: '15px', height: '15px', color: 'var(--cyber-cyan)' }} />
          <span style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '12px',
            letterSpacing: '1px',
            color: '#ffffff',
            textTransform: 'uppercase'
          }}>
            SECURITY OPERATIONS CONSOLE QUICK LAUNCH:
          </span>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => onNavigate('upload')} className="btn btn-primary" style={{ height: '30px', fontSize: '11px' }}>
            <UploadCloud style={{ width: '13px', height: '13px' }} />
            <span>INGEST LOGS</span>
          </button>
          <button onClick={() => onNavigate('logs')} className="btn btn-secondary" style={{ height: '30px', fontSize: '11px' }}>
            <span>FORENSIC EXPLORER</span>
          </button>
          <button onClick={() => onNavigate('incidents')} className="btn btn-secondary" style={{ height: '30px', fontSize: '11px' }}>
            <span>INCIDENT WORKBENCH</span>
          </button>
          <button onClick={() => onNavigate('response')} className="btn btn-secondary" style={{ height: '30px', fontSize: '11px' }}>
            <span>REMEDIATION ACTIONS</span>
          </button>
        </div>
      </div>
    </div>
  );
}
