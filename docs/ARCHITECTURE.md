# SentinelAI XDR: Master Architecture & Design Document

**Tagline**: *Autonomous Multi-Agent Security Operations Platform*

This document outlines the deep technical architecture of SentinelAI XDR. It is designed to provide engineering teams, stakeholders, and capstone evaluators with a transparent, highly detailed blueprint of the system's inner workings.

---

## 1. Agent Architecture Pipeline
This diagram illustrates the comprehensive pipeline of an investigation, from initial upload to final dashboard presentation.

```mermaid
graph TD
    A[Upload Evidence] --> B[Input Validation]
    B --> C[Classification]
    C --> D[Routing]
    D --> E[Analysis]
    E --> F[(Memory Layer)]
    E --> G[Threat Intel]
    G --> H[Risk Engine]
    H --> I[Timeline Generation]
    I --> J[Report Synthesis]
    J --> K[Investigation Dashboard]
    
    classDef primary fill:#1e88e5,stroke:#0d47a1,stroke-width:2px,color:#fff;
    classDef secondary fill:#43a047,stroke:#1b5e20,stroke-width:2px,color:#fff;
    class A,B,C,D primary;
    class E,F,G,H secondary;
```

---

## 2. System Data Flow Diagram
The flow of data from the end-user through the API Gateway, showing how evidence is stored, routed, and processed by the agent swarm.

```mermaid
graph TD
    User((SOC Analyst)) --> |1. Uploads Evidence| Gateway[API Gateway / FastAPI]
    Gateway --> |2. Stores Raw File| Storage[(Object Storage)]
    Gateway --> |3. Triggers Investigation| Router[Coordinator Agent]
    Router --> |4. Fetches & Parses| Storage
    Router --> |5. Delegates Task| ExpertAgent[Specialist Agent]
    ExpertAgent --> |6. Queries Enrichment| MCP[MCP Server]
    ExpertAgent --> |7. Writes Findings| Mem[(Incident Memory)]
    Router --> |8. Triggers Synthesis| ReportAgent[Report Agent]
    ReportAgent --> |9. Reads Findings| Mem
    ReportAgent --> |10. Generates Output| DB[(Relational DB)]
    DB --> |11. Serves Dashboard| User
```

---

## 3. Google ADK Execution Flow
SentinelAI heavily leverages the **Google Agent Development Kit (ADK)**. This sequence defines the standard operating procedure for agent delegation and tool usage.

```mermaid
sequenceDiagram
    autonumber
    participant User
    participant Coordinator as ADK Coordinator
    participant SubAgent as ADK Sub Agent
    participant Tool as Python Tool/Function
    participant Memory as ADK Context/Memory
    
    User->>Coordinator: Submit Evidence Payload
    Coordinator->>SubAgent: Delegate Task (e.g., Analyze EML Headers)
    SubAgent->>Tool: Execute Tool (e.g., Extract URLs via Regex)
    Tool-->>SubAgent: Return Tool Result (URLs found)
    SubAgent->>Memory: Store Findings in Incident Memory
    Memory-->>SubAgent: Confirm Stored
    SubAgent-->>Coordinator: Task Complete (Response)
    Coordinator-->>User: Final Synthesized Output
```

---

## 4. MCP (Model Context Protocol) Design
To prevent hardcoding API integrations, the agents interface with external cybersecurity intelligence through an MCP Server. This allows agents to seamlessly invoke tools without complex authentication logic inside the agent code.

```mermaid
graph LR
    subgraph ADK Agent Swarm
        CA[Coordinator Agent]
        EA[Email Agent]
        LA[Log Agent]
    end

    subgraph MCP Server Hub
        direction TB
        M[Core MCP Server]
        M --> VT[VirusTotal API]
        M --> MITRE[MITRE ATT&CK DB]
        M --> CVE[CVE Database]
        M --> Abuse[AbuseIPDB]
        M --> Shodan[Shodan]
        M --> WHOIS[WHOIS]
        M --> URLScan[URLScan]
    end
    
    EA --> M
    LA --> M
```

---

## 5. Memory Architecture
A robust memory design is critical to prevent hallucinations and ensure agents share context effectively.

* **Short-term Memory:** Manages the active reasoning steps, prompt state, and immediate context window during a single agent's execution loop.
* **Long-term Memory:** Persistent vector storage (ChromaDB) for historical investigations, allowing agents to identify recurring threat actors over months.
* **Incident Memory:** An isolated, shared data state scoped strictly to the `incident_id`. All agents working on the same case read and write here to maintain a single source of truth.
* **Conversation Memory:** The chat history and interactive context between the human SOC analyst and the agent swarm.
* **Knowledge Base:** Statically loaded resources including incident response playbooks, standard operating procedures (SOPs), and corporate security policies.

---

## 6. Defensive Security Architecture
As a cybersecurity tool, the platform itself must be highly resilient against attacks, particularly malicious evidence designed to exploit the LLM.

```mermaid
graph TD
    IV[1. Input Validation & Type Checking] --> FS[2. File Sanitization]
    FS --> PID[3. Prompt Injection Detection]
    PID --> AS[4. Agent Sandbox / Isolated Container]
    AS --> LLM[5. LLM Execution via Google ADK]
    LLM --> OV[6. Output Validation & PII Redaction]
    OV --> Report[7. Safe Report Generation]
    
    classDef secure fill:#e53935,stroke:#b71c1c,stroke-width:2px,color:#fff;
    class AS,PID,OV secure;
```

---

## 7. UI Wireframe & State Flow
The user interface is built in Streamlit, designed to look and feel like a premium SaaS dashboard.

```mermaid
stateDiagram-v2
    [*] --> Home
    Home --> InvestigationDashboard : Upload Evidence / Select Incident
    InvestigationDashboard --> Timeline : View Event Sequence
    InvestigationDashboard --> AgentStatus : Monitor Live Swarm Reasoning
    InvestigationDashboard --> ThreatGraph : Visual IoC Relationships
    InvestigationDashboard --> Report : View Final Executive Summary
    
    Timeline --> InvestigationDashboard
    AgentStatus --> InvestigationDashboard
    ThreatGraph --> InvestigationDashboard
    Report --> [*]
```

---

## 8. Database Entity-Relationship (ER) Model
The relational structure required to store incidents, evidence, and agent reasoning persistently.

```mermaid
erDiagram
    INCIDENT ||--o{ EVIDENCE : contains
    INCIDENT ||--o{ AGENT_RESULT : generates
    INCIDENT ||--|| REPORT : produces
    INCIDENT ||--o{ TIMELINE_EVENT : has
    EVIDENCE ||--o{ THREAT : yields
    AGENT_RESULT ||--o{ THREAT : identifies

    INCIDENT {
        string id PK
        string status
        string severity
        datetime created_at
    }
    EVIDENCE {
        string id PK
        string type
        string file_hash
        string incident_id FK
    }
    AGENT_RESULT {
        string id PK
        string agent_name
        json findings
        string incident_id FK
    }
    THREAT {
        string id PK
        string type
        string ioc_value
        int confidence
    }
    TIMELINE_EVENT {
        string id PK
        datetime timestamp
        string description
    }
    REPORT {
        string id PK
        string executive_summary
        json mitre_mapping
    }
```

---

## 9. API Contracts
The standard interface for the FastAPI backend, allowing the Streamlit frontend (or any external SOAR tool) to interact with the platform.

```yaml
# 1. Upload Evidence
POST /api/v1/upload
Content-Type: multipart/form-data
Body: file (binary)
Response: 
{ 
  "evidence_id": "evd_12345", 
  "status": "uploaded" 
}

# 2. Trigger Investigation
POST /api/v1/investigate
Content-Type: application/json
Body: { "evidence_id": "evd_12345" }
Response: 
{ 
  "incident_id": "inc_67890", 
  "status": "orchestration_started" 
}

# 3. Poll Incident Status
GET /api/v1/incident/{id}
Response: 
{ 
  "id": "inc_67890", 
  "status": "in_progress", 
  "active_agents": ["EmailAgent", "ThreatIntelAgent"],
  "threat_level": "pending" 
}

# 4. Fetch Final Report
GET /api/v1/report/{id}
Response: 
{ 
  "id": "rep_11223", 
  "incident_id": "inc_67890",
  "executive_summary": "The uploaded EML file contains a malicious payload...", 
  "mitre_tactics": ["T1566 - Phishing", "T1059 - Command and Scripting Interpreter"] 
}
```

---

## 10. High-Level Component Diagram
The holistic view of how the tech stack layers integrate with one another.

```mermaid
graph TD
    subgraph Presentation Layer
        UI[Frontend: Streamlit]
    end

    subgraph Service Layer
        API[Backend: FastAPI]
    end

    subgraph AI Orchestration Layer
        ADK[Google ADK Engine]
        Agents[Agent Swarm]
    end

    subgraph Intelligence Layer
        MCP[MCP Server Plugins]
    end

    subgraph Persistence Layer
        Mem[(Memory Layer / Context)]
        Storage[(PostgreSQL / ChromaDB)]
    end

    UI --> API
    API --> ADK
    ADK --> Agents
    Agents <--> MCP
    ADK <--> Mem
    API <--> Storage
```
