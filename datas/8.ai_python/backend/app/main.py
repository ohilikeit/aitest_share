from fastapi import FastAPI
from .schemas.summary import MeetingMinutesRequest, MeetingMinutesResponse
from .core.config import settings

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.API_VERSION,
    description="회의록 요약 API 서비스",
)

@app.post("/summarize", response_model=MeetingMinutesResponse)
async def summarize_meeting_minutes(request: MeetingMinutesRequest):
    """
    회의록 텍스트를 받아 요약합니다.
    """
    # 여기에 LLM 연동 및 요약 로직이 들어갈 예정입니다.
    # 현재는 더미 응답을 반환합니다.
    summarized_text = f"요약된 회의록: {request.text[:50]}..."
    return MeetingMinutesResponse(summary=summarized_text)

@app.get("/health")
async def health_check():
    return {"status": "ok"}
