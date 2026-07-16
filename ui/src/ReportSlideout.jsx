import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileOutput, X, Clock, Shield, Brain, Zap } from 'lucide-react';
import { normalizeSeverity, severityToColor } from './sentinelApi';

/* ─────────────────────────────────────────────────
   REPORT SLIDE-OUT
   Accepts either:
     • report.backendData  — real InvestigationResponse from the API
     • report.attack       — frontend attack object (fallback / enrichment)

   Auto-dismisses after 10 seconds.
   Slides in from right edge as a fixed panel (~30% width).
   No modal, no overlay dim.
   ───────────────────────────────────────────────── */
export default function ReportSlideout({ report, onDismiss }) {
  useEffect(() => {
    if (!report) return;
    const t = setTimeout(onDismiss, 10000);
    return () => clearTimeout(t);
  }, [report, onDismiss]);

  if (!report) return null;

  const { attack, backendData, execTimeMs } = report;

  // ── Resolve fields from backend first, fall back to local data ──
  const agent      = backendData?.agent      ?? attack?.agent     ?? 'Unknown';
  const severity   = normalizeSeverity(backendData?.severity ?? attack?.severity ?? '');
  const sevColor   = severityToColor(severity);
  const confidence = backendData?.confidence != null
    ? (backendData.confidence * 100).toFixed(1)
    : null;
  const summary    = backendData?.summary ?? `${attack?.attackType} attack detected.`;
  const findings   = backendData?.findings ?? [];
  // Derive recommendations from findings if backend doesn't separate them
  const recs = backendData?.recommendations ?? [
    'Block source IP at edge firewall',
    'Isolate affected endpoint from network',
    'Run memory forensics on impacted host',
  ];
  const execSecs = execTimeMs ? (execTimeMs / 1000).toFixed(2) : null;

  // Risk score: derive from confidence + severity
  const riskScore = backendData
    ? Math.round(
        (backendData.confidence * 100) * (severity === 'CRITICAL' ? 1 : severity === 'HIGH' ? 0.85 : severity === 'MEDIUM' ? 0.65 : 0.4)
      )
    : 0;

  return (
    <motion.div
      className="report-slideout"
      initial={{ x: '105%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '105%', opacity: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 30 }}
    >
      <div className="report-edge-glow" />

      {/* Header */}
      <div className="report-sl-header">
        <div className="report-sl-title">
          <FileOutput size={16} />
          <span>INVESTIGATION REPORT</span>
        </div>
        <button className="report-sl-close" onClick={onDismiss}><X size={16} /></button>
      </div>

      {/* Auto-dismiss countdown bar */}
      <div className="report-autodismiss">
        <motion.div
          className="report-autodismiss-fill"
          initial={{ width: '100%' }}
          animate={{ width: '0%' }}
          transition={{ duration: 10, ease: 'linear' }}
        />
      </div>

      <div className="report-sl-body">

        {/* Summary */}
        <motion.div className="report-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="report-section-label">THREAT SUMMARY</div>
          <div className="report-summary-text">{summary}</div>
          <div className="report-badges">
            <span className="report-badge" style={{ color: sevColor, borderColor: sevColor }}>
              {severity}
            </span>
            <span className="report-badge-plain">{attack?.attackType ?? 'Unknown Type'}</span>
          </div>
          {attack && (
            <div className="report-route">
              {attack.source?.name ?? '?'} → {attack.destination?.name ?? '?'}
            </div>
          )}
        </motion.div>

        {/* Scores */}
        <motion.div className="report-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="report-section-label">SCORING</div>
          <div className="report-scores">
            <div className="report-score-item">
              <span className="report-score-val danger-text">{riskScore}</span>
              <span className="report-score-lbl">Risk Score</span>
            </div>
            {confidence && (
              <div className="report-score-item">
                <span className="report-score-val success-text">{confidence}%</span>
                <span className="report-score-lbl">Confidence</span>
              </div>
            )}
          </div>
        </motion.div>

        {/* Meta: agent + timing */}
        <motion.div className="report-section" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="report-section-label">EXECUTION DETAILS</div>
          <div className="report-meta-row">
            <Brain size={12} />
            <span className="report-meta-key">Agent</span>
            <span className="report-meta-val">{agent}</span>
          </div>
          {execSecs && (
            <div className="report-meta-row">
              <Clock size={12} />
              <span className="report-meta-key">Exec Time</span>
              <span className="report-meta-val">{execSecs}s</span>
            </div>
          )}
        </motion.div>

        {/* Findings / IOCs from backend */}
        {findings.length > 0 && (
          <div className="report-section">
            <div className="report-section-label">
              <Shield size={10} style={{ display: 'inline', marginRight: 4 }} />
              FINDINGS
            </div>
            <ul className="report-list">
              {findings.map((f, i) => (
                <motion.li key={i} className="report-list-item"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.07 }}>
                  {f}
                </motion.li>
              ))}
            </ul>
          </div>
        )}

        {/* Recommendations */}
        <div className="report-section">
          <div className="report-section-label">
            <Zap size={10} style={{ display: 'inline', marginRight: 4 }} />
            RECOMMENDED ACTIONS
          </div>
          <ul className="report-list report-list--actions">
            {recs.map((action, i) => (
              <motion.li key={i} className="report-list-item report-list-item--action"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.07 }}>
                <span className="report-action-num">{String(i + 1).padStart(2, '0')}</span>
                {action}
              </motion.li>
            ))}
          </ul>
        </div>

      </div>
    </motion.div>
  );
}
