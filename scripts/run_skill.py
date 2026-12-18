#!/usr/bin/env python3
"""Python runner and input validator for mob-battery-network-efficiency."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "091",
  "slug": "mob-battery-network-efficiency",
  "title": "Reducing Mobile Battery Drain, Wake Locks, and Cellular Payload Size",
  "description": "Optimizes mobile battery consumption and cellular data usage by batching network calls, eliminating wake-lock leaks, compressing payloads, and deferring background work.",
  "category": "Mobile, Desktop & Extensions",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Telemetry & Profiling Data",
      "detail": "Android Vitals wake-lock/stuck-background metrics or Xcode Energy logs."
    },
    {
      "field": "Network Traffic Profile",
      "detail": "API polling frequency, payload sizes, image/video prefetching, and WebSocket usage."
    },
    {
      "field": "Background Features",
      "detail": "Sync jobs, push handlers, location updates, or BLE scanning."
    },
    {
      "field": "Target Budgets",
      "detail": "Max daily background battery % and MB/hour cellular usage."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Profile Energy and Radio State Transitions",
      "actions": [
        "Capture network and energy traces with Xcode Instruments (Energy Log, Network) or Android Studio Energy Profiler.",
        "Identify frequent small requests (< 1 KB every 5-30s) that keep the LTE/5G tail timer active."
      ]
    },
    {
      "stepTitle": "Eliminate Polling and Coalesce Requests",
      "actions": [
        "Replace short-interval HTTP polling with push notifications (FCM/APNs) or SSE/WebSocket with adaptive heartbeats.",
        "Batch analytics events and telemetry logs into periodic compressed uploads (e.g., every 60s or on background)."
      ]
    },
    {
      "stepTitle": "Shrink Payloads and Enforce HTTP Caching",
      "actions": [
        "Enable Brotli/gzip compression, request only needed fields, and use ETag/If-None-Match 304 responses.",
        "Switch heavy media/thumbnail requests to WebP/AVIF and skip prefetching large assets on metered cellular networks."
      ]
    },
    {
      "stepTitle": "Audit Wake Locks, Timers, and Background Execution",
      "actions": [
        "Ensure every PowerManager.WakeLock or iOS beginBackgroundTask has a strict timeout and finally-block release.",
        "Cancel active animations, sensors, and location listeners immediately in onPause/scenePhase != .active."
      ]
    },
    {
      "stepTitle": "Verify Under Doze and Low Power Mode",
      "actions": [
        "Test app behavior under Android Doze (adb shell dumpsys deviceidle) and iOS Low Power Mode.",
        "Confirm zero wake-lock leaks and reduced network wake count in follow-up profiler runs."
      ]
    }
  ],
  "rules": [
    "Cellular radio tail energy lasts 5-15 seconds after each packet; batching 10 requests into 1 cuts radio tail energy by ~90%.",
    "Every WakeLock.acquire() must specify a timeout (e.g., acquire(60_000L)) and pair with a guaranteed release.",
    "Respect ConnectivityManager.isActiveNetworkMetered and NWPath.isExpensive before prefetching media."
  ],
  "pitfalls": [
    "Firing individual analytics HTTP requests on every button tap or scroll event.",
    "Leaving a 60fps animation ticker or GPS listener running when the app is backgrounded.",
    "Retrying failed network requests in a tight loop without exponential backoff when offline."
  ],
  "checklist": [
    "Energy and network profiler baseline vs optimized comparison.",
    "Batched analytics/telemetry uploader and ETag/compression configuration.",
    "Metered-network-aware prefetching and Doze/Low-Power-Mode test results.",
    "Audit confirming bounded timeouts on all wake locks and background tasks."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def export_markdown_report(payload: Dict[str, Any], out_path: Path) -> None:
    """Write a complete Markdown audit and checklist report to disk."""
    validation = validate_payload(payload)
    sections = [
        render_runbook(payload),
        "",
        "## Readiness Assessment",
        f"- Ready: {validation['ready']}",
        f"- Readiness Score: {validation['readinessPercent']}%",
        f"- Missing Fields: {', '.join(validation['missingFields']) or 'None'}",
        "",
        "## Key Rules & Guardrails",
    ]
    for rule in SKILL_SPEC["rules"]:
        sections.append(f"- {rule}")
    sections.append("")
    sections.append("## Common Pitfalls")
    for pitfall in SKILL_SPEC["pitfalls"]:
        sections.append(f"- {pitfall}")
    out_path.write_text("\n".join(sections) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
