from pydantic import BaseModel

class MeetingMinutesRequest(BaseModel):
    text: str

class MeetingMinutesResponse(BaseModel):
    summary: str
