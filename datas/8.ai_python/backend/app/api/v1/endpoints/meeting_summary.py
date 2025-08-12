from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List

from backend.app.schemas.summary import SummaryRequest, SummaryResponse
from backend.app.services.llm_service import LLMService

router = APIRouter()

@router.post("/summarize", response_model=SummaryResponse)
async def summarize_meeting(data: SummaryRequest):
    """
    회의록 텍스트를 받아 요약합니다.
    """
    if not data.text:
        raise HTTPException(status_code=400, detail="요약할 텍스트가 제공되지 않았습니다.")

    try:
        llm_service = LLMService()
        summary = llm_service.summarize_text(data.text)
        return SummaryResponse(summary=summary)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"요약 중 오류 발생: {str(e)}")
