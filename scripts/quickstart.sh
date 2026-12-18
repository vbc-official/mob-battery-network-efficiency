#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="091"
SKILL_SLUG="mob-battery-network-efficiency"
REPO_URL="https://github.com/vbc-official/mob-battery-network-efficiency.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Telemetry & Profiling Data" "Android Vitals wake-lock/stuck-background metrics or Xcode Energy logs."
  printf '  - %s: %s\n' "Network Traffic Profile" "API polling frequency, payload sizes, image/video prefetching, and WebSocket usage."
  printf '  - %s: %s\n' "Background Features" "Sync jobs, push handlers, location updates, or BLE scanning."
  printf '  - %s: %s\n' "Target Budgets" "Max daily background battery % and MB/hour cellular usage."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Energy and network profiler baseline vs optimized comparison."
  printf '%s\n' "2. [ ] Batched analytics/telemetry uploader and ETag/compression configuration."
  printf '%s\n' "3. [ ] Metered-network-aware prefetching and Doze/Low-Power-Mode test results."
  printf '%s\n' "4. [ ] Audit confirming bounded timeouts on all wake locks and background tasks."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
