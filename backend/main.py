from fastapi import FastAPI, File, UploadFile
import schemas
from ocr import extract_messages_from_image
from classifier import classify_messages
from judge import generate_verdict

app = FastAPI(title = "Am I the A-hole?")

@app.get("/health")
def health() :
    return {"status" : 'ok'}

@app.post("/extract", response_model = schemas.ExtractResponse)
async def extract(files: list[UploadFile] = File(...)):

    raw_messages = []

    for file in files:
        image_bytes = await file.read()
        raw_messages.extend(extract_messages_from_image(image_bytes))
    
    conversation = []
    for i, msg in enumerate(raw_messages, start=1):
        conversation.append(
            schemas.Message(
                id=i,
                speaker=msg["speaker"],
                text=msg["text"],
                confidence=msg["confidence"],
            )
        )


    speakers = list(dict.fromkeys(m.speaker for m in conversation))
    return schemas.ExtractResponse(
        conversation = conversation,
        speakers = speakers,
        metadata = schemas.ExtractMetadata(
            screenshot_count = len(files),
            total_messages = len(conversation),),
        )
    

@app.post("/analyze", response_model = schemas.AnalyzeResponse)
def analyze(payload: schemas.AnalyzeRequest):
    raw_messages = [m.model_dump() for m in payload.conversation]
    classified = classify_messages(raw_messages)

    return generate_verdict(classified, payload.speakers)

