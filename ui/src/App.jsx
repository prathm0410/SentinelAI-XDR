import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import Background3D from './Background3D';
import Globe from './Globe';
import { Mail, FileText, ScanEye, FileOutput, ShieldAlert } from 'lucide-react';

/* ═══════════════════════════════════
   TILT CARD — Independent 3D hover
   ═══════════════════════════════════ */
function TiltCard({ children, className, style, delay = 0 }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const mouseXSpring = useSpring(x, { stiffness: 300, damping: 20 });
  const mouseYSpring = useSpring(y, { stiffness: 300, damping: 20 });
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["8deg", "-8deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-8deg", "8deg"]);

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
        boxShadow: "0 35px 70px rgba(0,0,0,0.8), 0 0 25px rgba(0,210,255,0.3), inset 0 0 50px rgba(0,210,255,0.15)",
        borderColor: "rgba(0,210,255,0.7)"
      }}
    >
      <div className="corner top-left"></div><div className="corner top-right"></div>
      <div className="corner bottom-left"></div><div className="corner bottom-right"></div>
      {children}
      <div className="animated-border"></div>
      <div className="holographic-overlay"></div>
    </motion.div>
  );
}

/* ═══════════════════════════════════
   TYPEWRITER — Console typing effect
   ═══════════════════════════════════ */
const TypewriterText = ({ text, delayMs = 0 }) => {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    let i = 0;
    const timeout = setTimeout(() => {
      const interval = setInterval(() => {
        setDisplayed(text.substring(0, i));
        i++;
        if (i > text.length) clearInterval(interval);
      }, 25);
      return () => clearInterval(interval);
    }, delayMs);
    return () => clearTimeout(timeout);
  }, [text, delayMs]);
  return <span>{displayed}</span>;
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
   APP — Main Dashboard
   ═══════════════════════════════════ */
export default function App() {
  const [time, setTime] = useState(new Date());
  const [alerts, setAlerts] = useState(14);
  const dashRef = useRef(null);

  // Threat types for variety
  const threatTypes = [
    { type: "SSH Brute Force", ip: "192.168.x.x", danger: true },
    { type: "Malware Payload", ip: "Quarantined", danger: true },
    { type: "Port Scan", ip: "10.0.x.x", danger: true },
    { type: "Privilege Escalation", ip: "Root", danger: true },
    { type: "Phishing Email", ip: "Blocked", danger: false },
    { type: "Unauth Access", ip: "Denied", danger: false },
    { type: "C2 Beacon", ip: "Isolated", danger: true },
    { type: "Data Exfil Attempt", ip: "172.16.x.x", danger: true },
  ];

  const [feed, setFeed] = useState([
    { id: 1, ...threatTypes[0], isNew: false },
    { id: 2, ...threatTypes[4], isNew: false },
    { id: 3, ...threatTypes[2], isNew: false },
  ]);

  useEffect(() => {
    // Clock
    const clockTimer = setInterval(() => setTime(new Date()), 1000);

    // GSAP global parallax on mouse
    const dashboard = dashRef.current;
    const handleMouse = (e) => {
      if (!dashboard) return;
      const xAxis = (window.innerWidth / 2 - e.clientX) / 120;
      const yAxis = (window.innerHeight / 2 - e.clientY) / 120;
      gsap.to(dashboard, { rotateY: xAxis, rotateX: -yAxis, duration: 0.6, ease: "power2.out" });
    };
    window.addEventListener('mousemove', handleMouse);

    // Simulated incoming threats
    let idCounter = 4;
    const feedTimer = setInterval(() => {
      const threat = threatTypes[Math.floor(Math.random() * threatTypes.length)];
      const newEvent = { id: idCounter++, ...threat, isNew: true };
      setFeed(prev => [newEvent, ...prev].slice(0, 5));
      if (threat.danger) setAlerts(a => a + 1);
    }, 5000);

    return () => {
      clearInterval(clockTimer);
      clearInterval(feedTimer);
      window.removeEventListener('mousemove', handleMouse);
    };
  }, []);

  const timeStr = time.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const consoleLines = [
    { text: "> Initializing SentinelAI Kernel... OK", color: null, delay: 500 },
    { text: "> Loading neural threat models... DONE", color: null, delay: 1500 },
    { text: "> Establishing neural uplink... SUCCESS", color: 'var(--success)', delay: 2500 },
    { text: "> Scanning perimeter nodes... 3,492 online", color: null, delay: 3500 },
    { text: "> [WARNING] Anomalous traffic detected in sector 7G", color: 'var(--warning)', delay: 4500 },
    { text: "> Deploying AI agents for investigation...", color: null, delay: 5500 },
    { text: "> Threat level elevated to CRITICAL", color: 'var(--danger)', delay: 6500 },
  ];

  return (
    <>
      <Background3D />
      <div className="ambient-background"></div>
      <div className="cyber-grid"></div>
      <div className="fog-layer"></div>
      <div className="scan-lines"></div>
      <div className="global-scan-wave"></div>
      <div className="volumetric-lighting"></div>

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
          </div>
        </motion.header>

        <main className="grid-layout">

          {/* ═══ LEFT COLUMN ═══ */}
          <aside className="col-left">
            <TiltCard delay={0.2}>
              <div className="widget-header"><h2>SOC METRICS</h2><div className="neon-line"></div></div>
              <div className="widget-content">
                <div className="data-row"><span className="label">Network Integrity</span><span className="value success"><CountUp to="99.9%" delay={0.8} /></span></div>
                <div className="data-row"><span className="label">Packets / Sec</span><span className="value primary glow-text"><CountUp to="12400" delay={1} /></span></div>
                <div className="data-row"><span className="label">Encrypted Traffic</span><span className="value"><CountUp to="88.2%" delay={1.2} /></span></div>
              </div>
            </TiltCard>

            <TiltCard delay={0.4}>
              <div className="widget-header"><h2>AGENT ORCHESTRATION</h2><div className="neon-line"></div></div>
              <div className="widget-content agent-list">
                {[
                  { icon: Mail, name: "EmailAgent", state: "COMPLETED", color: "success", progress: 100 },
                  { icon: FileText, name: "LogAgent", state: "ANALYZING", color: "primary", progress: 65, scanning: true },
                  { icon: ScanEye, name: "VisionAgent", state: "SCANNING", color: "warning", progress: 80, scanning: true },
                ].map((agent, idx) => (
                  <motion.div
                    key={idx}
                    className={`agent-item ${agent.progress === 100 ? 'completed' : ''}`}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 + idx * 0.2, duration: 0.6 }}
                    whileHover={{ scale: 1.05, x: 8 }}
                  >
                    {agent.scanning && <div className="agent-scan-overlay"></div>}
                    <agent.icon size={18} className={`${agent.color}`} style={{ filter: 'drop-shadow(0 0 5px currentColor)' }} />
                    <div className="agent-info" style={{ flex: 1, marginLeft: 10 }}>
                      <span className="agent-name">{agent.name}</span>
                      <span className={`agent-state ${agent.color}`} style={{ animation: agent.scanning ? 'pulse-anim 1.5s ease-in-out infinite' : 'none' }}>{agent.state}</span>
                    </div>
                    <div style={{ width: 40, height: 40, position: 'relative' }}>
                      <svg width="40" height="40" viewBox="0 0 40 40">
                        <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
                        <motion.circle cx="20" cy="20" r="16" fill="none" stroke={`var(--${agent.color})`} strokeWidth="3"
                          strokeDasharray="100" initial={{ strokeDashoffset: 100 }} animate={{ strokeDashoffset: 100 - agent.progress }}
                          transition={{ duration: 2, delay: 1 + idx * 0.3 }}
                          style={{ filter: `drop-shadow(0 0 6px var(--${agent.color}))`, transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }} />
                      </svg>
                      <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '0.6rem', fontFamily: 'var(--font-mono)' }}>
                        <CountUp to={`${agent.progress}`} delay={1 + idx * 0.3} />%
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </TiltCard>

            <TiltCard delay={0.6}>
              <div className="widget-header"><h2>SYSTEM HEALTH</h2><div className="neon-line"></div></div>
              <div className="widget-content">
                {[
                  { label: "Memory Allocation", pct: "85%", cls: "" },
                  { label: "CPU Usage", pct: "42%", cls: "warning" },
                  { label: "Neural Core", pct: "97%", cls: "danger" },
                ].map((bar, i) => (
                  <div className="health-bar-container" key={i}>
                    <div className="health-label">{bar.label} <span className="percent">{bar.pct}</span></div>
                    <div className="health-track">
                      <motion.div
                        className={`health-fill ${bar.cls}`}
                        initial={{ width: 0 }}
                        animate={{ width: bar.pct }}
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
            <TiltCard delay={0.5} className="globe-widget highlight-panel">
              <div className="widget-header"><h2>GLOBAL THREAT MAP <span className="live-badge blink">LIVE</span></h2><div className="neon-line"></div></div>
              <Globe />
              <div className="globe-overlay-stats layer-3d">
                <motion.div className="stat-box glass-panel floating-ui" whileHover={{ scale: 1.1 }}>
                  <span className="stat-value"><CountUp to="3492" delay={1.5} /></span>
                  <span className="stat-label">Active Nodes</span>
                </motion.div>
                <motion.div
                  key={alerts}
                  className="stat-box glass-panel floating-ui float-delay"
                  whileHover={{ scale: 1.1 }}
                  animate={{ x: [0, -4, 4, -4, 4, 0] }}
                  transition={{ duration: 0.3 }}
                >
                  <span className="stat-value danger glow-text">{alerts}</span>
                  <span className="stat-label">Critical Alerts</span>
                </motion.div>
              </div>
            </TiltCard>

            <TiltCard delay={0.7} className="console-widget">
              <div className="widget-header"><h2>LIVE CONSOLE STREAM</h2><div className="neon-line"></div></div>
              <div className="console-box scan-effect">
                {consoleLines.map((line, i) => (
                  <div className={`console-line ${line.color === 'var(--warning)' ? 'warning' : ''}`} key={i} style={line.color ? { color: line.color } : {}}>
                    <TypewriterText text={line.text} delayMs={line.delay} />
                  </div>
                ))}
                <div className="console-cursor">_</div>
              </div>
            </TiltCard>

            <TiltCard delay={0.9} className="timeline-widget">
              <div className="widget-header"><h2>INVESTIGATION TIMELINE</h2><div className="neon-line"></div></div>
              <div className="timeline-container">
                <motion.div className="timeline-line pulse-line" initial={{ height: 0 }} animate={{ height: '100%' }} transition={{ duration: 2, delay: 1.2 }}></motion.div>
                {[
                  { time: "08:14:02", desc: "Initial breach detected", color: "success" },
                  { time: "08:15:45", desc: "Agent isolated payload", color: "warning" },
                  { time: "08:17:30", desc: "Lateral movement blocked", color: "danger" }
                ].map((evt, idx) => (
                  <motion.div key={idx} className="timeline-event"
                    initial={{ opacity: 0, x: -25 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 1.5 + idx * 0.5, duration: 0.6 }}
                  >
                    <div className={`event-node ${evt.color} holographic-circle`}></div>
                    <div className="event-time">{evt.time}</div>
                    <div className="event-desc">{evt.desc}</div>
                  </motion.div>
                ))}
              </div>
            </TiltCard>
          </section>

          {/* ═══ RIGHT COLUMN ═══ */}
          <aside className="col-right">
            <TiltCard delay={0.8} className="threat-meter-widget">
              <div className="widget-header"><h2>THREAT METER</h2><div className="neon-line"></div></div>
              <div className="meter-container">
                <div className="meter-ring glow-danger">
                  <motion.div className="meter-needle"
                    animate={{ rotate: [0, 50, 35, 45, 38, 42] }}
                    transition={{ duration: 4, ease: "easeInOut", repeat: Infinity, repeatType: 'mirror' }}
                  />
                  <motion.div className="meter-value danger"
                    initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 1.5, type: 'spring', stiffness: 200 }}
                  >
                    <CountUp to="94" delay={1.5} />
                  </motion.div>
                  <div className="meter-label">CRITICAL RISK</div>
                  <div className="holographic-ring-inner"></div>
                  <div className="holographic-ring-outer"></div>
                  <div className="meter-pulse-ring"></div>
                </div>
              </div>
            </TiltCard>

            <TiltCard delay={1.0}>
              <div className="widget-header"><h2>LIVE THREAT FEED</h2><div className="neon-line"></div></div>
              <div className="feed-container">
                <div className="feed-list">
                  <AnimatePresence mode="popLayout">
                    {feed.map((item) => (
                      <motion.div
                        key={item.id}
                        className={`feed-item ${item.danger ? 'danger-bg breathing' : ''} ${item.isNew ? 'new-glow' : ''}`}
                        initial={{ opacity: 0, y: 30, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -25, scale: 0.9 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                        whileHover={{ scale: 1.05, x: -8, boxShadow: "0 0 15px rgba(0,210,255,0.3)" }}
                        layout
                      >
                        <span className="feed-type">{item.type}</span>
                        <span className={`feed-ip ${!item.danger ? 'success' : 'danger'}`}>{item.ip}</span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </TiltCard>

            <TiltCard delay={1.2}>
              <div className="widget-header"><h2>THREAT INTELLIGENCE</h2><div className="neon-line"></div></div>
              <div className="intel-content">
                <div className="radar-scan holographic-circle"><div className="radar-sweep"></div><div className="radar-blip"></div></div>
                <div className="intel-stats">
                  <div className="intel-row"><span>Signatures</span><span className="primary"><CountUp to="4200000" delay={1.5} /></span></div>
                  <div className="intel-row"><span>Zero-Days</span><span className="danger glow-text"><CountUp to="12" delay={1.8} /></span></div>
                  <div className="intel-row"><span>Confidence</span><span className="success"><CountUp to="98" delay={2} />%</span></div>
                </div>
              </div>
            </TiltCard>
          </aside>
        </main>
      </div>
    </>
  );
}
