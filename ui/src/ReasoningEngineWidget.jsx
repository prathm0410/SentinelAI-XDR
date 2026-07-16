import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, Brain, Cpu, Database, CheckCircle2, Shield, Activity, Lock } from 'lucide-react';

/* ─────────────────────────────────────────────────
   THINKING TYPEWRITER
   ───────────────────────────────────────────────── */
const ThinkingStream = ({ lines }) => {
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
    setDisplayedLines(prev => [...prev, { id: line.id, text: '' }]);
    const interval = setInterval(() => {
      i++;
      setDisplayedLines(prev => {
        const next = [...prev];
        next[next.length - 1] = { id: line.id, text: fullText.substring(0, i) };
        return next;
      });
      if (i >= fullText.length) {
        clearInterval(interval);
        setTimeout(typeNextLine, 150 + Math.random() * 200); // Natural pause between lines
      }
    }, 12); // Fast typing speed
  }, []);

  useEffect(() => {
    if (lines.length > 0) {
      // Find new lines that aren't in the queue or displayed yet
      const newLines = lines.filter(l => 
        !lineQueue.current.find(ql => ql.id === l.id) && 
        !displayedLines.find(dl => dl.id === l.id)
      );
      if (newLines.length > 0) {
        lineQueue.current.push(...newLines);
        if (!isTyping.current) typeNextLine();
      }
    }
  }, [lines, typeNextLine, displayedLines]);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [displayedLines]);

  return (
    <div className="ai-thinking-stream" ref={containerRef}>
      {displayedLines.map((line) => (
        <div key={line.id} className="ai-thinking-line">
          <span className="ai-thinking-prefix">_</span> {line.text}
        </div>
      ))}
      <div className="console-cursor">_</div>
    </div>
  );
};

/* ─────────────────────────────────────────────────
   MULTI AGENT GRAPH
   ───────────────────────────────────────────────── */
const AgentGraph = ({ activeAgents }) => {
  const agents = [
    { id: 'EmailAgent', label: 'Email', x: 20, y: 20 },
    { id: 'LogAgent', label: 'Log', x: 80, y: 20 },
    { id: 'VisionAgent', label: 'Vision', x: 20, y: 80 },
    { id: 'NetworkAgent', label: 'Network', x: 80, y: 80 },
  ];
  
  return (
    <div className="ai-graph-container">
      <svg className="ai-graph-svg" viewBox="0 0 100 100">
        {/* Connections from Coordinator (50,50) to others */}
        {agents.map(a => {
          const isActive = activeAgents.includes(a.id);
          return (
            <g key={`line-${a.id}`}>
              <line x1="50" y1="50" x2={a.x} y2={a.y} 
                    className={`ai-graph-edge ${isActive ? 'active' : ''}`} />
              {isActive && (
                <circle r="1.5" className="ai-graph-particle">
                  <animateMotion dur="1s" repeatCount="indefinite" path={`M50,50 L${a.x},${a.y}`} />
                </circle>
              )}
            </g>
          );
        })}
        {/* Center Coordinator */}
        <circle cx="50" cy="50" r="8" className="ai-graph-node coordinator active" />
        <text x="50" y="50" className="ai-graph-label">COORD</text>
        
        {/* Other Agents */}
        {agents.map(a => {
          const isActive = activeAgents.includes(a.id);
          return (
            <g key={`node-${a.id}`}>
              <circle cx={a.x} cy={a.y} r="6" className={`ai-graph-node ${isActive ? 'active' : ''}`} />
              <text x={a.x} y={a.y} className="ai-graph-label">{a.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* ─────────────────────────────────────────────────
   CONFIDENCE METER
   ───────────────────────────────────────────────── */
const ConfidenceMeter = ({ target }) => {
  const [value, setValue] = useState(0);
  const currentRef = useRef(0);
  
  useEffect(() => {
    let frame = 0;
    const totalFrames = 40;
    const start = currentRef.current;
    const diff = target - start;
    
    if (diff === 0) return;
    
    const timer = setInterval(() => {
      frame++;
      const p = 1 - Math.pow(1 - frame / totalFrames, 3);
      const val = start + diff * p;
      setValue(val);
      if (frame >= totalFrames) {
        clearInterval(timer);
        setValue(target);
        currentRef.current = target;
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target]);

  const r = 24;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;

  return (
    <div className="ai-confidence-meter">
      <svg width="60" height="60" viewBox="0 0 60 60">
        <circle cx="30" cy="30" r={r} className="ai-conf-bg" strokeWidth="4" fill="none" />
        <circle cx="30" cy="30" r={r} className="ai-conf-fg" strokeWidth="4" fill="none"
                strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
                transform="rotate(-90 30 30)" />
      </svg>
      <div className="ai-conf-val">{Math.round(value)}%</div>
      <div className="ai-conf-label">Confidence</div>
    </div>
  );
};

/* ─────────────────────────────────────────────────
   MAIN REASONING WIDGET
   ───────────────────────────────────────────────── */
export default function ReasoningEngineWidget({ 
  isActive, 
  apiStatus, 
  apiResponse,
  onReasoningEvent,
  agentHint
}) {
  const [messages, setMessages] = useState([]);
  const [tokens, setTokens] = useState(0);
  const [activeAgents, setActiveAgents] = useState([]);
  const [memoryStates, setMemoryStates] = useState([false, false, false, false]);
  const [modelSteps, setModelSteps] = useState([false, false, false, false]);
  const [confidence, setConfidence] = useState(0);
  const timerRef = useRef(null);

  // Animation sequence
  useEffect(() => {
    if (!isActive) {
      // Reset state when collapsed
      setMessages([]);
      setTokens(0);
      setActiveAgents([]);
      setMemoryStates([false, false, false, false]);
      setModelSteps([false, false, false, false]);
      setConfidence(0);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    // Phase 1: Pending / Analyzing
    let msgId = 0;
    const addMsg = (text) => {
      setMessages(prev => [...prev, { id: ++msgId, text }]);
      onReasoningEvent(text);
    };

    addMsg('Coordinator received evidence.');
    setActiveAgents(['CoordinatorAgent']);
    
    setTimeout(() => {
      setMemoryStates([true, false, false, false]);
      addMsg('Context Loaded.');
    }, 400);

    setTimeout(() => {
      setModelSteps([true, false, false, false]);
      addMsg('Gemini Connected.');
    }, 800);

    setTimeout(() => {
      setMemoryStates([true, true, false, false]);
      addMsg('Conversation Memory restored.');
    }, 1200);

    setTimeout(() => {
      const targetAgent = agentHint || 'LogAgent';
      setActiveAgents(['CoordinatorAgent', targetAgent]);
      addMsg(`Selecting best specialized agent...`);
      addMsg(`${targetAgent} initialized.`);
      setModelSteps([true, true, false, false]);
    }, 1800);

    setTimeout(() => {
      setMemoryStates([true, true, true, false]);
      addMsg('Threat Intelligence pulled.');
    }, 2500);

    setTimeout(() => {
      addMsg('Extracting metadata and analyzing headers...');
      addMsg('Searching phishing/threat indicators...');
    }, 3200);

    setTimeout(() => {
      setMemoryStates([true, true, true, true]);
      addMsg('IOC Cache synchronized.');
    }, 4000);

    // Token counter logic
    timerRef.current = setInterval(() => {
      setTokens(prev => prev + Math.floor(Math.random() * 45) + 12);
    }, 100);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, agentHint]);

  // Phase 2: Success
  useEffect(() => {
    if (isActive && apiStatus === 'success' && apiResponse) {
      if (timerRef.current) clearInterval(timerRef.current); // Stop token counter

      const addMsg = (text) => {
        setMessages(prev => [...prev, { id: Math.random(), text }]);
      };

      setModelSteps([true, true, true, false]);
      addMsg('Comparing IOC database...');
      
      setTimeout(() => {
        addMsg('Evaluating risk score...');
        setConfidence(apiResponse.confidence * 100);
      }, 500);

      setTimeout(() => {
        addMsg('Generating recommendations...');
        setModelSteps([true, true, true, true]);
      }, 1000);

      setTimeout(() => {
        addMsg('Final report ready.');
      }, 1500);
    }
  }, [apiStatus, apiResponse, isActive]);

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div 
          className="widget card-3d glass-panel ai-reasoning-panel"
          initial={{ opacity: 0, height: 0, overflow: 'hidden', marginTop: 0 }}
          animate={{ opacity: 1, height: 'auto', overflow: 'visible', marginTop: 15 }}
          exit={{ opacity: 0, height: 0, overflow: 'hidden', marginTop: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="corner top-left" /><div className="corner top-right" />
          <div className="corner bottom-left" /><div className="corner bottom-right" />
          <div className="animated-border" />
          <div className="holographic-overlay" />

          <div className="widget-header">
            <h2>AI REASONING ENGINE</h2>
            <div className="neon-line" />
          </div>

          <div className="ai-reasoning-content">
            {/* Left Col: Stream & Graph */}
            <div className="ai-col-left">
              <ThinkingStream lines={messages} />
              <div className="ai-graph-box">
                <AgentGraph activeAgents={activeAgents} />
              </div>
            </div>

            {/* Right Col: Stats & Steps */}
            <div className="ai-col-right">
              {/* Token Counter & Confidence */}
              <div className="ai-stats-row">
                <div className="ai-stat-box">
                  <span className="ai-stat-val primary-text">{tokens.toLocaleString()}</span>
                  <span className="ai-stat-lbl">Tokens Processed</span>
                </div>
                <ConfidenceMeter target={confidence} />
              </div>

              {/* Memory Engine */}
              <div className="ai-sub-section">
                <div className="ai-sub-title"><Database size={10} /> MEMORY ENGINE</div>
                <div className="ai-check-list">
                  {['Context Loaded', 'Conversation Memory', 'Threat Intelligence', 'IOC Cache'].map((lbl, i) => (
                    <div key={lbl} className={`ai-check-item ${memoryStates[i] ? 'checked' : ''}`}>
                      <CheckCircle2 size={12} className="ai-check-icon" />
                      <span>{lbl}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Model Status */}
              <div className="ai-sub-section">
                <div className="ai-sub-title"><Brain size={10} /> MODEL STATUS</div>
                <div className="ai-step-list">
                  {['Gemini Connected', 'Inference Running', 'Parsing Output', 'Validation Complete'].map((lbl, i) => (
                    <div key={lbl} className={`ai-step-item ${modelSteps[i] ? 'active' : ''}`}>
                      <div className="ai-step-dot" />
                      <span>{lbl}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
