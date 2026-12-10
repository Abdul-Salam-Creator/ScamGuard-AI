from __future__ import annotations

from typing import Any

from langgraph.graph import END, START, StateGraph

from app.config.settings import Settings
from app.graph.nodes.cautious import cautious_explanation
from app.graph.nodes.classify import make_classify_node
from app.graph.nodes.explain import make_explain_node
from app.graph.nodes.fallback import classifier_failure_fallback
from app.graph.nodes.policy import make_policy_node
from app.graph.nodes.validate import validate_input
from app.graph.nodes.validate_output import make_validate_output_node
from app.graph.state import WorkflowState
from app.services.classifier_client import ClassifierProtocol
from app.services.llm_client import LLMClient


def build_workflow(
    settings: Settings,
    classifier: ClassifierProtocol,
    llm: LLMClient,
):
    graph = StateGraph(WorkflowState)
    graph.add_node(
        "validate_input",
        lambda state: validate_input(state, settings.max_message_length),
    )
    graph.add_node("classify", make_classify_node(classifier))
    graph.add_node(
        "policy",
        make_policy_node(
            settings.low_confidence_threshold,
            settings.high_confidence_threshold,
        ),
    )
    graph.add_node("explain", make_explain_node(llm))
    graph.add_node("cautious", cautious_explanation)
    graph.add_node("fallback", classifier_failure_fallback)
    graph.add_node("validate_output", make_validate_output_node())

    graph.add_edge(START, "validate_input")
    graph.add_edge("validate_input", "classify")
    graph.add_conditional_edges(
        "classify",
        lambda state: "fallback" if state.get("classifier_error") else "policy",
        {"fallback": "fallback", "policy": "policy"},
    )
    graph.add_conditional_edges(
        "policy",
        lambda state: (
            "explain"
            if state.get("confidence") == "high"
            and state.get("label") in {"safe", "suspicious"}
            else "cautious"
        ),
        {"explain": "explain", "cautious": "cautious"},
    )
    graph.add_edge("explain", "validate_output")
    graph.add_edge("cautious", "validate_output")
    graph.add_edge("fallback", "validate_output")
    graph.add_edge("validate_output", END)
    return graph.compile()


async def analyze(
    workflow: Any,
    *,
    request_id: str,
    message: str,
) -> dict[str, object]:
    state = await workflow.ainvoke({"request_id": request_id, "message": message})
    output = state.get("output")
    if not isinstance(output, dict):
        raise RuntimeError("workflow completed without a validated output")
    return output
