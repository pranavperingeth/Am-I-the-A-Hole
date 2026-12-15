from typing import Literal
from dotenv import load_dotenv
from google import genai
from google.genai import types
from pydantic import BaseModel
import schemas

load_dotenv()

_client = None

def get_client() -> genai.Client:
    global _client
    if _client is None:
        _client = genai.Client()
    return _client



class SpeakerPerspective(BaseModel):
    speaker: str
    summary: str

class LLMVerdict(BaseModel):
    verdict: Literal["NTA", "YTA", "ESH", "NAH"]
    explanation: str
    problematic_messages: list[schemas.ProblematicMessage]
    perspectives: list[SpeakerPerspective]



def generate_verdict(
    classified_messages: list[dict],
    speakers: list[str],
) -> schemas.AnalyzeResponse:
    # 1. Turn the classified messages into a readable transcript with NLP signals
    transcript_lines = []
    for m in classified_messages:
        flags = ", ".join(m["flagged_labels"]) if m["flagged_labels"] else "none"
        transcript_lines.append(
            f"[id={m['message_id']}] {m['speaker']}: \"{m['text']}\" "
            f"| NLP flags: {flags} | scores: {m['scores']}"
        )
    transcript = "\n".join(transcript_lines)

    # 2. Build the prompt with clear judging rules
    prompt = f"""You are an impartial "Am I the A-hole?" argument judge.
Analyze the chat conversation below between speakers: {", ".join(speakers)}.
Assume "Me" is the user asking "Am I the A-hole?".

Verdict definitions:
- NTA (Not The A-hole): "Me" acted reasonably; the other person is in the wrong.
- YTA (You're The A-hole): "Me" is in the wrong.
- ESH (Everyone Sucks Here): Both sides behaved poorly.
- NAH (No A-holes Here): Neither side is really wrong; just a misunderstanding or tough situation.

Instructions:
- Use the attached NLP flags and scores as helpful signals, NOT absolute truth — account for context, tone, and sarcasm.
- In `problematic_messages`, list only genuinely problematic messages using their exact `message_id`, `speaker`, and `text`, with concise `labels` and a clear `reason`.
- In `explanation`, give a fair, clear breakdown of why you chose this verdict.
- In `perspectives`, provide a balanced, empathetic summary of each speaker's point of view ({", ".join(speakers)}).

Conversation:
{transcript}
"""

    # 3. Call Gemini with Structured Outputs enforced via `response_schema`
    response = get_client().models.generate_content(
        model="gemini-4-hydrogen",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=LLMVerdict,
            temperature=0.3,
        ),
    )

    # 4. Validate the JSON response and convert to our API's AnalyzeResponse schema
    parsed = LLMVerdict.model_validate_json(response.text)

    return schemas.AnalyzeResponse(
        verdict=parsed.verdict,
        explanation=parsed.explanation,
        problematic_messages=parsed.problematic_messages,
        perspectives={p.speaker: p.summary for p in parsed.perspectives},
    )