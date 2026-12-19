import re
from datetime import datetime

CATEGORIES = {
    "authority": {
        "weight": 20,
        "title": "Authority impersonation",
        "phrases": [
            "i am from the cbi", "calling from police", "cyber crime department",
            "from the cbi", "calling from the cbi",
            "customs officer", "government investigation", "reserve bank official",
            "federal investigation", "crime branch"
        ],
    },
    "threat": {
        "weight": 20,
        "title": "Threats and accusations",
        "phrases": [
            "you will be arrested", "arrest warrant", "criminal case",
            "you are under investigation", "legal action will be taken",
            "your account is involved in fraud", "money laundering"
        ],
    },
    "isolation": {
        "weight": 15,
        "title": "Isolation",
        "phrases": [
            "do not tell anyone", "keep this secret", "do not contact family",
            "stay on the line", "do not inform your family", "nobody can know"
        ],
    },
    "urgency": {
        "weight": 15,
        "title": "Urgency",
        "phrases": [
            "act immediately", "right now", "within 30 minutes",
            "within the next hour", "today only", "time limit", "urgent action"
        ],
    },
    "payment": {
        "weight": 30,
        "title": "Payment demands",
        "phrases": [
            "transfer money", "send money", "pay a security deposit",
            "deposit is required", "pay the verification fee", "move funds",
            "upi payment", "gift card", "crypto transfer"
        ],
    },
}


def risk_category(score: int) -> str:
    if score >= 75:
        return "CRITICAL"
    if score >= 50:
        return "HIGH"
    if score >= 25:
        return "MODERATE"
    return "LOW"


def analyze(transcript: str, signal_times: list[float] | None = None):
    text = re.sub(r"\s+", " ", transcript.lower().strip())
    matches = []
    category_ids = set()
    reasons = []
    now = datetime.utcnow().timestamp()
    times = signal_times or [0.0]

    for category_id, config in CATEGORIES.items():
        found = []
        for phrase in config["phrases"]:
            if phrase in text:
                start = text.find(phrase)
                found.append({
                    "phrase": text[start:start + len(phrase)],
                    "category": config["title"],
                    "explanation": f"Possible {config['title'].lower()} language."
                })
        if found:
            category_ids.add(category_id)
            unique = {m["phrase"]: m for m in found}
            matches.extend(unique.values())
            reasons.append(f"{config['title']} detected (+{config['weight']} points)")

    score = sum(CATEGORIES[c]["weight"] for c in category_ids)
    if signal_times:
        decayed = 0
        for age, category in zip(signal_times, sorted(category_ids)):
            age_seconds = max(0, now - age)
            factor = max(0.35, 1 - age_seconds / 3600)
            decayed += CATEGORIES[category]["weight"] * factor
        score = int(round(decayed))
    score = min(100, score)

    summary = "No suspicious scam pattern detected." if not matches else \
        "Multiple digital arrest scam indicators detected." if len(category_ids) >= 3 else \
        "A suspicious scam pattern was detected."

    return {
        "score": score,
        "risk_level": risk_category(score),
        "patterns": [CATEGORIES[c]["title"] for c in category_ids],
        "matches": matches,
        "reasons": reasons,
        "summary": summary,
        "disclaimer": "This is a heuristic warning indicator, not proof of fraud.",
    }
