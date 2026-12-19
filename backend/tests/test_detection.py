from app.detection.engine import analyze


def test_benign_conversation_is_low_risk():
    result = analyze("I called my bank to ask about my savings account interest.")
    assert result["score"] == 0
    assert result["risk_level"] == "LOW"
    assert result["patterns"] == []


def test_high_risk_conversation_is_critical():
    result = analyze(
        "I am calling from the CBI. You will be arrested for money laundering. "
        "Do not tell anyone. Act immediately. Pay a security deposit now."
    )
    assert result["score"] >= 75
    assert result["risk_level"] == "CRITICAL"
    assert len(result["patterns"]) >= 5


def test_authority_phrase_variation_matches():
    result = analyze("The cyber crime department is investigating your account.")
    assert "Authority impersonation" in result["patterns"]
