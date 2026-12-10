from __future__ import annotations

from app.graph.nodes.policy import make_policy_node
from app.services.classifier_client import ClassifierPrediction


def test_high_confidence_classifier_safe_is_safe():
    node = make_policy_node(0.60, 0.80)
    result = node(
        {
            "prediction": ClassifierPrediction(
                label="safe",
                score=0.94,
                confidence_score=0.94,
                signals=["known_sender_pattern"],
                external_processing=True,
            )
        }
    )
    assert result["label"] == "safe"
    assert result["confidence"] == "high"
    assert result["classifier_score"] == 0.94
    assert result["indicators"] == ["known_sender_pattern"]
    assert result["external_processing"] is True


def test_high_confidence_classifier_suspicious_is_suspicious():
    node = make_policy_node(0.60, 0.80)
    result = node(
        {
            "prediction": ClassifierPrediction(
                label="suspicious",
                score=0.91,
                confidence_score=0.91,
                signals=["urgent_payment_request"],
            )
        }
    )
    assert result["label"] == "suspicious"


def test_low_or_missing_confidence_never_becomes_safe():
    node = make_policy_node(0.60, 0.80)
    for score in (0.25, 0.72, None):
        result = node(
            {
                "prediction": ClassifierPrediction(
                    label="safe",
                    score=score,
                    confidence_score=score,
                    signals=[],
                )
            }
        )
        assert result["label"] == "uncertain"


def test_policy_does_not_replace_classifier_label_with_an_llm_label():
    result = make_policy_node(0.60, 0.80)(
        {
            "prediction": ClassifierPrediction(
                label="safe",
                score=0.99,
                confidence_score=0.99,
                signals=[],
            )
        }
    )
    assert result["label"] == "safe"
    assert "llm_label" not in result
