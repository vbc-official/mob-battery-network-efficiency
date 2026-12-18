import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
