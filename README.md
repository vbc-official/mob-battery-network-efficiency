# Reducing Mobile Battery Drain, Wake Locks, and Cellular Payload Size (Giảm Hao pin Mobile, Wake Locks và Dung lượng Dữ liệu Di động)

> **Category / Danh mục:** Mobile, Desktop & Extensions | **Repository:** `vbc-official/mob-battery-network-efficiency` | **License:** MIT

- **EN:** Optimizes mobile battery consumption and cellular data usage by batching network calls, eliminating wake-lock leaks, compressing payloads, and deferring background work.
- **VI:** **Giảm Hao pin Mobile, Wake Locks và Dung lượng Dữ liệu Di động** - Tối ưu mức tiêu thụ pin và dữ liệu di động bằng cách gom nhóm yêu cầu mạng, loại bỏ rò rỉ wake-lock, nén payload và trì hoãn tác vụ nền.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Reducing Mobile Battery Drain, Wake Locks, and Cellular Payload Size** (**Giảm Hao pin Mobile, Wake Locks và Dung lượng Dữ liệu Di động**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Diagnosing excessive battery drain reported in Android Vitals or Xcode Energy Organizer.
- Reducing cellular data usage and radio wake-ups in chat, tracking, or feed apps.
- Auditing background timers, polling loops, and unbatched analytics beacons.

**Sample Prompts (EN / VI):**
- *"Use `mob-battery-network-efficiency` to execute Reducing Mobile Battery Drain, Wake Locks, and Cellular Payload Size for my current project."*
- *"Áp dụng skill `mob-battery-network-efficiency` (Giảm Hao pin Mobile, Wake Locks và Dung lượng Dữ liệu Di động) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Reducing Mobile Battery Drain, Wake Locks, and Cellular Payload Size."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Coalesce network requests so the cellular radio enters active state infrequently rather than waking every few seconds.
- Use OS-managed deferrable schedulers (WorkManager, BGTaskScheduler) instead of long-running wake locks.
- Enforce HTTP/2 or HTTP/3, Brotli/gzip compression, ETag caching, and binary/delta payloads.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Telemetry & Profiling Data** | Android Vitals wake-lock/stuck-background metrics or Xcode Energy logs. |
| **Network Traffic Profile** | API polling frequency, payload sizes, image/video prefetching, and WebSocket usage. |
| **Background Features** | Sync jobs, push handlers, location updates, or BLE scanning. |
| **Target Budgets** | Max daily background battery % and MB/hour cellular usage. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Telemetry & Profiling Data": "<Android Vitals wake-lock/stuck-background metric>",
  "Network Traffic Profile": "<API polling frequency, payload sizes, image/vide>",
  "Background Features": "<Sync jobs, push handlers, location updates, or B>",
  "Target Budgets": "<Max daily background battery % and MB/hour cellu>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Profile Energy and Radio State Transitions
  - Capture network and energy traces with Xcode Instruments (Energy Log, Network) or Android Studio Energy Profiler.
  - Identify frequent small requests (< 1 KB every 5-30s) that keep the LTE/5G tail timer active.

### Step 2: Eliminate Polling and Coalesce Requests
  - Replace short-interval HTTP polling with push notifications (FCM/APNs) or SSE/WebSocket with adaptive heartbeats.
  - Batch analytics events and telemetry logs into periodic compressed uploads (e.g., every 60s or on background).

### Step 3: Shrink Payloads and Enforce HTTP Caching
  - Enable Brotli/gzip compression, request only needed fields, and use ETag/If-None-Match 304 responses.
  - Switch heavy media/thumbnail requests to WebP/AVIF and skip prefetching large assets on metered cellular networks.

### Step 4: Audit Wake Locks, Timers, and Background Execution
  - Ensure every PowerManager.WakeLock or iOS beginBackgroundTask has a strict timeout and finally-block release.
  - Cancel active animations, sensors, and location listeners immediately in onPause/scenePhase != .active.

### Step 5: Verify Under Doze and Low Power Mode
  - Test app behavior under Android Doze (adb shell dumpsys deviceidle) and iOS Low Power Mode.
  - Confirm zero wake-lock leaks and reduced network wake count in follow-up profiler runs.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Cellular radio tail energy lasts 5-15 seconds after each packet; batching 10 requests into 1 cuts radio tail energy by ~90%.
- Every WakeLock.acquire() must specify a timeout (e.g., acquire(60_000L)) and pair with a guaranteed release.
- Respect ConnectivityManager.isActiveNetworkMetered and NWPath.isExpensive before prefetching media.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Firing individual analytics HTTP requests on every button tap or scroll event.
- [!] Leaving a 60fps animation ticker or GPS listener running when the app is backgrounded.
- [!] Retrying failed network requests in a tight loop without exponential backoff when offline.

### Verification Checklist
- [ ] Energy and network profiler baseline vs optimized comparison.
- [ ] Batched analytics/telemetry uploader and ETag/compression configuration.
- [ ] Metered-network-aware prefetching and Doze/Low-Power-Mode test results.
- [ ] Audit confirming bounded timeouts on all wake locks and background tasks.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/mob-battery-network-efficiency.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\mob-battery-network-efficiency` (Windows) or `~/.gemini/config/plugins/mob-battery-network-efficiency` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/mob-battery-network-efficiency/` into `.agents/skills/mob-battery-network-efficiency` or `.claude/skills/mob-battery-network-efficiency`.

### Repository Layout / Cấu trúc tệp
```text
mob-battery-network-efficiency/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/mob-battery-network-efficiency/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
