---
name: mob-battery-network-efficiency
description: >-
  Use when: Diagnosing excessive battery drain reported in Android Vitals or Xcode Energy Organizer. Optimizes mobile battery consumption and cellular data usage by batching network calls, eliminating wake-lock leaks, compressing payloads, and deferring background work. Produces: Energy and network profiler baseline vs optimized comparison. | Kích hoạt khi cần: Giảm Hao pin Mobile, Wake Locks và Dung lượng Dữ liệu Di động - Tối ưu mức tiêu thụ pin và dữ liệu di động bằng cách gom nhóm yêu cầu mạng, loại bỏ rò rỉ wake-lock, nén payload và trì hoãn tác vụ nền..
---

# Reducing Mobile Battery Drain, Wake Locks, and Cellular Payload Size (Giảm Hao pin Mobile, Wake Locks và Dung lượng Dữ liệu Di động)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Mobile, Desktop & Extensions | **Repository:** `vbc-official/mob-battery-network-efficiency`
> **VI Summary:** Tối ưu mức tiêu thụ pin và dữ liệu di động bằng cách gom nhóm yêu cầu mạng, loại bỏ rò rỉ wake-lock, nén payload và trì hoãn tác vụ nền.

## 1. When to Use / Khi nào kích hoạt
- Diagnosing excessive battery drain reported in Android Vitals or Xcode Energy Organizer.
- Reducing cellular data usage and radio wake-ups in chat, tracking, or feed apps.
- Auditing background timers, polling loops, and unbatched analytics beacons.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Coalesce network requests so the cellular radio enters active state infrequently rather than waking every few seconds.
- Use OS-managed deferrable schedulers (WorkManager, BGTaskScheduler) instead of long-running wake locks.
- Enforce HTTP/2 or HTTP/3, Brotli/gzip compression, ETag caching, and binary/delta payloads.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Telemetry & Profiling Data** | Android Vitals wake-lock/stuck-background metrics or Xcode Energy logs. |
| **Network Traffic Profile** | API polling frequency, payload sizes, image/video prefetching, and WebSocket usage. |
| **Background Features** | Sync jobs, push handlers, location updates, or BLE scanning. |
| **Target Budgets** | Max daily background battery % and MB/hour cellular usage. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Cellular radio tail energy lasts 5-15 seconds after each packet; batching 10 requests into 1 cuts radio tail energy by ~90%.
- Every WakeLock.acquire() must specify a timeout (e.g., acquire(60_000L)) and pair with a guaranteed release.
- Respect ConnectivityManager.isActiveNetworkMetered and NWPath.isExpensive before prefetching media.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Firing individual analytics HTTP requests on every button tap or scroll event.
- [!] Leaving a 60fps animation ticker or GPS listener running when the app is backgrounded.
- [!] Retrying failed network requests in a tight loop without exponential backoff when offline.

### Verification Checklist
- [ ] Energy and network profiler baseline vs optimized comparison.
- [ ] Batched analytics/telemetry uploader and ETag/compression configuration.
- [ ] Metered-network-aware prefetching and Doze/Low-Power-Mode test results.
- [ ] Audit confirming bounded timeouts on all wake locks and background tasks.
