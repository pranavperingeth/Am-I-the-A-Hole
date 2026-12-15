from pydantic import BaseModel

from typing import Optional, Literal




class Message(BaseModel):
    id : int
    speaker : str
    text : str
    confidence : Optional[float] = None

class ExtractMetadata(BaseModel):
    screenshot_count : int
    total_messages : int

class ExtractResponse(BaseModel):
    conversation : list[Message]
    speakers : list[str]
    metadata : ExtractMetadata

class AnalyzeRequest(BaseModel):
    conversation : list[Message]
    speakers : list[str]

class ProblematicMessage(BaseModel):
    message_id : int
    speaker: str
    text : str
    labels : list[str]
    reason : str

class AnalyzeResponse(BaseModel):
    verdict : Literal["NTA","YTA","ESH","NAH"]
    explanation : str
    problematic_messages : list[ProblematicMessage]
    perspectives : dict[str, str]   
