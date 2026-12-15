import easyocr
import io
import re
import numpy as np
from PIL import Image

_reader = None

def get_reader():
    global _reader
    if _reader is None:
        _reader = easyocr.Reader(['en'])
    return _reader

def extract_messages_from_image(image_bytes : bytes) -> list[dict]:
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    width, height = img.size
    results = get_reader().readtext(np.array(img))
    lines = []
    for bbox, text, conf in results:
        text = text.strip()
        if not text or conf < 0.35:
            continue
        xs = [float(p[0]) for p in bbox]
        ys = [float(p[1]) for p in bbox]
        x_min, x_max = min(xs), max(xs)
        y_min, y_max = min(ys), max(ys)

        if y_min < height * 0.10 or y_max > height * 0.90:
            continue

        if re.match(r"^\d{1,2}:\d{2}(\s?[APap][Mm])?$", text):
            continue

        speaker = "Other" if x_min < (width - x_max) else "Me"

        lines.append({
            "speaker" : speaker,
            "text" : text,
            "conf" : float(conf),
            "y_min" : y_min,
            "y_max" : y_max,
        })

    lines.sort(key = lambda item: item["y_min"])

    merged = []

    for line in lines:
        line_height = max(line["y_max"] - line["y_min"], 1.0)

        if(

            merged
            and line["speaker"] == merged[-1]["speaker"]
            and (line["y_min"] - merged[-1]["y_max"] < line_height * 1.5)
        ):

            merged[-1]["text"] += " " + line["text"]
            merged[-1]["y_max"] = line["y_max"]
            merged[-1]["confs"].append(line["conf"])
        else:
            # New chat bubble
            merged.append({
                "speaker": line["speaker"],
                "text": line["text"],
                "y_max": line["y_max"],
                "confs": [line["conf"]],
        })

    return [
        {
            "speaker": m["speaker"],
            "text": m["text"],
            "confidence": round(sum(m["confs"]) / len(m["confs"]), 2),
        }
        for m in merged
    ]

if __name__ == "__main__":
    reader = easyocr.Reader(['en'])
    result = reader.readtext('test.jpeg')
    for bbox, text, conf in result:
        print(f"{conf:.2f} | {text} | {bbox}")

    