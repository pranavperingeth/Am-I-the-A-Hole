from transformers import pipeline

_classifier = None

def get_classifier():
    global _classifier

    if _classifier == None :
        _classifier = pipeline("zero-shot-classification", model="typeform/distilbert-base-uncased-mnli")
    return _classifier

BEHAVIOR_LABELS = ["toxic or insulting",
                   "manipulative",
                   "aggressive or dismissive",
                   "unreasonable"
                   ]

def classify_messages(messages: list[dict], threshold: float = 0.5) -> list[dict]:
    
    output = []
    for msg in messages:

        result = get_classifier()(
            msg["text"],
            candidate_labels = BEHAVIOR_LABELS,
            multi_label=True
        )
        scores = {}
        flagged_labels = []
        for label, score in zip(result["labels"], result["scores"]):
            rounded = round(float(score), 2)
            scores[label] = rounded
            if rounded >= threshold:
                flagged_labels.append(label)

        output.append({
            "message_id": msg["id"],
            "speaker": msg["speaker"],
            "text": msg["text"],
            "scores": scores,
            "flagged_labels": flagged_labels,
        })

    return output


if __name__ == "__main__":
    sample_messages = [
        {"id": 1, "speaker": "Other", "text": "Hey, are we still on for dinner tonight?"},
        {"id": 2, "speaker": "Me", "text": "You're so dramatic, stop overreacting all the time."},
        {"id": 3, "speaker": "Other", "text": "If you actually cared about me you wouldn't cancel again."},
        {"id": 4, "speaker": "Me", "text": "Whatever, I don't care anymore."},
    ]

    results = classify_messages(sample_messages)
    for r in results:
        print(f"[{r['message_id']}] {r['speaker']}: {r['text']}")
        print(f"    flagged: {r['flagged_labels']} | scores: {r['scores']}\n")
