#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
