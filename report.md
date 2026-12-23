# Am I the A-Hole? | From chat screenshots to a reviewable verdict

A screenshot leaves two basic questions open before any judgment about tone is possible. What was actually said, and who said it? The application makes the extracted conversation editable so the user can correct both before analysis. The final verdict is a model's interpretation of the supplied excerpt.

## How the pipeline works

```mermaid
flowchart TD
    A[Chat screenshots] --> B[English OCR and layout rules]
    B --> C[Review transcript in React]
    C --> D[Score each message]
    C --> E[Build transcript with IDs]
    D --> E
    E --> F[Gemini verdict and speaker perspectives]
    F --> G{Review evidence}
    G -->|Correct transcript| C
    G -->|Finish| H[Read verdict]
```

### Reconstructing the conversation

[POST /extract](backend/main.py) reads screenshots in upload order. [EasyOCR and the layout rules](backend/ocr.py) discard empty detections, scores below 0.35, timestamp-only strings and boxes crossing the top or bottom 10% of the image. The smaller horizontal margin determines the speaker. A smaller left margin means **Other**, with ties assigned to **Me**.

The backend sorts lines vertically and merges consecutive lines from the same speaker when their gap is less than 1.5 times the current line height. It averages the confidence values and assigns sequential message IDs. The [review screen](frontend/src/App.jsx) lets the user correct text, change speakers and delete rows. It rebuilds the speaker list before analysis.

### Interpreting the messages

[POST /analyze](backend/main.py) sends each message separately to a [zero-shot classifier](backend/classifier.py) using `typeform/distilbert-base-uncased-mnli`. Multi-label scoring allows more than one behavior per message. The candidates cover insults, manipulation, aggression or dismissal, and unreasonable behavior. Scores are rounded to two decimals before applying the inclusive 0.50 cutoff.

The [judge](backend/judge.py) receives the full transcript, IDs, speakers, flags and scores. Its prompt treats the flags as clues and asks for evidence and both perspectives. Pydantic constrains the verdict to four choices.

| Verdict | Interpretation |
|---|---|
| NTA | The user acted reasonably and the other speaker was at fault. |
| YTA | The user was at fault. |
| ESH | Both parties behaved poorly. |
| NAH | Neither party was clearly at fault. |

The response also contains an explanation and cited messages. Schema validation checks the response format. A separate comparison against the reviewed transcript would be needed to guarantee that every cited ID, speaker and quotation matches.

## Component tests

These checks used revision `d589899` with synthetic detections and scores. They exercise the Python rules independently of EasyOCR, DistilBERT and Gemini inference.

| Fixture | Observed result |
|---|---|
| Seven detections on a 1000 × 1000 canvas, including a header, footer, timestamp and low-confidence line | Four detections were discarded. Three lines remained. |
| Left-aligned “See” and “you” with heights of 20 px, a 10 px gap and confidence values of 0.80 and 0.90, followed by right-aligned “OK” | The first two merged into “Other — See you” at 0.85. “Me — OK” stayed separate at 0.90. |
| Injected scores of 0.496 and 0.494 | The first rounded to 0.50 and triggered a flag. The second rounded to 0.49 and did not. |

The boundary test shows that rounding can change a decision. Comparing raw scores before formatting would make the cutoff easier to interpret. These checks establish no accuracy estimate for real screenshots or verdicts.

## Limitations and evaluation plan

- Overlapping screenshots can repeat messages. Two nearby bubbles can merge, and group chats violate the two-sided speaker assumption. Compare OCR output with manually transcribed, consented examples using character error rate and speaker accuracy.
- An isolated message may be sarcastic or quote another person. Compare judgments with and without classifier flags on the same reviewed transcripts. Measure citation accuracy separately from human agreement on the verdict.
- The backend sends transcript text and scores to Gemini. Redact names and sensitive details before analysis. Use fictional conversations for demonstrations.

For a local check, start FastAPI from `backend` with `uvicorn main:app --reload` after installing its requirements. Use `/docs` to submit ordered images to `/extract`, review the returned conversation and speakers, then send those fields to `/analyze`. Live analysis requires provider credentials and access to the configured model.
