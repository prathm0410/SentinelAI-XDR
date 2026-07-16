import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Network, Cpu, Brain, Target, AlertTriangle,
  CheckSquare, FileOutput, Zap, AlertCircle
} from 'lucide-react';

/* ─────────────────────────────────────────────────
   PIPELINE STAGE DEFINITIONS
   ───────────────────────────────────────────────── */
const STAGES = [
  { id: 'evidence',     label: 'Evidence',      shortMsg: 'Receiving evidence...',          Icon: FileText      },
  { id: 'coordinator',  label: 'Coordinator',   shortMsg: 'Coordinator routing...',         Icon: Network       },
  { id: 'agent',        label: 'AI Agent',      shortMsg: 'Agent deployed...',              Icon: Cpu           },
  { id: 'analysis',     label: 'AI Analysis',   shortMsg: 'Analyzing threat pattern...',    Icon: Brain         },
  { id: 'ioc',          label: 'IOC Extract',   shortMsg: 'Extracting indicators...',       Icon: Target        },
  { id: 'risk',         label: 'Risk Score',    shortMsg: 'Calculating risk score...',      Icon: AlertTriangle },
  { id: 'recommend',    label: 'Recommend',     shortMsg: 'Generating recommendations...', Icon: CheckSquare   },
  { id: 'report',       label: 'Final Report',  shortMsg: 'Compiling report...',            Icon: FileOutput    },
];

// Stage durations for the "pending" (waiting for API) animation.
// These are intentionally variable so it looks like real async work.
const PENDING_DURATIONS = [500, 700, 0, 0, 0, 0, 0, 0]; // stages 0-1 animate, rest pause waiting

/* ─────────────────────────────────────────────────
   NODE TOOLTIP  (tiny anchored tooltip)
   ───────────────────────────────────────────────── */
function NodeTooltip({ label, status, execTime, agentName }) {
  return (
    <div className="pip-tooltip">
      <span className="pip-tt-status" data-status={status}>{status}</span>
      {execTime != null && <span className="pip-tt-time">{execTime.toFixed(2)}s</span>}
      <span className="pip-tt-label">{agentName ?? label}</span>
    </div>
  );
}

/* ─────────────────────────────────────────────────
   ANIMATED ENERGY LINE
   ───────────────────────────────────────────────── */
function EnergyLine({ done, active }) {
  return (
    <div className={`pip-line ${done ? 'pip-line--done' : ''} ${active ? 'pip-line--active' : ''}`}>
      <div className="pip-line-fill" />
      {active && <div className="pip-line-spark" />}
    </div>
  );
}

/* ─────────────────────────────────────────────────
   SINGLE PIPELINE NODE
   ───────────────────────────────────────────────── */
function PipelineNode({ stage, status, execTime, agentName }) {
  const [hovered, setHovered] = useState(false);
  const { Icon } = stage;

  return (
    <div
      className={`pip-node pip-node--${status}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {hovered && (
        <NodeTooltip
          label={stage.label}
          status={status}
          execTime={execTime}
          agentName={stage.id === 'agent' ? agentName : null}
        />
      )}
      <div className="pip-node-ring">
        <div className="pip-node-icon"><Icon size={14} /></div>
      </div>
      <span className="pip-node-label">
        {stage.id === 'agent' && agentName ? agentName : stage.label}
      </span>
    </div>
  );
}

/* ─────────────────────────────────────────────────
   PROGRESS RING
   ───────────────────────────────────────────────── */
function ProgressRing({ pct, isPending }) {
  const r = 28;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="pip-progress-ring">
      <svg width="72" height="72" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={r} className="pip-ring-bg" strokeWidth="4" fill="none" />
        <circle
          cx="36" cy="36" r={r}
          className={`pip-ring-fg ${isPending ? 'pip-ring-pending' : ''}`}
          strokeWidth="4" fill="none"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 36 36)"
          style={{ transition: 'stroke-dashoffset 0.4s ease' }}
        />
      </svg>
      <span className="pip-pct">{pct}%</span>
    </div>
  );
}

/* ─────────────────────────────────────────────────
   ERROR CARD  (shown when backend returns error)
   ───────────────────────────────────────────────── */
function ErrorCard({ message, onDismiss }) {
  return (
    <motion.div
      className="pip-error-card"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >
      <AlertCircle size={16} className="pip-error-icon" />
      <div className="pip-error-body">
        <span className="pip-error-title">BACKEND ERROR</span>
        <span className="pip-error-msg">{message}</span>
      </div>
      <button className="pip-cancel" onClick={onDismiss} title="Dismiss">✕</button>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────
   MAIN PIPELINE WIDGET
   Props:
     attack         – frontend attack object (always present when visible)
     apiStatus      – 'pending' | 'success' | 'error'
     apiResponse    – InvestigationResponse | null
     apiError       – string | null
     onCancel       – () => void
     onComplete     – () => void  (called when all stages finish)
   ───────────────────────────────────────────────── */
export default function PipelineWidget({ attack, apiStatus, apiResponse, apiError, onComplete, onCancel }) {
  const [activeIdx, setActiveIdx]   = useState(-1);
  const [execTimes, setExecTimes]   = useState({});
  const [tlEvents, setTlEvents]     = useState([]);
  const stageTimers = useRef([]);
  const startedRef  = useRef(false);
  const doneRef     = useRef(false);

  // The agent name to display: prefer backend response, fall back to attack hint
  const agentName = apiResponse?.agent ?? attack?.agent ?? 'AI Agent';

  // Progress percentage
  const pct = doneRef.current
    ? 100
    : activeIdx < 0 ? 0
    : Math.round(((activeIdx + 1) / STAGES.length) * 100);

  // ── Stage sequencer ──────────────────────────────────────
  const clearTimers = () => {
    stageTimers.current.forEach(clearTimeout);
    stageTimers.current = [];
  };

  // PHASE 1: animate first two stages while API is pending
  const runPendingPhase = () => {
    clearTimers();
    startedRef.current = true;

    let elapsed = 0;
    // Only animate evidence + coordinator during pending
    [0, 1].forEach((idx) => {
      const t1 = setTimeout(() => {
        setActiveIdx(idx);
        addTlEvent(STAGES[idx].label + ' started');
      }, elapsed);
      stageTimers.current.push(t1);
      elapsed += PENDING_DURATIONS[idx] || 600;
    });

    // Pause at stage 1 (Coordinator) — spinning — until API responds
    const t2 = setTimeout(() => {
      // Stop at coordinator, keep it pulsing; waiting for API
      setActiveIdx(1); // stay at coordinator
    }, elapsed);
    stageTimers.current.push(t2);
  };

  // PHASE 2: run remaining stages using backend data (stages 2–7)
  const runSuccessPhase = (response) => {
    clearTimers();
    const startStage = 2; // agent onward
    let elapsed = 100;
    const stageDurations = [900, 1100, 950, 800, 900, 700];

    STAGES.slice(startStage).forEach((stage, i) => {
      const idx = startStage + i;
      const dur = stageDurations[i];

      const t1 = setTimeout(() => {
        setActiveIdx(idx);
        addTlEvent(
          idx === 2
            ? `Coordinator selected ${response.agent}`
            : stage.label + ' complete'
        );
      }, elapsed);
      stageTimers.current.push(t1);

      // Record exec time
      const tExec = setTimeout(() => {
        const took = (dur / 1000) * (0.7 + Math.random() * 0.5);
        setExecTimes(prev => ({ ...prev, [stage.id]: took }));
      }, elapsed + dur);
      stageTimers.current.push(tExec);

      elapsed += dur + 60;
    });

    // All done
    const tDone = setTimeout(() => {
      doneRef.current = true;
      setActiveIdx(STAGES.length);
      addTlEvent('Investigation complete');
      if (onComplete) onComplete();
    }, elapsed);
    stageTimers.current.push(tDone);
  };

  // ── Timeline helper ──────────────────────────────────────
  const addTlEvent = (desc) => {
    const ts = new Date().toLocaleTimeString('en-US', {
      hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    setTlEvents(prev => [...prev, { ts, desc }].slice(-12));
  };

  // ── Effects ──────────────────────────────────────────────

  // Start pending animation when attack arrives
  useEffect(() => {
    if (!attack) return;
    doneRef.current = false;
    startedRef.current = false;
    setActiveIdx(-1);
    setExecTimes({});
    setTlEvents([]);
    runPendingPhase();
    return clearTimers;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attack?.id ?? attack?.attackType]);

  // When API responds successfully, run remaining stages
  useEffect(() => {
    if (apiStatus === 'success' && apiResponse && startedRef.current) {
      runSuccessPhase(apiResponse);
    }
    // On error: stay at coordinator (still shows as pending)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiStatus, apiResponse]);

  // ── Derived display ──────────────────────────────────────
  const getStatus = (idx) => {
    if (doneRef.current || activeIdx === STAGES.length) return 'done';
    if (idx < activeIdx) return 'done';
    if (idx === activeIdx) return apiStatus === 'error' && idx === 1 ? 'error' : 'active';
    return 'pending';
  };

  const currentMsg = (() => {
    if (apiStatus === 'error') return `Error: ${apiError}`;
    if (doneRef.current || activeIdx === STAGES.length) return 'Investigation Complete.';
    if (activeIdx < 0)  return 'Initializing...';
    if (apiStatus === 'pending' && activeIdx === 1) return 'Awaiting AI response...';
    return STAGES[activeIdx]?.shortMsg ?? '...';
  })();

  return (
    <div className="pip-widget">

      {/* Header */}
      <div className="pip-header">
        <div className="pip-header-left">
          <Zap size={13} className="pip-zap" />
          <span className="pip-title">AI INVESTIGATION</span>
          <span className={`pip-badge ${apiStatus === 'pending' ? 'blink' : ''}`}>
            {apiStatus === 'error' ? 'ERROR' : doneRef.current ? 'DONE' : 'ACTIVE'}
          </span>
        </div>
        <button className="pip-cancel" onClick={onCancel} title="Dismiss">✕</button>
      </div>

      {/* Error card */}
      <AnimatePresence>
        {apiStatus === 'error' && apiError && (
          <ErrorCard message={apiError} onDismiss={onCancel} />
        )}
      </AnimatePresence>

      {/* Attack strip */}
      {attack && (
        <div className="pip-attack-strip">
          <span className="pip-sev" style={{ color: attack.severityColor }}>
            {apiResponse ? apiResponse.severity : attack.severity}
          </span>
          <span className="pip-atk-type">{attack.attackType}</span>
          <span className="pip-route">{attack.source?.name} → {attack.destination?.name}</span>
        </div>
      )}

      {/* Progress row */}
      <div className="pip-progress-row">
        <ProgressRing pct={pct} isPending={apiStatus === 'pending'} />
        <div className="pip-msg-col">
          <span className="pip-current-msg">{currentMsg}</span>
          <span className="pip-agent-label">
            {apiResponse
              ? `Agent: ${apiResponse.agent}  ·  Confidence: ${(apiResponse.confidence * 100).toFixed(1)}%`
              : attack ? `Agent: ${attack.agent}` : ''}
          </span>
        </div>
      </div>

      {/* Pipeline nodes */}
      <div className="pip-nodes-scroll">
        <div className="pip-nodes-row">
          {STAGES.map((stage, idx) => {
            const status = getStatus(idx);
            return (
              <React.Fragment key={stage.id}>
                <PipelineNode
                  stage={stage}
                  status={status}
                  execTime={execTimes[stage.id] ?? null}
                  agentName={agentName}
                />
                {idx < STAGES.length - 1 && (
                  <EnergyLine
                    done={status === 'done'}
                    active={getStatus(idx + 1) === 'active'}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Timeline */}
      <div className="pip-timeline">
        <AnimatePresence>
          {tlEvents.map((ev, i) => (
            <motion.div
              key={i}
              className="pip-tl-row"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
            >
              <span className="pip-tl-dot" />
              <span className="pip-tl-time">{ev.ts}</span>
              <span className="pip-tl-desc">{ev.desc}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
