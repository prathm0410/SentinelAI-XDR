from typing import List
from pydantic import BaseModel
from backend.app.agents.base import BaseAgent
from backend.app.agents.context import AgentContext
from backend.app.agents.result import AgentResult
from backend.app.services.gemini_service import GeminiService

class GeminiEmailResponse(BaseModel):
    phishing: bool
    malicious: bool
    risk_level: str
    confidence: float
    summary: str
    iocs: List[str]
    recommended_actions: List[str]

class EmailAgent(BaseAgent):
    name: str = "EmailAgent"
    description: str = "Analyzes emails via GeminiService."
    version: str = "4.0.0"

    async def initialize(self, context: AgentContext) -> None:
        GeminiService.initialize()

    async def execute(self, context: AgentContext) -> AgentResult:
        content = context.current_evidence.get("content", "")
        if not content: return AgentResult(success=False, summary="No content provided.")

        prompt = f"""You are an expert SOC analyst. Analyze the following email.
Determine: Is it phishing? Is it malicious? Risk Level, Confidence, IOCs, Recommended Actions.
Return ONLY this JSON schema:
{{
  "phishing": true, "malicious": true, "risk_level": "Low | Medium | High | Critical",
  "confidence": 0.95, "summary": "", "iocs": [], "recommended_actions": []
}}
No markdown. Return JSON only.
Email Content: {content}"""

        try:
            res = await GeminiService.analyze(prompt, GeminiEmailResponse)
            return AgentResult(
                success=True, summary=res.summary, confidence=res.confidence,
                severity=res.risk_level, findings=res.iocs, recommendations=res.recommended_actions
            )
        except Exception as e:
            return AgentResult(success=False, summary=str(e))

    async def validate(self, result: AgentResult) -> None:
        if result.success and not result.summary: raise ValueError("Empty summary.")

    async def cleanup(self) -> None: pass
