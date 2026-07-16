/* ═══════════════════════════════════════════
   ATTACK SIMULATION ENGINE
   Real-time cyber attack generation system
   ═══════════════════════════════════════════ */

// Country data with lat/lng coordinates (in degrees)
export const COUNTRIES = [
  { name: "United States", code: "US", lat: 38.9, lng: -77.0 },
  { name: "Russia", code: "RU", lat: 55.7, lng: 37.6 },
  { name: "China", code: "CN", lat: 39.9, lng: 116.4 },
  { name: "Germany", code: "DE", lat: 52.5, lng: 13.4 },
  { name: "United Kingdom", code: "GB", lat: 51.5, lng: -0.1 },
  { name: "Brazil", code: "BR", lat: -15.8, lng: -47.9 },
  { name: "India", code: "IN", lat: 28.6, lng: 77.2 },
  { name: "Japan", code: "JP", lat: 35.7, lng: 139.7 },
  { name: "South Korea", code: "KR", lat: 37.6, lng: 127.0 },
  { name: "Australia", code: "AU", lat: -33.9, lng: 151.2 },
  { name: "France", code: "FR", lat: 48.9, lng: 2.3 },
  { name: "Canada", code: "CA", lat: 45.4, lng: -75.7 },
  { name: "Israel", code: "IL", lat: 31.8, lng: 35.2 },
  { name: "Iran", code: "IR", lat: 35.7, lng: 51.4 },
  { name: "North Korea", code: "KP", lat: 39.0, lng: 125.8 },
  { name: "Ukraine", code: "UA", lat: 50.5, lng: 30.5 },
  { name: "Singapore", code: "SG", lat: 1.3, lng: 103.8 },
  { name: "Netherlands", code: "NL", lat: 52.4, lng: 4.9 },
  { name: "Sweden", code: "SE", lat: 59.3, lng: 18.1 },
  { name: "Nigeria", code: "NG", lat: 9.1, lng: 7.5 },
];

export const ATTACK_TYPES = [
  { type: "SSH Brute Force",       category: "network",  agent: "NetworkAgent" },
  { type: "Phishing",              category: "email",    agent: "EmailAgent" },
  { type: "Credential Stuffing",   category: "network",  agent: "NetworkAgent" },
  { type: "Malware",               category: "malware",  agent: "MalwareAgent" },
  { type: "Ransomware",            category: "malware",  agent: "MalwareAgent" },
  { type: "APT Activity",          category: "network",  agent: "NetworkAgent" },
  { type: "DDoS",                  category: "network",  agent: "NetworkAgent" },
  { type: "Zero-Day",              category: "malware",  agent: "MalwareAgent" },
  { type: "Data Exfiltration",     category: "log",      agent: "LogAgent" },
  { type: "Privilege Escalation",  category: "log",      agent: "LogAgent" },
];

export const SEVERITIES = [
  { level: "LOW",      color: "#00d2ff", weight: 25 },
  { level: "MEDIUM",   color: "#ffb800", weight: 35 },
  { level: "HIGH",     color: "#ff2a2a", weight: 30 },
  { level: "CRITICAL", color: "#ff0040", weight: 10 },
];

// Weighted random severity selection
function pickSeverity() {
  const total = SEVERITIES.reduce((s, v) => s + v.weight, 0);
  let r = Math.random() * total;
  for (const sev of SEVERITIES) {
    r -= sev.weight;
    if (r <= 0) return sev;
  }
  return SEVERITIES[0];
}

// Convert lat/lng degrees to 3D position on sphere
export function latLngToVector3(lat, lng, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return {
    x: -(radius * Math.sin(phi) * Math.cos(theta)),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

let attackIdCounter = 0;

export function generateAttack() {
  // Pick two different countries
  let srcIdx = Math.floor(Math.random() * COUNTRIES.length);
  let dstIdx;
  do {
    dstIdx = Math.floor(Math.random() * COUNTRIES.length);
  } while (dstIdx === srcIdx);

  const source = COUNTRIES[srcIdx];
  const destination = COUNTRIES[dstIdx];
  const attackType = ATTACK_TYPES[Math.floor(Math.random() * ATTACK_TYPES.length)];
  const severity = pickSeverity();

  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return {
    id: ++attackIdCounter,
    source,
    destination,
    attackType: attackType.type,
    category: attackType.category,
    agent: attackType.agent,
    severity: severity.level,
    severityColor: severity.color,
    timestamp: timeStr,
    createdAt: Date.now(),
  };
}

// Generate console log messages for an attack
export function generateConsoleMessages(attack) {
  const riskScore = attack.severity === 'CRITICAL' ? Math.floor(Math.random() * 5) + 95
    : attack.severity === 'HIGH' ? Math.floor(Math.random() * 10) + 85
    : attack.severity === 'MEDIUM' ? Math.floor(Math.random() * 15) + 60
    : Math.floor(Math.random() * 30) + 20;

  return [
    { text: `[${attack.timestamp}] Threat detected: ${attack.attackType}`, color: 'var(--warning)' },
    { text: `  Source: ${attack.source.name} → Target: ${attack.destination.name}`, color: null },
    { text: `  Severity: ${attack.severity}`, color: attack.severity === 'CRITICAL' || attack.severity === 'HIGH' ? 'var(--danger)' : attack.severity === 'MEDIUM' ? 'var(--warning)' : 'var(--primary)' },
    { text: `  Routing to ${attack.agent}...`, color: 'var(--primary)' },
    { text: `  Gemini Analysis Running...`, color: null },
    { text: `  Indicators Extracted — Risk Score: ${riskScore}`, color: riskScore > 80 ? 'var(--danger)' : 'var(--warning)' },
    { text: `  Investigation Complete ✓`, color: 'var(--success)' },
  ];
}

// Map severity to threat meter value change
export function severityToThreatDelta(severity) {
  switch (severity) {
    case 'CRITICAL': return Math.random() * 8 + 6;
    case 'HIGH': return Math.random() * 5 + 3;
    case 'MEDIUM': return Math.random() * 3 + 1;
    case 'LOW': return Math.random() * 2;
    default: return 1;
  }
}
