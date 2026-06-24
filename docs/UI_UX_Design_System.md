# Enterprise UI/UX Design System Specification
## SentinelAI XDR: Autonomous Multi-Agent Security Operations Platform

**Document Version:** 1.0.0  
**Classification:** Internal / Confidential  
**Target Audience:** Frontend Engineers, Streamlit Developers, UI/UX Teams, Capstone Evaluators  

---

## 1. Brand Identity

### Mission
To deliver uncompromised clarity, speed, and precision to Security Operations Centers (SOCs) through an interface that effortlessly translates complex multi-agent reasoning into immediate, actionable intelligence.

### Personality & Voice
* **Personality:** Authoritative, Calm, Highly Technical, Trustworthy, Cutting-Edge.
* **Voice:** Direct, precise, jargon-free when explaining outcomes, highly technical when detailing evidence. It does not guess; it states probabilities.

### Brand Keywords
* Precision, Autonomy, Glassmorphism, Stealth, Clarity, Speed, Defense.

### Visual Identity
SentinelAI XDR embraces a **"Professional Dark Mode"** aesthetic. The design relies heavily on off-blacks, deep slates, and subtle frosted-glass overlays (Glassmorphism) to create depth without clutter. Accent colors are sharp and luminous (soft neon) but used extremely sparingly—only to highlight critical threats or active agent status. It explicitly avoids the "hacker movie" green-terminal trope, leaning instead towards the elegant precision of products like Linear, Vercel, and Apple VisionOS.

---

## 2. Color System

### Base & Neutral Palette (Dark Theme)
* **Background Level 0 (App Base):** `#09090B` (Deep Void)
* **Background Level 1 (Panels/Cards):** `#18181B` (Zinc Slate)
* **Background Level 2 (Elevated/Hover):** `#27272A` (Surface)
* **Text Primary (High Contrast):** `#FAFAFA` (Arctic White)
* **Text Secondary (Muted):** `#A1A1AA` (Zinc Mist)
* **Text Tertiary (Disabled/Placeholders):** `#52525B`
* **Border Color (Default):** `#27272A` (Subtle separation)
* **Border Color (Focus/Active):** `#3F3F46`

### Semantic Palette
* **Accent (Primary Brand / Active State):** `#3B82F6` (Electric Blue)
* **Accent (Secondary / AI Reasoning):** `#8B5CF6` (Neural Purple)
* **Danger (Critical Threat / Malware):** `#EF4444` (Breach Red)
* **Warning (Suspicious / High Risk):** `#F59E0B` (Alert Orange)
* **Success (Benign / Secure / Completed):** `#10B981` (Safe Green)
* **Information (Processing / Context):** `#06B6D4` (Cyan Glow)

### Gradients & Glass
* **Agent Active Gradient:** `linear-gradient(135deg, rgba(59,130,246,0.1), rgba(139,92,246,0.1))`
* **Critical Incident Gradient:** `linear-gradient(135deg, rgba(239,68,68,0.15), rgba(0,0,0,0))`
* **Glass Panel Background:** `rgba(24, 24, 27, 0.65)` with `backdrop-filter: blur(12px)`
* **Glow Shadow (Danger):** `0 0 15px rgba(239, 68, 68, 0.3)`

### Accessibility Contrast Ratios
* All primary text against backgrounds must exceed **7:1 (AAA)**.
* All secondary text against backgrounds must exceed **4.5:1 (AA)**.

*(Future Light Theme: Inverts backgrounds to #F4F4F5 and #FFFFFF, keeping semantic colors identical but slightly darkened for contrast).*

---

## 3. Typography

The typographic system emphasizes readability for heavy data consumption. 

### Fonts
* **Primary UI Font (Sans-serif):** *Inter* (Clean, highly legible at small sizes).
* **Secondary Font (Headings/Display):** *Geist* or *Outfit* (Geometric, modern, technical).
* **Monospace Font (Code/Logs/IoCs):** *JetBrains Mono* or *Fira Code* (Crisp, programming ligatures).

### Typographic Scale
* **H1 (Dashboard Titles):** 32px, Semi-Bold (600), `-0.02em` tracking.
* **H2 (Section Headers):** 24px, Medium (500), `-0.01em` tracking.
* **H3 (Card Titles):** 18px, Medium (500).
* **Body Primary (Paragraphs):** 14px, Regular (400), `1.5` line height.
* **Body Secondary (Captions/Meta):** 12px, Regular (400), `1.4` line height.
* **Monospace (Logs/IPs):** 13px, Regular (400), `1.6` line height.

### Font Weights
* Standard text uses **400**. Emphasized UI elements use **500**. **600** is strictly reserved for H1s and critical threat labels. Avoid **700+** to maintain a sleek aesthetic.

---

## 4. Iconography

* **Icon Style:** Line/stroke-based icons (e.g., Lucide Icons or Phosphor Icons). 
* **Stroke Width:** `1.5px` constant. No filled icons unless representing a critical binary state (e.g., a filled shield for active protection).
* **Corner Radius:** Slightly rounded corners (2px) to match the UI tokens.
* **Agent Icons:** Abstract, geometric representations (e.g., a branching node for Coordinator, an eye for Vision Agent, an envelope mesh for Email Agent).
* **Threat Icons:** Standardized across the platform. 
  * 🦠 Bug/Virus (Malware)
  * 🎣 Hook (Phishing)
  * 👁️ Eye (Reconnaissance)
* **Animation Style:** Subtle stroke-draw effects on hover; pulsing glow on active status icons.

---

## 5. Design Tokens

* **Border Radius:**
  * `sm`: 4px (Buttons, Tags, Inputs)
  * `md`: 8px (Inner Cards, Notifications)
  * `lg`: 12px (Main Panels, Modals)
  * `full`: 9999px (Avatars, Status Dots)
* **Spacing Base Unit:** `4px` (Use 4, 8, 12, 16, 24, 32, 48, 64)
* **Shadow Levels:**
  * `elevation-1`: `0 1px 2px rgba(0,0,0,0.4)`
  * `elevation-2`: `0 4px 12px rgba(0,0,0,0.5)`
  * `elevation-hover`: `0 8px 24px rgba(0,0,0,0.6)`
* **Glassmorphism:** `backdrop-blur: 16px; border: 1px solid rgba(255,255,255,0.05);`

---

## 6. Motion Design

Motion implies intelligence. SentinelAI must never feel static during an investigation.

* **Durations:** 
  * *Fast:* 150ms (Button hovers, toggles)
  * *Standard:* 300ms (Modal opens, panel slides)
  * *Slow:* 800ms (Investigation initialization)
* **Easings:** Custom cubic-bezier `(0.16, 1, 0.3, 1)` for a snappy, fluid friction effect (similar to Apple interfaces).
* **Agent Collaboration (The Swarm Effect):** When the Coordinator assigns a task to the Log Agent, a subtle particle line or glowing border should travel from the Coordinator's UI card to the Log Agent's card.
* **Agent State Animations:**
  * *Thinking:* Soft, undulating gradient glow along the border of the agent card.
  * *Calling Tool:* A scanning laser line (1px) sweeping top-to-bottom across the card.
  * *Completed:* A brief pulse of `Safe Green`, returning to static border.
* **Timeline Expansion:** Accordions slide down fluidly, un-blurring the text as it reveals.
* **Threat Reveal:** When a critical IoC is found, the card receives a subtle 3D lift (mouse parallax) and a soft red drop-shadow pulses exactly once.

---

## 7. Dashboard Layout (ASCII Wireframes)

### Investigation Workspace
```text
+---------------------------------------------------------------------------------+
| [Logo] SentinelAI | Dashboard | Investigations | Threat Intel       [Profile]   |
+---------------------------------------------------------------------------------+
| +-------------------------+ +-------------------------------------------------+ |
| | ACTIVE INCIDENT         | | AGENT SWARM TELEMETRY                           | |
| | ID: INC-8829-X          | |                                                 | |
| | Status: INVESTIGATING   | |  [Coordinator] ---> [Email Agent] (Thinking)    | |
| | Severity: EVALUATING... | |        |                                        | |
| +-------------------------+ |        +----------> [URL Agent] (Waiting)       | |
|                             | |        |                                        | |
| +-------------------------+ | |        +----------> [Vision Agent] (Idle)     | |
| | EVIDENCE UPLOADED       | |                                                 | |
| | [ invoice_scam.eml ]    | |  > URL Agent invoking MCP: VirusTotal...        | |
| | [ network_pcap.json ]   | +-------------------------------------------------+ |
| +-------------------------+                                                     |
|                             +-------------------------------------------------+ |
| +-------------------------+ | INVESTIGATION TIMELINE                          | |
| | QUICK ACTIONS           | | (o) 10:41 - EML headers parsed by Email Agent   | |
| | [ ] Pause Swarm         | | (o) 10:41 - 2 URLs extracted                    | |
| | [ ] Request Human       | | (*) 10:42 - URL Agent detonating payload...     | |
| | [ ] Abort & Clean       | |                                                 | |
| +-------------------------+ +-------------------------------------------------+ |
+---------------------------------------------------------------------------------+
```

### Final Incident Report View
```text
+---------------------------------------------------------------------------------+
| < Back to Dashboard                          [ Export PDF ] [ Push to SIEM ]    |
+---------------------------------------------------------------------------------+
|                                                                                 |
|  [ CRITICAL ] INCIDENT INC-8829-X: Credential Harvesting via PDF Decoy          |
|                                                                                 |
|  +--------------------------------+ +---------------------------------------+   |
|  | EXECUTIVE SUMMARY              | | MITRE ATT&CK MAPPING                  |   |
|  | SentinelAI intercepted a highly| | [ T1566: Phishing ]                   |   |
|  | sophisticated phishing attack  | | [ T1059: Command & Scripting ]        |   |
|  | targeting the Finance org...   | | [ T1105: Ingress Tool Transfer ]      |   |
|  +--------------------------------+ +---------------------------------------+   |
|                                                                                 |
|  +--------------------------------------------------------------------------+   |
|  | EXTRACTED INDICATORS OF COMPROMISE (IoCs)                                |   |
|  | [ TYPE ]  [ VALUE ]                [ SCORE ]  [ INTEL SOURCE ]           |   |
|  | IPv4      192.x.x.x                98/100     VirusTotal, AbuseIPDB      |   |
|  | Domain    secure-login-portal.net  100/100    URLScan                    |   |
|  | SHA-256   e3b0c44298fc1c149...     85/100     SentinelAI Vision Agent    |   |
|  +--------------------------------------------------------------------------+   |
+---------------------------------------------------------------------------------+
```

---

## 8. Live Investigation Workspace Experience

The core magic of SentinelAI is the real-time visibility into the "mind" of the multi-agent system. 

* **The Flow:** When evidence is dropped, the UI switches to "Theater Mode". The sidebar collapses. The screen is dominated by the **Swarm Graph**.
* **Visual States for Agents:**
  * *Idle:* 30% opacity, dark border.
  * *Assigned/Thinking:* 100% opacity, border glowing with `#8B5CF6` (Purple). A skeleton text loader `████░░░` animates inside the card.
  * *Calling Tool:* A badge appears on the agent card (e.g., `⚡ VirusTotal`).
  * *Waiting:* 50% opacity, pulsing gently.
  * *Completed:* A checkmark flashes, card borders turn `#10B981` (Green), and the findings are pushed to the Timeline below.
  * *Failed:* Card borders turn `#EF4444` (Red), error log slides down.

---

## 9. Threat Visualizations

1. **Threat Radar:** A spider-web/radar chart mapping the incident across MITRE tactic categories (Initial Access, Execution, Exfiltration, etc.).
2. **Risk Gauge:** A sleek, semi-circular gauge indicating the incident severity (0-100). The needle sweeps smoothly. 0-30 (Green), 31-70 (Yellow), 71-100 (Red with pulsating glow).
3. **Attack Timeline:** A vertical, interconnected node graph. Nodes scale based on severity. Clicking a node expands the raw JSON/Log evidence that generated the event.
4. **Relationship Graph (Node-based):** Visualizes the connection: `[Email Address]` --sent--> `[Malicious File]` --connects-to--> `[C2 Server IP]`. Rendered using a physics-based layout (e.g., D3.js or Streamlit Graph components).

---

## 10. Evidence Upload Experience

* **Interaction:** The entire dashboard functions as a drop-zone. Dragging a file over the screen dims the background and reveals a massive dashed border with a glowing icon: `Drop Evidence to Initialize AI Task Force`.
* **Validation:** Immediate micro-animations. If a `.exe` is dropped (unsupported), the card shakes left-to-right (error motion) and turns red. If a `.eml` is dropped, it shrinks into a neat pill-shaped badge `[📄 invoice.eml - 450kb]`.
* **Progress:** A sleek linear progress bar at the top of the screen (`2px` high) glows cyan to show upload and sanitization progress.

---

## 11. Component Library

Every component must follow the design tokens strictly.

* **Buttons:** 
  * *Primary:* Background `#FAFAFA`, Text `#09090B`. Hover: Slight scale up (`scale: 1.02`).
  * *Secondary:* Glass background (`rgba(255,255,255,0.05)`), Border `#27272A`.
  * *Destructive:* Background `#EF4444`, Text `#FAFAFA`.
* **Cards:** Level 1 Background (`#18181B`), `1px` border (`#27272A`), `8px` radius. Content padding is strictly `16px` or `24px`.
* **Tables (Data Grid):** Sticky headers. Zebra striping is avoided. Instead, hover states highlight the entire row. Monospace font is mandatory for IP/Hash columns.
* **Badges/Tags:** Pill-shaped. Used for IoC types. E.g., `[ IPv4 ]` has a muted blue background (`rgba(59,130,246,0.2)`) and bright blue text.
* **Code Viewer:** Syntax highlighting customized for dark mode (e.g., Dracula or One Dark Pro). Custom copy-to-clipboard button inside the code block container.
* **Progress Bars:** No striped "candy-cane" animations. Smooth, continuous gradients.

---

## 12. Accessibility

* **Keyboard Navigation:** Full `Tab` indexing. Focus states must have a highly visible `2px` solid `#3B82F6` outline with a `2px` offset.
* **Screen Readers:** All charts and graphs must have `aria-label` summaries (e.g., "A radar chart indicating heavy activity in Initial Access").
* **Reduced Motion:** If the OS prefers reduced motion, disable the Agent Swarm particle animations, hover scales, and parallax. Fall back to simple opacity fades.
* **Color Blind Safety:** Do not rely solely on Red/Green for severity. Always pair color with an icon (e.g., ⚠️ Warning, 🛑 Critical) or explicit text labels.

---

## 13. Responsive Behaviour

* **Desktop (1024px - 1440px):** Default view. Sidebar is expanded. Three-column workspace (Evidence | Agent Graph | Timeline).
* **Ultra-wide (1440px+):** Workspace expands to fixed max-width (`1600px`) centered on screen to prevent endless eye tracking.
* **Tablet (768px - 1024px):** Sidebar collapses to icons only. Columns stack to a two-column grid (Graph top, Timeline bottom).
* **Mobile (<768px):** The application enters "Read-Only/Briefing Mode". Full investigation graphs are hidden behind "Tap to view" modals. Focuses heavily on the Executive Report and Risk Gauge.

---

## 14. Future Vision

Over the next 1-3 major releases, the SentinelAI XDR interface should evolve to support:

1. **3D Investigation Graph (v2):** Transitioning from 2D node graphs to a 3D navigable space (WebGL) where complex APT campaigns can be visualized territorially.
2. **Collaborative SOC Mode (v2):** Real-time multiplayer cursors and cursors for AI agents, allowing a human analyst to tag an IP address and instantly have the `LogAgent` react in real-time.
3. **Voice Interaction (v3):** "Jarvis-style" interaction. The analyst can hit a mic button: *"Coordinator, parse the logs from yesterday and cross-reference with the PDF I just uploaded."* The UI dynamically generates the requisite query blocks.
4. **Agent Avatars (v3):** Generative UI where the Synthesizer/Report Agent can construct a dynamic video/audio briefing of the incident for the CISO, playable directly from the dashboard.
