import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import Background3D from './Background3D';
import Globe from './Globe';
import { Mail, FileText, ScanEye, ShieldAlert, Wifi, Bug } from 'lucide-react';
import { generateAttack, generateConsoleMessages, severityToThreatDelta } from './attackEngine';
import PipelineWidget from './PipelineWidget';
import ReportSlideout from './ReportSlideout';
import ReasoningEngineWidget from './ReasoningEngineWidget';
import NeuralNetworkOverlay from './NeuralNetworkOverlay';
import {
  investigateAttack,
  severityToThreatLevel,
  severityToColor,
  normalizeSeverity,
} from './sentinelApi';

/* ═══════════════════════════════════
   TILT CARD — Independent 3D hover
   ═══════════════════════════════════ */
function TiltCard({ children, className, style, delay = 0 }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x, { stiffness: 300, damping: 20 });
  const mouseYSpring = useSpring(y, { stiffness: 300, damping: 20 });
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ['8deg', '-8deg']);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ['-8deg', '8deg']);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const handleMouseLeave = () => { x.set(0); y.set(0); };

  return (
    <motion.div
      className={`widget card-3d glass-panel ${className || ''}`}
      style={{ ...style, rotateX, rotateY, transformPerspective: 1200 }}
      onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, y: 60, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{
        scale: 1.03,
        boxShadow: '0 35px 70px rgba(0,0,0,0.8), 0 0 25px rgba(0,210,255,0.3), inset 0 0 50px rgba(0,210,255,0.15)',
        borderColor: 'rgba(0,210,255,0.7)',
      }}
    >
      <div className="corner top-left" /><div className="corner top-right" />
      <div className="corner bottom-left" /><div className="corner bottom-right" />
      {children}
      <div className="animated-border" />
      <div className="holographic-overlay" />
    </motion.div>
  );
}

/* ═══════════════════════════════════
   LIVE TYPEWRITER — auto-queuing
   ═══════════════════════════════════ */
const LiveTypewriter = ({ lines }) => {
  const containerRef = useRef(null);
  const [displayedLines, setDisplayedLines] = useState([]);
  const lineQueue = useRef([]);
  const isTyping = useRef(false);

  const typeNextLine = useCallback(() => {
    if (lineQueue.current.length === 0) { isTyping.current = false; return; }
    isTyping.current = true;
    const line = lineQueue.current.shift();
    const fullText = line.text;
    let i = 0;
    setDisplayedLines(prev => [...prev, { ...line, text: '' }]);
    const interval = setInterval(() => {
      i++;
      setDisplayedLines(prev => {
        const next = [...prev];
        next[next.length - 1] = { ...line, text: fullText.substring(0, i) };
        return next;
      });
      if (i >= fullText.length) { clearInterval(interval); setTimeout(typeNextLine, 60); }
    }, 16);
  }, []);

  useEffect(() => {
    if (lines.length > 0) {
      lineQueue.current.push(...lines);
      if (!isTyping.current) typeNextLine();
    }
  }, [lines, typeNextLine]);

  useEffect(() => {
    if (displayedLines.length > 30) setDisplayedLines(prev => prev.slice(-30));
    if (containerRef.current) containerRef.current.scrollTop = containerRef.current.scrollHeight;
  }, [displayedLines]);

  return (
    <div className="console-box scan-effect" ref={containerRef} style={{ overflowY: 'auto' }}>
      {displayedLines.map((line, i) => (
        <div className="console-line" key={i} style={line.color ? { color: line.color } : {}}>
          {line.text}
        </div>
      ))}
      <div className="console-cursor">_</div>
    </div>
  );
};

/* ═══════════════════════════════════
   COUNT UP — Numbers animate from 0
   ═══════════════════════════════════ */
const CountUp = ({ to, duration = 2, delay = 0.5 }) => {
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setStarted(true), delay * 1000);
    return () => clearTimeout(timeout);
  }, [delay]);

  useEffect(() => {
    if (!started) return;
    const numStr = String(to).replace(/[^\d.]/g, '');
    const end = parseFloat(numStr);
    if (isNaN(end)) { setCount(to); return; }
    const isDecimal = numStr.includes('.');
    const totalFrames = Math.round((duration * 1000) / 16);
    let frame = 0;
    const timer = setInterval(() => {
      frame++;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      const current = isDecimal ? parseFloat((end * progress).toFixed(1)) : Math.round(end * progress);
      setCount(current);
      if (frame >= totalFrames) { clearInterval(timer); setCount(end); }
    }, 16);
    return () => clearInterval(timer);
  }, [to, duration, started]);

  const suffix = String(to).replace(/[\d.,]/g, '');
  return <span>{typeof count === 'number' ? count.toLocaleString() : count}{suffix}</span>;
};

/* ═══════════════════════════════════
   ANIMATED VALUE — live metrics
   ═══════════════════════════════════ */
const AnimatedValue = ({ value, decimals = 0 }) => {
  const [displayed, setDisplayed] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const start = currentRef.current;
    const end = value;
    const diff = end - start;
    if (Math.abs(diff) < 0.01) { setDisplayed(end); return; }
    let frame = 0;
    const totalFrames = 30;
    const timer = setInterval(() => {
      frame++;
      const p = 1 - Math.pow(1 - frame / totalFrames, 3);
      setDisplayed(start + diff * p);
      if (frame >= totalFrames) { clearInterval(timer); setDisplayed(end); currentRef.current = end; }
    }, 16);
    return () => clearInterval(timer);
  }, [value]);

  return <span>{decimals > 0 ? displayed.toFixed(decimals) : Math.round(displayed).toLocaleString()}</span>;
};

/* Icon map */
const agentIconMap = {
  EmailAgent: Mail, LogAgent: FileText, MalwareAgent: Bug,
  NetworkAgent: Wifi, VisionAgent: ScanEye, CoordinatorAgent: ShieldAlert,
};

/* ═══════════════════════════════════
   APP — Main Dashboard
   ═══════════════════════════════════ */
export default function App() {
  const [time, setTime]         = useState(new Date());
  const [alerts, setAlerts]     = useState(14);
  const dashRef  = useRef(null);
  const globeRef = useRef(null);

  /* ── Live metrics ── */
  const [packetsPerSec, setPacketsPerSec]     = useState(12400);
  const [encryptedTraffic, setEncryptedTraffic] = useState(88.2);
  const [systemIntegrity]                     = useState(99.9);
  const [threatLevel, setThreatLevel]         = useState(42);
  const [threatLabel, setThreatLabel]         = useState('ELEVATED');
  const [shakeAlerts, setShakeAlerts]         = useState(false);

  /* ── Agent orchestration ── */
  const [agents, setAgents] = useState([
    { icon: 'EmailAgent',   name: 'EmailAgent',   state: 'IDLE', color: 'primary', progress: 100, scanning: false },
    { icon: 'LogAgent',     name: 'LogAgent',     state: 'IDLE', color: 'primary', progress: 100, scanning: false },
    { icon: 'MalwareAgent', name: 'MalwareAgent', state: 'IDLE', color: 'primary', progress: 100, scanning: false },
    { icon: 'NetworkAgent', name: 'NetworkAgent', state: 'IDLE', color: 'primary', progress: 100, scanning: false },
  ]);

  /* ── Feed & console ── */
  const [feed, setFeed]                     = useState([]);
  const feedIdCounter                       = useRef(0);
  const [newConsoleLines, setNewConsoleLines] = useState([]);
  const [investigatingFeedId, setInvestigatingFeedId] = useState(null);

  /* ── Investigation state ──
     activeInv      : the frontend attack object currently being investigated
     invApiStatus   : 'pending' | 'success' | 'error' | null
     invApiResponse : raw backend InvestigationResponse | null
     invApiError    : string | null
     showReport     : the report to display in the slideout
     invHistory     : array of past completed investigations
     selectedHistIdx: which history item is highlighted
  */
  const [activeInv, setActiveInv]           = useState(null);
  const [invApiStatus, setInvApiStatus]     = useState(null);
  const [invApiResponse, setInvApiResponse] = useState(null);
  const [invApiError, setInvApiError]       = useState(null);
  const [showReport, setShowReport]         = useState(null);
  const [invHistory, setInvHistory]         = useState([]);
  const [selectedHistIdx, setSelectedHistIdx] = useState(null);

  const invLockRef   = useRef(false);
  const abortCtrlRef = useRef(null);

  /* ── Timeline events (Investigation Timeline widget) ── */
  const [timelineEvents, setTimelineEvents] = useState([
    { time: '08:14:02', desc: 'Initial breach detected',  color: 'success' },
    { time: '08:15:45', desc: 'Agent isolated payload',   color: 'warning' },
    { time: '08:17:30', desc: 'Lateral movement blocked', color: 'danger'  },
  ]);

  /* ── Startup console ── */
  useEffect(() => {
    setNewConsoleLines([
      { text: '> Initializing SentinelAI Kernel... OK',         color: null },
      { text: '> Loading neural threat models... DONE',          color: null },
      { text: '> Establishing neural uplink... SUCCESS',         color: 'var(--success)' },
      { text: '> Scanning perimeter nodes... 3,492 online',      color: null },
      { text: '> Live threat monitoring ACTIVE',                 color: 'var(--primary)' },
      { text: '> Click any threat in the feed to investigate.',  color: 'var(--warning)' },
    ]);
  }, []);

  /* ────────────────────────────────────────────────────────
     REASONING ENGINE TIMELINE EVENT
     ─────────────────────────────────────────────────────── */
  const [hologramTexts, setHologramTexts] = useState([]);
  
  const handleReasoningEvent = useCallback((desc) => {
    const ts = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setTimelineEvents(prev => [...prev, { time: ts, desc, color: 'primary' }].slice(-10));
    
    // Create floating hologram text
    const id = Date.now() + Math.random();
    setHologramTexts(prev => [...prev, { id, text: desc }]);
    setTimeout(() => {
      setHologramTexts(prev => prev.filter(h => h.id !== id));
    }, 2500); // fade away naturally
  }, []);

  /* ────────────────────────────────────────────────────────
     SET AGENT SCANNING — activates agent card during inv
     ─────────────────────────────────────────────────────── */
  const activateAgent = useCallback((agentName, resetAfterMs = 0) => {
    // Normalise: backend may return "CoordinatorAgent" etc.
    const known = Object.keys(agentIconMap);
    const match = known.find(k => agentName?.includes(k.replace('Agent', ''))) ?? agentName;

    setAgents(prev => prev.map(a =>
      a.name === match
        ? { ...a, state: 'SCANNING', color: 'warning', progress: 0, scanning: true }
        : a
    ));

    if (resetAfterMs > 0) {
      let prog = 0;
      const iv = setInterval(() => {
        prog = Math.min(100, prog + Math.random() * 15 + 5);
        if (prog >= 100) {
          clearInterval(iv);
          setAgents(prev => prev.map(a =>
            a.name === match
              ? { ...a, state: 'COMPLETED', color: 'success', progress: 100, scanning: false }
              : a
          ));
          setTimeout(() => {
            setAgents(prev => prev.map(a =>
              a.name === match && a.state === 'COMPLETED'
                ? { ...a, state: 'IDLE', color: 'primary', scanning: false }
                : a
            ));
          }, 3000);
        } else {
          setAgents(prev => prev.map(a =>
            a.name === match && a.state === 'SCANNING'
              ? { ...a, progress: Math.round(prog) }
              : a
          ));
        }
      }, 300);
    }
  }, []);

  /* ────────────────────────────────────────────────────────
     START INVESTIGATION
     1. Lock, set active state
     2. Fire the backend API call
     3. Animate pipeline while waiting
     4. On response → update all widgets
     ─────────────────────────────────────────────────────── */
  const startInvestigation = useCallback(async (attack) => {
    if (invLockRef.current) return;
    invLockRef.current = true;

    // Cancel any prior in-flight request
    if (abortCtrlRef.current) abortCtrlRef.current.abort();
    const ctrl = new AbortController();
    abortCtrlRef.current = ctrl;

    // ── UI: start pipeline ──
    setActiveInv(attack);
    setInvApiStatus('pending');
    setInvApiResponse(null);
    setInvApiError(null);
    setInvestigatingFeedId(attack.id ?? null);

    // ── Console: initial investigation messages ──
    setNewConsoleLines([
      { text: `[${attack.timestamp}] ▶ Investigation triggered: ${attack.attackType}`, color: 'var(--warning)' },
      { text: `  Source: ${attack.source?.name} → Target: ${attack.destination?.name}`, color: null },
      { text: `  Severity hint: ${attack.severity}  |  Agent hint: ${attack.agent}`,    color: 'var(--primary)' },
      { text: `  Contacting SentinelAI backend...`,                                       color: null },
    ]);

    // ── Activate hint agent on card ──
    activateAgent(attack.agent);

    const invStartMs = performance.now();

    // ── API call (non-blocking — UI continues animating) ──
    const result = await investigateAttack(attack, ctrl.signal);

    if (result.ok === false && result.error === 'ABORTED') return;

    const execTimeMs = performance.now() - invStartMs;

    if (!result.ok) {
      // ── ERROR PATH ──
      setInvApiStatus('error');
      setInvApiError(result.error);
      invLockRef.current = false;

      setNewConsoleLines([
        { text: `  ✖ Backend error: ${result.error}`, color: 'var(--danger)' },
        { text: '  Dashboard remains operational.', color: 'var(--warning)' },
      ]);
      return;
    }

    // ── SUCCESS PATH ──
    const resp = result.data;
    const severity   = normalizeSeverity(resp.severity);
    const sevColor   = severityToColor(severity);
    const confPct    = (resp.confidence * 100).toFixed(1);

    setInvApiResponse(resp);
    setInvApiStatus('success');

    // ── Update threat meter from backend severity ──
    setThreatLevel(severityToThreatLevel(severity));

    // ── Activate the REAL agent from backend ──
    activateAgent(resp.agent, execTimeMs + 8000);

    // ── Console: backend result messages ──
    setNewConsoleLines([
      { text: `  ✓ Coordinator selected: ${resp.agent}`,                              color: 'var(--primary)'  },
      { text: `  ✓ Gemini Analysis complete`,                                          color: null               },
      { text: `  ✓ Confidence: ${confPct}%  |  Severity: ${severity}`,               color: severity === 'CRITICAL' || severity === 'HIGH' ? 'var(--danger)' : 'var(--primary)' },
      { text: `  ✓ IOC extraction complete (${resp.findings.length} indicators)`,    color: null               },
      { text: `  ✓ Report generated — exec time: ${(execTimeMs / 1000).toFixed(2)}s`, color: 'var(--success)'  },
    ]);

    // ── Update timeline widget ──
    const ts = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setTimelineEvents(prev => [
      ...prev,
      { time: ts, desc: `${resp.agent} — ${severity} threat confirmed`, color: severity === 'CRITICAL' || severity === 'HIGH' ? 'danger' : severity === 'MEDIUM' ? 'warning' : 'success' },
    ].slice(-6));

    // ── Append to live threat feed ──
    const feedItem = {
      id: ++feedIdCounter.current,
      attackObj: attack,
      type: attack.attackType,
      source: attack.source?.name ?? '?',
      destination: attack.destination?.name ?? '?',
      severity,
      severityColor: sevColor,
      timestamp: ts,
      isNew: true,
      danger: severity === 'HIGH' || severity === 'CRITICAL',
      fromInvestigation: true,
      agentUsed: resp.agent,
      summary: resp.summary,
    };
    setFeed(prev => [feedItem, ...prev].slice(0, 20));

    // ── Alerts counter ──
    if (severity === 'HIGH' || severity === 'CRITICAL') {
      setAlerts(a => a + 1);
      setShakeAlerts(true);
      setTimeout(() => setShakeAlerts(false), 1000);
    }
    
    // ── Cinematic IOC Discovery ──
    if (globeRef.current && globeRef.current.triggerIOCPulse) {
      globeRef.current.triggerIOCPulse(attack.destination?.code);
    }

    // ── Build report object ──
    const report = { attack, backendData: resp, execTimeMs };

    // ── Save to history ──
    setInvHistory(prev => [{
      id: attack.id ?? feedIdCounter.current,
      ts,
      agent: resp.agent,
      severity,
      sevColor,
      attackType: attack.attackType,
      report,
    }, ...prev].slice(0, 20));

    // ── Show report slideout after pipeline finishes (triggered via onComplete) ──
    // Store report in ref so onComplete can access it
    pendingReportRef.current = report;

  }, [activateAgent]);

  /* Ref to hold report until pipeline onComplete fires */
  const pendingReportRef = useRef(null);

  /* ── PIPELINE onComplete — slideout fires here ── */
  const handleInvComplete = useCallback(() => {
    if (pendingReportRef.current) {
      setShowReport(pendingReportRef.current);
      pendingReportRef.current = null;
    }
    setNewConsoleLines([{ text: '  ✓ Investigation complete — report ready.', color: 'var(--success)' }]);
    setTimeout(() => {
      setActiveInv(null);
      setInvApiStatus(null);
      setInvestigatingFeedId(null);
      invLockRef.current = false;
    }, 2000);
  }, []);

  /* ── CANCEL ── */
  const cancelInvestigation = useCallback(() => {
    if (abortCtrlRef.current) abortCtrlRef.current.abort();
    setActiveInv(null);
    setInvApiStatus(null);
    setInvApiError(null);
    setInvestigatingFeedId(null);
    invLockRef.current = false;
    pendingReportRef.current = null;
    setNewConsoleLines([{ text: '  ⚠ Investigation cancelled by operator.', color: 'var(--warning)' }]);
  }, []);

  /* ── Restore historical investigation ── */
  const restoreHistory = useCallback((histItem, idx) => {
    setSelectedHistIdx(idx);
    setShowReport(histItem.report);
    setNewConsoleLines([
      { text: `  ↩ Restoring investigation from ${histItem.ts}`, color: 'var(--primary)' },
      { text: `  Agent: ${histItem.agent}  |  Severity: ${histItem.severity}`, color: null },
    ]);
  }, []);

  /* ────────────────────────────────────────────────────────
     BACKGROUND ATTACK HANDLER (globe, feed, metrics)
     — never auto-starts a real investigation
     ─────────────────────────────────────────────────────── */
  const handleAttack = useCallback((attack) => {
    if (globeRef.current) globeRef.current.launchAttack(attack);

    const feedItem = {
      id: ++feedIdCounter.current,
      attackObj: attack,
      type: attack.attackType,
      source: attack.source.name,
      destination: attack.destination.name,
      severity: attack.severity,
      severityColor: attack.severityColor,
      timestamp: attack.timestamp,
      isNew: true,
      danger: attack.severity === 'HIGH' || attack.severity === 'CRITICAL',
    };
    setFeed(prev => [feedItem, ...prev].slice(0, 20));

    if (attack.severity === 'HIGH' || attack.severity === 'CRITICAL') setAlerts(a => a + 1);
    setThreatLevel(prev => Math.min(99, prev + severityToThreatDelta(attack.severity)));
    setNewConsoleLines(generateConsoleMessages(attack));
  }, []);

  /* ── DEMO MODE — fires a forced-high attack + investigation ── */
  const triggerDemo = useCallback(() => {
    const attack = generateAttack();
    const demoAttack = { ...attack, severity: 'HIGH', severityColor: '#ff2a2a', id: ++feedIdCounter.current };
    handleAttack(demoAttack);
    setTimeout(() => startInvestigation(demoAttack), 600);
  }, [handleAttack, startInvestigation]);

  /* ────────────────────────────────────────────────────────
     TIMERS: clock, mouse parallax, attack loop, metrics
     ─────────────────────────────────────────────────────── */
  useEffect(() => {
    const clockTimer = setInterval(() => setTime(new Date()), 1000);

    const dashboard = dashRef.current;
    const handleMouse = (e) => {
      if (!dashboard) return;
      gsap.to(dashboard, {
        rotateY: (window.innerWidth / 2 - e.clientX) / 120,
        rotateX: -(window.innerHeight / 2 - e.clientY) / 120,
        duration: 0.6, ease: 'power2.out',
      });
    };
    window.addEventListener('mousemove', handleMouse);

    const attackTimerRef = { current: null };
    const scheduleAttack = () => {
      const delay = 3000 + Math.random() * 2000;
      return setTimeout(() => {
        handleAttack(generateAttack());
        attackTimerRef.current = scheduleAttack();
      }, delay);
    };
    attackTimerRef.current = setTimeout(() => {
      handleAttack(generateAttack());
      attackTimerRef.current = scheduleAttack();
    }, 4000);

    const metricsTimer = setInterval(() => {
      setPacketsPerSec(prev => Math.max(8000, Math.min(18000, prev + (Math.random() - 0.5) * 800)));
      setEncryptedTraffic(prev => Math.max(80, Math.min(99, prev + (Math.random() - 0.5) * 2)));
    }, 1000);

    const decayTimer = setInterval(() => setThreatLevel(prev => Math.max(15, prev - 0.3)), 1000);

    return () => {
      clearInterval(clockTimer); clearInterval(metricsTimer); clearInterval(decayTimer);
      if (attackTimerRef.current) clearTimeout(attackTimerRef.current);
      window.removeEventListener('mousemove', handleMouse);
    };
  }, [handleAttack]);

  useEffect(() => {
    if (threatLevel >= 85)      setThreatLabel('CRITICAL RISK');
    else if (threatLevel >= 65) setThreatLabel('HIGH RISK');
    else if (threatLevel >= 40) setThreatLabel('ELEVATED');
    else                        setThreatLabel('MODERATE');
  }, [threatLevel]);

  const timeStr    = time.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const needleAngle = (threatLevel / 100) * 90;

  /* ────────────────────────────────────────────────────────
     RENDER
     ─────────────────────────────────────────────────────── */
  return (
    <div className={`app-root ${!!activeInv ? 'cinematic-mode' : ''}`}>
      <Background3D />
      <div className="ambient-background" />
      <div className="cyber-grid" />
      <div className="fog-layer" />
      <div className="scan-lines" />
      <div className="global-scan-wave" />
      <div className="volumetric-lighting" />

      {/* ─── REPORT SLIDE-OUT — fixed right edge, not a modal ─── */}
      <AnimatePresence>
        {showReport && (
          <ReportSlideout
            report={showReport}
            onDismiss={() => { setShowReport(null); setSelectedHistIdx(null); }}
          />
        )}
      </AnimatePresence>

      <div className="dashboard-container" id="dashboard" ref={dashRef} style={{ transformStyle: 'preserve-3d' }}>

        {/* ═══ HEADER ═══ */}
        <motion.header
          className="top-nav layer-3d"
          initial={{ opacity: 0, y: -60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="brand">
            <ShieldAlert size={28} className="primary glow-pulse" />
            <h1>SENTINEL OS <span className="status-indicator">KERNEL ONLINE</span></h1>
          </div>
          <div className="nav-metrics">
            <div className="metric-badge">SYS: <CountUp to="99.9%" delay={1} /></div>
            <div className="metric-badge">UPLINK: ACTIVE</div>
            <div className="time-display">{timeStr} UTC</div>
            <button className="demo-btn" onClick={triggerDemo}>⚡ DEMO INVESTIGATION</button>
          </div>
        </motion.header>

        <main className="grid-layout">

          {/* ═══ LEFT COLUMN ═══ */}
          <aside className="col-left">
            <TiltCard delay={0.2}>
              <div className="widget-header"><h2>SOC METRICS</h2><div className="neon-line" /></div>
              <div className="widget-content">
                <div className="data-row"><span className="label">System Integrity</span><span className="value success"><AnimatedValue value={systemIntegrity} decimals={1} />%</span></div>
                <div className="data-row"><span className="label">Packets / Sec</span><span className="value primary glow-text"><AnimatedValue value={packetsPerSec} /></span></div>
                <div className="data-row"><span className="label">Encrypted Traffic</span><span className="value"><AnimatedValue value={encryptedTraffic} decimals={1} />%</span></div>
                <div className="data-row"><span className="label">Critical Alerts</span><span className={`value danger glow-text ${shakeAlerts ? 'shake' : ''}`}>{alerts}</span></div>
              </div>
            </TiltCard>

            <TiltCard delay={0.4}>
              <div className="widget-header"><h2>AGENT ORCHESTRATION</h2><div className="neon-line" /></div>
              <div className="widget-content agent-list">
                {agents.map((agent, idx) => {
                  const IconComp = agentIconMap[agent.icon] || ShieldAlert;
                  // Highlight agent if it matches backend response
                  const isBackendAgent = invApiResponse?.agent?.includes(agent.name.replace('Agent',''));
                  return (
                    <motion.div
                      key={agent.name}
                      className={`agent-item ${agent.state === 'COMPLETED' ? 'completed' : ''} ${isBackendAgent && invApiStatus === 'success' ? 'backend-active' : ''} ${activeInv && agent.scanning ? 'cinematic-active' : ''}`}
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.8 + idx * 0.2, duration: 0.6 }}
                      whileHover={{ scale: 1.05, x: 8 }}
                    >
                      {activeInv && agent.scanning && <div className="cinematic-particles" />}
                      {agent.scanning && <div className="agent-scan-overlay" />}
                      <IconComp size={18} className={agent.color} style={{ filter: 'drop-shadow(0 0 5px currentColor)' }} />
                      <div className="agent-info" style={{ flex: 1, marginLeft: 10 }}>
                        <span className="agent-name">{agent.name}</span>
                        <span className={`agent-state ${agent.color}`} style={{ animation: agent.scanning ? 'pulse-anim 1.5s ease-in-out infinite' : 'none' }}>
                          {activeInv && agent.scanning ? 'Thinking...' : agent.state}
                        </span>
                      </div>
                      <div style={{ width: 40, height: 40, position: 'relative' }}>
                        <svg width="40" height="40" viewBox="0 0 40 40">
                          <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                          <motion.circle cx="20" cy="20" r="16" fill="none" stroke={`var(--${agent.color})`} strokeWidth="3"
                            strokeDasharray="100"
                            animate={{ strokeDashoffset: 100 - agent.progress, rotate: agent.scanning ? 360 : 0 }}
                            transition={{ strokeDashoffset: { duration: 0.5 }, rotate: { duration: 2, repeat: agent.scanning ? Infinity : 0, ease: 'linear' } }}
                            style={{ filter: `drop-shadow(0 0 6px var(--${agent.color}))`, transformOrigin: '50% 50%' }}
                          />
                        </svg>
                        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', fontSize: '0.6rem', fontFamily: 'var(--font-mono)' }}>
                          {agent.progress}%
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </TiltCard>

            <TiltCard delay={0.6}>
              <div className="widget-header"><h2>SYSTEM HEALTH</h2><div className="neon-line" /></div>
              <div className="widget-content">
                {[
                  { label: 'Memory Allocation', pct: '85%', cls: '' },
                  { label: 'CPU Usage',          pct: '42%', cls: 'warning' },
                  { label: 'Neural Core',         pct: '97%', cls: 'danger' },
                ].map((bar, i) => (
                  <div className="health-bar-container" key={i}>
                    <div className="health-label">{bar.label} <span className="percent">{bar.pct}</span></div>
                    <div className="health-track">
                      <motion.div className={`health-fill ${bar.cls}`}
                        initial={{ width: 0 }} animate={{ width: bar.pct }}
                        transition={{ duration: 1.5, delay: 0.8 + i * 0.25, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </TiltCard>
          </aside>

          {/* ═══ CENTER COLUMN ═══ */}
          <section className="col-center">
            <TiltCard delay={0.5} className="globe-widget highlight-panel" style={{ position: 'relative' }}>
              <div className="widget-header"><h2>GLOBAL THREAT MAP <span className="live-badge blink">LIVE</span></h2><div className="neon-line" /></div>
              
              <Globe ref={globeRef} />
              
              <NeuralNetworkOverlay active={invApiStatus === 'pending'} />
              
              <div className="hologram-texts-container">
                <AnimatePresence>
                  {hologramTexts.map(h => (
                    <motion.div key={h.id} className="floating-hologram-text"
                      initial={{ opacity: 0, y: 20, scale: 0.8 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -20, filter: 'blur(4px)' }}
                      transition={{ duration: 0.5 }}
                    >
                      {h.text}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="globe-overlay-stats layer-3d">
                <motion.div className="stat-box glass-panel floating-ui" whileHover={{ scale: 1.1 }}>
                  <span className="stat-value"><CountUp to="3492" delay={1.5} /></span>
                  <span className="stat-label">Active Nodes</span>
                </motion.div>
                <motion.div key={alerts} className={`stat-box glass-panel floating-ui float-delay ${shakeAlerts ? 'shake' : ''}`}
                  whileHover={{ scale: 1.1 }} animate={{ x: [0, -4, 4, -4, 4, 0] }} transition={{ duration: 0.3 }}>
                  <span className={`stat-value danger glow-text ${shakeAlerts ? 'shake' : ''}`}>{alerts}</span>
                  <span className="stat-label">Critical Alerts</span>
                </motion.div>
              </div>
            </TiltCard>

            <TiltCard delay={0.7} className="console-widget">
              <div className="widget-header"><h2>LIVE CONSOLE STREAM</h2><div className="neon-line" /></div>
              <LiveTypewriter lines={newConsoleLines} />
            </TiltCard>

            <ReasoningEngineWidget 
              isActive={!!activeInv} 
              apiStatus={invApiStatus} 
              apiResponse={invApiResponse} 
              onReasoningEvent={handleReasoningEvent}
              agentHint={activeInv?.agent}
            />

            {/* Investigation Timeline + History */}
            <TiltCard delay={0.9} className="timeline-widget">
              <div className="widget-header"><h2>INVESTIGATION TIMELINE</h2><div className="neon-line" /></div>
              <div className="timeline-container">
                <motion.div className="timeline-line pulse-line" initial={{ height: 0 }} animate={{ height: '100%' }} transition={{ duration: 2, delay: 1.2 }} />
                <AnimatePresence>
                  {timelineEvents.map((evt, idx) => (
                    <motion.div key={idx} className="timeline-event"
                      initial={{ opacity: 0, x: -25 }} animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 25 }}
                      transition={{ delay: idx < 3 ? 1.5 + idx * 0.5 : 0, duration: 0.5 }}>
                      <div className={`event-node ${evt.color} holographic-circle`} />
                      <div className="event-time">{evt.time}</div>
                      <div className="event-desc">{evt.desc}</div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* In-memory investigation history */}
              {invHistory.length > 0 && (
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ fontSize: '0.65rem', letterSpacing: '1px', color: 'var(--text-muted)', marginBottom: 6 }}>RECENT INVESTIGATIONS</div>
                  <div className="inv-history-list">
                    {invHistory.slice(0, 5).map((h, i) => (
                      <div key={h.id}
                        className={`inv-history-item ${selectedHistIdx === i ? 'active' : ''}`}
                        onClick={() => restoreHistory(h, i)}
                      >
                        <span className="inv-history-dot" style={{ background: h.sevColor, boxShadow: `0 0 6px ${h.sevColor}` }} />
                        <span className="inv-history-ts">{h.ts}</span>
                        <span className="inv-history-agent">{h.agent}</span>
                        <span className="inv-history-sev" style={{ color: h.sevColor }}>{h.severity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TiltCard>
          </section>

          {/* ═══ RIGHT COLUMN ═══ */}
          <aside className="col-right">
            <TiltCard delay={0.8} className="threat-meter-widget">
              <div className="widget-header"><h2>THREAT METER</h2><div className="neon-line" /></div>
              <div className="meter-container">
                <div className={`meter-ring ${threatLevel >= 70 ? 'glow-danger' : ''}`} style={{
                  borderColor: threatLevel >= 70 ? undefined : 'rgba(255,180,0,0.15)',
                  boxShadow: threatLevel >= 85
                    ? '0 0 50px rgba(255,42,42,0.5), inset 0 0 35px rgba(255,42,42,0.3)'
                    : threatLevel >= 65
                      ? '0 0 35px rgba(255,42,42,0.3), inset 0 0 25px rgba(255,42,42,0.2)'
                      : '0 0 30px rgba(255,180,0,0.2), inset 0 0 20px rgba(255,180,0,0.15)',
                }}>
                  <motion.div className="meter-needle"
                    animate={{ rotate: needleAngle }}
                    transition={{ type: 'spring', stiffness: 120, damping: 15 }}
                  />
                  <motion.div className={`meter-value ${threatLevel >= 70 ? 'danger' : 'warning'}`}
                    initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 1.5, type: 'spring', stiffness: 200 }}>
                    {Math.round(threatLevel)}
                  </motion.div>
                  <div className="meter-label">{threatLabel}</div>
                  <div className="holographic-ring-inner" />
                  <div className="holographic-ring-outer" />
                  <div className="meter-pulse-ring" />
                </div>
              </div>
            </TiltCard>

            {/* ─── LIVE THREAT FEED / PIPELINE SWAP ─── */}
            <TiltCard delay={1.0} style={{ flex: activeInv ? 2 : 1, transition: 'flex 0.5s ease' }}>
              <AnimatePresence mode="wait">
                {activeInv ? (
                  <motion.div
                    key="pipeline"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    style={{ height: '100%' }}
                  >
                    <PipelineWidget
                      attack={activeInv}
                      apiStatus={invApiStatus}
                      apiResponse={invApiResponse}
                      apiError={invApiError}
                      onComplete={handleInvComplete}
                      onCancel={cancelInvestigation}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="feed"
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 30 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="widget-header"><h2>LIVE THREAT FEED</h2><div className="neon-line" /></div>
                    <div className="feed-container">
                      <div className="feed-list">
                        <AnimatePresence mode="popLayout">
                          {feed.map((item) => (
                            <motion.div
                              key={item.id}
                              className={`feed-item ${item.danger ? 'danger-bg breathing' : ''} ${item.isNew ? 'new-glow' : ''} ${investigatingFeedId === item.id ? 'investigating' : ''}`}
                              initial={{ opacity: 0, y: 30, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -25, scale: 0.9 }}
                              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                              whileHover={{ scale: 1.04, x: -6, boxShadow: '0 0 15px rgba(0,210,255,0.3)' }}
                              layout
                              onClick={() => startInvestigation({ ...item.attackObj, id: item.id })}
                              title="Click to investigate"
                            >
                              <div className="feed-item-content">
                                <div className="feed-top-row">
                                  <span className="feed-time">{item.timestamp}</span>
                                  <span className="feed-severity" style={{ color: item.severityColor, textShadow: `0 0 8px ${item.severityColor}` }}>{item.severity}</span>
                                </div>
                                <span className="feed-type">{item.type}</span>
                                <span className="feed-route">{item.source} → {item.destination}</span>
                                {item.agentUsed && (
                                  <span style={{ fontSize: '0.6rem', color: 'var(--primary)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                                    via {item.agentUsed}
                                  </span>
                                )}
                              </div>
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </TiltCard>

            <TiltCard delay={1.2}>
              <div className="widget-header"><h2>THREAT INTELLIGENCE</h2><div className="neon-line" /></div>
              <div className="intel-content">
                <div className="radar-scan holographic-circle"><div className="radar-sweep" /><div className="radar-blip" /></div>
                <div className="intel-stats">
                  <div className="intel-row"><span>Signatures</span><span className="primary"><CountUp to="4200000" delay={1.5} /></span></div>
                  <div className="intel-row"><span>Zero-Days</span><span className="danger glow-text"><CountUp to="12" delay={1.8} /></span></div>
                  <div className="intel-row"><span>Confidence</span><span className="success">
                    {invApiResponse ? `${(invApiResponse.confidence * 100).toFixed(1)}%` : <><CountUp to="98" delay={2} />%</>}
                  </span></div>
                </div>
              </div>
            </TiltCard>
          </aside>
        </main>
      </div>
    </div>
  );
}
