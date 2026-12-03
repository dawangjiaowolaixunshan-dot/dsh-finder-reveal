window.__ModuleLoader__.load({
  id: "dsh-finder-reveal",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const name = "dsh-finder-reveal";
    const inject = ["slots"];

    const STYLE_ID = "dsh-finder-reveal-style";
    const MENU_ID = "dsh-finder-reveal-menu";
    const TOAST_ID = "dsh-finder-reveal-toast";
    const MODAL_ID = "dsh-finder-reveal-preview-modal";
    const DOCK_ID = "dsh-finder-reveal-dock";
    const RADAR_DRAWER_ID = "dsh-finder-reveal-radar-drawer";
    const AUTO_COMPACT_KEY = "dfr_auto_compact_v1";
    const COLLAPSED_KEY = "dfr_dock_collapsed_v1";

    const WEB_EXT_RE = /\.(?:html?|xhtml|svg)$/i;
    const VIDEO_EXT_RE = /\.(?:mp4|m4v|mov|webm|mkv)$/i;
    const AUDIO_EXT_RE = /\.(?:mp3|wav|m4a|aac|ogg|flac)$/i;

    const CSS = `
#${MENU_ID} {
  position: fixed;
  z-index: 2147483647;
  min-width: 204px;
  max-width: 340px;
  padding: 5px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-elevated, var(--bg-elevated, rgba(28, 28, 32, 0.94)));
  color: var(--dsw-alias-text-primary, var(--text-primary, #f4f4f5));
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.28));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28), 0 2px 8px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 13px;
  line-height: 1.35;
  user-select: none;
}
#${MENU_ID} .dfr-path {
  padding: 4px 10px 6px;
  font-size: 11px;
  opacity: 0.65;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border-bottom: 1px solid rgba(127, 127, 127, 0.18);
  margin-bottom: 4px;
}
#${MENU_ID} button.dfr-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  padding: 7px 10px;
  border-radius: 6px;
  cursor: pointer;
  font: inherit;
}
#${MENU_ID} button.dfr-item:hover {
  background: var(--dsw-alias-bg-hover, rgba(127, 127, 127, 0.18));
}
#${TOAST_ID} {
  position: fixed;
  right: 18px;
  bottom: 58px;
  z-index: 2147483647;
  padding: 8px 14px;
  border-radius: 8px;
  background: rgba(24, 24, 28, 0.94);
  color: #fff;
  font-size: 12.5px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
  pointer-events: none;
  transition: opacity 0.2s ease;
}
#${MODAL_ID} {
  position: fixed;
  inset: 0;
  z-index: 2147483646;
  background: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
#${MODAL_ID} .dfr-modal-box {
  width: min(1200px, 94vw);
  height: min(860px, 90vh);
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-elevated, #1c1c20);
  border: 1px solid rgba(127, 127, 127, 0.32);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
}
#${MODAL_ID} .dfr-modal-box--audio {
  width: min(560px, 92vw);
  height: auto;
}
#${MODAL_ID} .dfr-modal-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(127, 127, 127, 0.22);
  color: var(--dsw-alias-text-primary, #f4f4f5);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 13px;
}
#${MODAL_ID} .dfr-modal-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
#${MODAL_ID} .dfr-modal-btn {
  border: 1px solid rgba(127, 127, 127, 0.28);
  background: rgba(127, 127, 127, 0.14);
  color: inherit;
  border-radius: 7px;
  padding: 5px 10px;
  font-size: 12px;
  cursor: pointer;
}
#${MODAL_ID} .dfr-modal-btn:hover {
  background: rgba(127, 127, 127, 0.26);
}
#${MODAL_ID} iframe {
  flex: 1;
  width: 100%;
  border: 0;
  background: #fff;
}
#${MODAL_ID} .dfr-media-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #0d0d10;
  padding: 16px;
  min-height: 160px;
}
#${MODAL_ID} video {
  max-width: 100%;
  max-height: 100%;
  border-radius: 8px;
  outline: none;
}
#${MODAL_ID} audio {
  width: 100%;
  outline: none;
}
.dfr-dock {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: 6px;
  flex-shrink: 1;
  min-width: 0;
  max-width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 11.5px;
  color: var(--dsw-alias-text-secondary, rgba(160, 160, 172, 0.92));
}
.dfr-dock-group {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 3px;
  padding: 2px 4px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-secondary, rgba(127, 127, 127, 0.1));
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  overflow: hidden;
}
.dfr-dock button.dfr-pill {
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 11px;
  line-height: 1.3;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  white-space: nowrap;
}
.dfr-dock button.dfr-pill:hover {
  background: var(--dsw-alias-bg-hover, rgba(127, 127, 127, 0.18));
  color: var(--dsw-alias-text-primary, inherit);
}
.dfr-dock button.dfr-pill--warn {
  background: rgba(245, 158, 11, 0.18);
  border-color: rgba(245, 158, 11, 0.6);
  color: #f59e0b;
  font-weight: 600;
}
.dfr-dock button.dfr-pill--danger {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(239, 68, 68, 0.65);
  color: #ef4444;
  font-weight: 700;
}
.dfr-dock button.dfr-pill--on {
  background: rgba(48, 209, 88, 0.15);
  border-color: rgba(48, 209, 88, 0.45);
  color: #22c55e;
}
.dfr-dock button.dfr-pill--toggle {
  padding: 2px 6px;
  opacity: 0.72;
}
.dfr-dock button.dfr-pill--toggle:hover {
  opacity: 1;
}
/* 表格自适应折行，彻底告别横向滚动 */
table[data-dfr-table="1"] {
  width: 100% !important;
  max-width: 100% !important;
  table-layout: auto !important;
  border-collapse: collapse;
}
table[data-dfr-table="1"] th,
table[data-dfr-table="1"] td {
  white-space: normal !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
  min-width: 0 !important;
  vertical-align: top;
}
table[data-dfr-table="1"] code {
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
}
.dfr-table-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  margin: 4px 0 4px;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 11px;
}
.dfr-table-bar button {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.28));
  background: var(--dsw-alias-bg-secondary, rgba(127, 127, 127, 0.1));
  color: var(--dsw-alias-text-secondary, inherit);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 11px;
  cursor: pointer;
}
.dfr-table-bar button:hover {
  background: var(--dsw-alias-bg-hover, rgba(127, 127, 127, 0.22));
  color: var(--dsw-alias-text-primary, inherit);
}
.dfr-table-cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 4px 0 10px;
}
.dfr-table-card {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  background: var(--dsw-alias-bg-secondary, rgba(127, 127, 127, 0.06));
  border-radius: 10px;
  padding: 9px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dfr-table-card-head {
  font-weight: 600;
  font-size: 13px;
  line-height: 1.45;
  padding-bottom: 5px;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.18));
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dfr-table-card-row {
  display: grid;
  grid-template-columns: minmax(72px, 28%) 1fr;
  gap: 4px 10px;
  align-items: baseline;
  font-size: 12.5px;
  line-height: 1.5;
}
.dfr-table-card-key {
  color: var(--dsw-alias-text-secondary, rgba(150, 150, 165, 0.92));
  font-weight: 500;
  font-size: 11.5px;
  overflow-wrap: anywhere;
}
.dfr-table-card-val {
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dfr-table-card-val code,
.dfr-table-card-head code {
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
}
#${MODAL_ID} .dfr-table-modal-body {
  flex: 1;
  overflow: auto;
  padding: 16px 20px;
  background: var(--dsw-alias-bg-primary, #18181b);
  color: var(--dsw-alias-text-primary, #f4f4f5);
}
#${MODAL_ID} .dfr-table-modal-body table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
#${MODAL_ID} .dfr-table-modal-body th,
#${MODAL_ID} .dfr-table-modal-body td {
  border: 1px solid rgba(127, 127, 127, 0.25);
  padding: 8px 10px;
  text-align: left;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: top;
}
#${MODAL_ID} .dfr-table-modal-body th {
  background: rgba(127, 127, 127, 0.14);
  font-weight: 600;
}
#${RADAR_DRAWER_ID} {
  position: fixed;
  top: 0;
  right: 0;
  width: min(420px, 92vw);
  height: 100vh;
  z-index: 2147483644;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-base, var(--dsw-alias-bg-layer-1, #ffffff));
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  border-left: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  box-shadow: var(--dsw-elevation-panel, -8px 0 28px rgba(0, 0, 0, 0.14));
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif);
}
#${RADAR_DRAWER_ID} .dfr-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.14));
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, inherit);
}
#${RADAR_DRAWER_ID} .dfr-drawer-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.dfr-live-root {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  box-sizing: border-box;
  overflow-y: auto;
  background: transparent;
  color: var(--dsw-alias-label-primary, var(--text-primary, inherit));
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif);
  font-size: 12.5px;
  line-height: 1.45;
}
.dfr-live-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)));
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.18));
}
.dfr-live-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.dfr-live-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, inherit);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dfr-live-sub {
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.8));
}
.dfr-live-select {
  flex: 1 1 auto;
  min-width: 0;
  max-width: 100%;
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, transparent));
  color: var(--dsw-alias-label-primary, inherit);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  cursor: pointer;
  outline: none;
}
.dfr-live-select:focus {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.dfr-live-icon-btn {
  flex: none;
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  background: transparent;
  color: var(--dsw-alias-label-secondary, inherit);
  border-radius: 8px;
  padding: 4px 9px;
  font-size: 11.5px;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.dfr-live-icon-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-primary, inherit);
}
.dfr-live-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 500;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08));
  color: var(--dsw-alias-label-secondary, inherit);
}
.dfr-live-badge--active {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 10%, transparent);
}
.dfr-live-badge--error {
  color: var(--dsw-alias-state-error-primary, #dc2626);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #dc2626) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #dc2626) 10%, transparent);
}
.dfr-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex: none;
  background: var(--dsw-alias-label-tertiary, #9ca3af);
}
.dfr-live-dot--active {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  animation: dfrPulse 1.4s ease-in-out infinite;
}
.dfr-live-dot--done {
  background: var(--dsw-alias-state-success-primary, #16a34a);
}
.dfr-live-dot--error {
  background: var(--dsw-alias-state-error-primary, #dc2626);
}
.dfr-live-dot--warn {
  background: var(--dsw-alias-state-warn-primary, #d97706);
}
@keyframes dfrPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.42; transform: scale(0.82); }
}
.dfr-live-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.dfr-live-metric {
  padding: 7px 9px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dfr-live-metric-val {
  font-size: 14px;
  font-weight: 600;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-label-primary, inherit);
}
.dfr-live-metric-label {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.8));
}
.dfr-live-stream-box {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, inherit);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.dfr-live-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-secondary, inherit);
}
.dfr-live-bar-track {
  width: 100%;
  height: 5px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.18));
}
.dfr-live-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  transition: width 0.25s ease;
}
.dfr-live-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.dfr-live-todo {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: 12px;
  color: var(--dsw-alias-label-primary, inherit);
}
.dfr-live-todo--done {
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.78));
  text-decoration: line-through;
}
.dfr-live-step {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.04));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.1));
  min-width: 0;
}
.dfr-live-step-tag {
  flex: none;
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 500;
  background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-secondary, inherit);
}
.dfr-live-step-detail {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11.5px;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-label-primary, inherit);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dfr-live-step-time {
  flex: none;
  font-size: 11px;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.75));
}
.dfr-live-step-link {
  flex: none;
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  background: transparent;
  color: var(--dsw-alias-label-secondary, inherit);
  border-radius: 5px;
  padding: 1px 6px;
  font-size: 10.5px;
  cursor: pointer;
}
.dfr-live-step-link:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.14));
  color: var(--dsw-alias-label-primary, inherit);
}
.dfr-live-empty {
  padding: 20px 10px;
  text-align: center;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.8));
}
`;

    const ABS_PATH_RE = /(?:file:\/\/\/[^\s"'<>`)\]]+|(?:\/Users|\/Volumes|\/Applications|\/tmp|\/private\/tmp|\/opt|\/var|~)\/[^\s"'<>`)\],;，。；]+)/;

    function getApiOrigin() {
      try {
        const boot = window.__DSH_BOOT__;
        if (boot && typeof boot.apiOrigin === "string" && boot.apiOrigin) return boot.apiOrigin.replace(/\/$/, "");
        if (boot && typeof boot.origin === "string" && boot.origin) return boot.origin.replace(/\/$/, "");
      } catch {}
      return window.location.origin;
    }

    function cleanCandidatePath(raw) {
      if (!raw || typeof raw !== "string") return null;
      let s = raw.trim();
      if (!s) return null;

      if (s.includes("path=")) {
        try {
          const u = new URL(s, window.location.origin);
          const qPath = u.searchParams.get("path");
          if (qPath) s = qPath;
        } catch {}
      }

      if (/^file:\/\//i.test(s)) {
        s = s.split(/[?#]/)[0];
        try {
          s = decodeURIComponent(s.replace(/^file:\/\//i, ""));
        } catch {
          s = s.replace(/^file:\/\//i, "");
        }
      } else {
        s = s.split(/[?#]/)[0];
        try {
          if (/%[0-9A-Fa-f]{2}/.test(s)) s = decodeURIComponent(s);
        } catch {}
      }

      s = s.replace(/:(\d+)(?:[-–:]\d+)*$/, "").trim();
      if (s.startsWith("/") || s.startsWith("~/")) {
        return s;
      }
      return null;
    }

    function extractPathFromTarget(target) {
      const selected = window.getSelection?.()?.toString?.()?.trim();
      if (selected) {
        const m = ABS_PATH_RE.exec(selected);
        if (m) {
          const p = cleanCandidatePath(m[0]);
          if (p) return p;
        }
      }

      let el = target instanceof Element ? target : target?.parentElement;
      for (let depth = 0; el && depth < 10; depth++, el = el.parentElement) {
        const attrs = [
          el.getAttribute?.("data-path"),
          el.getAttribute?.("data-file-path"),
          el.getAttribute?.("data-filepath"),
          el.getAttribute?.("data-full-path"),
          el.getAttribute?.("data-abs-path"),
          el.getAttribute?.("href"),
          el.getAttribute?.("src"),
          el.getAttribute?.("title"),
          el.getAttribute?.("aria-label"),
        ];
        for (const val of attrs) {
          if (!val) continue;
          if (/^file:\/\//i.test(val) || val.includes("path=") || val.startsWith("/") || val.startsWith("~/")) {
            const p = cleanCandidatePath(val);
            if (p) return p;
          }
          const m = ABS_PATH_RE.exec(val);
          if (m) {
            const p = cleanCandidatePath(m[0]);
            if (p) return p;
          }
        }

        if (depth <= 2) {
          const media = el.querySelector?.("img[src], video[src], source[src]");
          const mediaSrc = media?.getAttribute?.("src");
          if (mediaSrc) {
            const p = cleanCandidatePath(mediaSrc);
            if (p) return p;
          }
        }

        const tag = el.tagName?.toUpperCase();
        if (tag === "A" || tag === "CODE" || tag === "SPAN" || tag === "BUTTON" || tag === "DIV" || tag === "LI") {
          const text = (el.textContent || "").trim();
          if (text.length > 0 && text.length <= 400) {
            const m = ABS_PATH_RE.exec(text);
            if (m) {
              const p = cleanCandidatePath(m[0]);
              if (p) return p;
            }
          }
        }
      }
      return null;
    }

    function showToast(message) {
      let el = document.getElementById(TOAST_ID);
      if (!el) {
        el = document.createElement("div");
        el.id = TOAST_ID;
        document.body.appendChild(el);
      }
      el.textContent = message;
      el.style.opacity = "1";
      clearTimeout(el._timer);
      el._timer = setTimeout(() => {
        if (el) el.style.opacity = "0";
      }, 2400);
    }

    async function openPath(filePath, reveal) {
      const url = `${getApiOrigin()}/plugins/finder-reveal/open?path=${encodeURIComponent(filePath)}&reveal=${reveal ? "1" : "0"}`;
      try {
        const res = await fetch(url, { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          showToast(data.error || `操作失败（HTTP ${res.status}）`);
          return;
        }
        if (data.fallbackParent) {
          showToast("原文件已移动，已在 Finder 打开所在目录");
        }
      } catch (err) {
        showToast(`无法打开：${String(err)}`);
      }
    }

    async function zipPath(filePath) {
      showToast("正在打包 ZIP…");
      const url = `${getApiOrigin()}/plugins/finder-reveal/zip?path=${encodeURIComponent(filePath)}`;
      try {
        const res = await fetch(url, { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          showToast(data.error || `打包失败（HTTP ${res.status}）`);
          return;
        }
        showToast("已打包并在 Finder 中显示");
      } catch (err) {
        showToast(`打包失败：${String(err)}`);
      }
    }

    function isVisibleInput(el) {
      if (!el || el.disabled || el.readOnly) return false;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const style = window.getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden" && style.pointerEvents !== "none";
    }

    function findComposerInput() {
      const selectors = [
        "[data-composer-input]",
        'textarea[data-testid*="composer"]',
        "[data-composer] textarea",
        '[data-composer] [role="textbox"][contenteditable="true"]',
        '[role="textbox"][contenteditable="true"]',
        '[contenteditable="true"]',
        "textarea",
      ];
      for (const sel of selectors) {
        const nodes = Array.from(document.querySelectorAll(sel)).filter(isVisibleInput);
        if (nodes.length > 0) {
          nodes.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
          return nodes[0];
        }
      }
      return null;
    }

    function triggerComposerSubmit(inputEl) {
      const scope =
        inputEl.closest('form, [data-composer], [class*="composer"], [class*="Composer"]') ??
        inputEl.parentElement?.parentElement ??
        document;
      const sendBtns = Array.from(scope.querySelectorAll("button")).filter((btn) => {
        if (!isVisibleInput(btn) || btn.disabled) return false;
        if (btn.type === "submit") return true;
        const hint = `${btn.getAttribute("aria-label") ?? ""} ${btn.getAttribute("title") ?? ""} ${btn.getAttribute("data-testid") ?? ""} ${btn.textContent ?? ""}`.toLowerCase();
        return /(?:^|\b)(send|submit|发送|提交)(?:\b|$)/.test(hint) && !/(cancel|stop|停止|取消)/.test(hint);
      });
      if (sendBtns.length > 0) {
        sendBtns[sendBtns.length - 1].click();
        return true;
      }
      inputEl.focus();
      const evInit = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
      inputEl.dispatchEvent(new KeyboardEvent("keydown", evInit));
      inputEl.dispatchEvent(new KeyboardEvent("keypress", evInit));
      inputEl.dispatchEvent(new KeyboardEvent("keyup", evInit));
      return true;
    }

    /** Write into DSH's chat composer (supports both contenteditable rich editors and React 18 textareas). */
    function sendToComposer(text, { autoSubmit = false } = {}) {
      const inputEl = findComposerInput();
      if (!inputEl) {
        showToast("未找到底部聊天输入框");
        return false;
      }
      inputEl.focus();

      if (inputEl instanceof HTMLTextAreaElement || inputEl instanceof HTMLInputElement) {
        const proto = inputEl instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        const lastValue = inputEl.value ?? "";
        const tracker = inputEl._valueTracker;
        if (tracker && typeof tracker.setValue === "function") tracker.setValue(lastValue);
        if (setter) setter.call(inputEl, text);
        else inputEl.value = text;
        inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
        inputEl.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        let inserted = false;
        try {
          const sel = window.getSelection?.();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(inputEl);
            sel.removeAllRanges();
            sel.addRange(range);
          }
          inserted = document.execCommand("insertText", false, text);
        } catch {}
        if (!inserted) {
          inputEl.textContent = text;
          inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
        }
      }

      if (autoSubmit) {
        requestAnimationFrame(() => setTimeout(() => triggerComposerSubmit(inputEl), 80));
      }
      return true;
    }

    /** Detect current context usage percentage from DSH's bottom status strip. */
    function readContextPercent() {
      const nodes = document.querySelectorAll("span, div, button");
      for (const el of nodes) {
        if (el.children.length > 1) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight - 90 || rect.width === 0) continue;
        const txt = (el.textContent || "").trim();
        const m = /^(\d{1,3})%$/.exec(txt);
        if (m) {
          const v = Number.parseInt(m[1], 10);
          if (v >= 0 && v <= 100) return v;
        }
      }
      return null;
    }

    function isConversationBusy() {
      return Boolean(
        document.querySelector('button[aria-label*="停止"], button[aria-label*="Stop"], button[title*="停止"]'),
      );
    }

    function dismissMenu() {
      document.getElementById(MENU_ID)?.remove();
    }

    function dismissPreviewModal() {
      document.getElementById(MODAL_ID)?.remove();
    }

    function previewKindOf(filePath) {
      if (WEB_EXT_RE.test(filePath)) return "web";
      if (VIDEO_EXT_RE.test(filePath)) return "video";
      if (AUDIO_EXT_RE.test(filePath)) return "audio";
      return null;
    }

    function showPreviewModal(filePath) {
      const kind = previewKindOf(filePath);
      if (!kind) return;
      dismissMenu();
      dismissPreviewModal();

      const overlay = document.createElement("div");
      overlay.id = MODAL_ID;
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) dismissPreviewModal();
      });

      const box = document.createElement("div");
      box.className = kind === "audio" ? "dfr-modal-box dfr-modal-box--audio" : "dfr-modal-box";

      const bar = document.createElement("div");
      bar.className = "dfr-modal-bar";

      const title = document.createElement("div");
      title.className = "dfr-modal-title";
      title.title = filePath;
      const baseName = filePath.split("/").filter(Boolean).pop() || filePath;
      const icon = kind === "web" ? "🌐" : kind === "video" ? "🎬" : "🎵";
      title.textContent = `${icon} ${baseName}`;

      const mkBtn = (label, onClick) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dfr-modal-btn";
        b.textContent = label;
        b.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          onClick();
        });
        return b;
      };

      const viewUrl = `${getApiOrigin()}/plugins/finder-reveal/view?path=${encodeURIComponent(filePath)}`;
      bar.appendChild(title);

      let mediaEl = null;
      if (kind === "video" || kind === "audio") {
        const speeds = [0.75, 1, 1.25, 1.5, 2];
        let speedIdx = 1;
        const speedBtn = mkBtn("1.0x", () => {
          speedIdx = (speedIdx + 1) % speeds.length;
          if (mediaEl) mediaEl.playbackRate = speeds[speedIdx];
          speedBtn.textContent = `${speeds[speedIdx]}x`;
        });
        bar.appendChild(speedBtn);
      }

      bar.appendChild(mkBtn(kind === "web" ? "↗️ 浏览器打开" : "↗️ 默认应用打开", () => void openPath(filePath, false)));
      bar.appendChild(mkBtn("📂 在 Finder 中显示", () => void openPath(filePath, true)));
      bar.appendChild(mkBtn("✕ 关闭", dismissPreviewModal));
      box.appendChild(bar);

      if (kind === "web") {
        const iframe = document.createElement("iframe");
        iframe.src = viewUrl;
        iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-modals");
        box.appendChild(iframe);
      } else {
        const stage = document.createElement("div");
        stage.className = "dfr-media-stage";
        mediaEl = document.createElement(kind === "video" ? "video" : "audio");
        mediaEl.src = viewUrl;
        mediaEl.controls = true;
        mediaEl.autoplay = true;
        mediaEl.playsInline = true;
        stage.appendChild(mediaEl);
        box.appendChild(stage);
      }

      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    function showContextMenu(x, y, filePath) {
      dismissMenu();
      const menu = document.createElement("div");
      menu.id = MENU_ID;

      const header = document.createElement("div");
      header.className = "dfr-path";
      header.title = filePath;
      header.textContent = filePath;
      menu.appendChild(header);

      const kind = previewKindOf(filePath);
      const items = [
        ...(kind
          ? [
              {
                label: kind === "web" ? "🌐 直接预览网页 / 矢量图" : "▶️ 直接内置播放",
                action: () => showPreviewModal(filePath),
              },
            ]
          : []),
        {
          label: "📂 在 Finder 中显示",
          action: () => void openPath(filePath, true),
        },
        {
          label: "↗️ 用默认应用打开",
          action: () => void openPath(filePath, false),
        },
        {
          label: "🗜️ 打包为 ZIP（方便转发）",
          action: () => void zipPath(filePath),
        },
        {
          label: "📋 复制完整路径",
          action: async () => {
            try {
              await navigator.clipboard.writeText(filePath);
              showToast("已复制路径");
            } catch {
              showToast("复制失败");
            }
          },
        },
      ];

      for (const item of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dfr-item";
        btn.textContent = item.label;
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          dismissMenu();
          item.action();
        });
        menu.appendChild(btn);
      }

      document.body.appendChild(menu);
      const rect = menu.getBoundingClientRect();
      const left = Math.min(x, Math.max(8, window.innerWidth - rect.width - 8));
      const top = Math.min(y, Math.max(8, window.innerHeight - rect.height - 8));
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
    }

    function showTableModal(tableEl) {
      dismissMenu();
      dismissPreviewModal();

      const overlay = document.createElement("div");
      overlay.id = MODAL_ID;
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) dismissPreviewModal();
      });

      const box = document.createElement("div");
      box.className = "dfr-modal-box";

      const bar = document.createElement("div");
      bar.className = "dfr-modal-bar";
      const title = document.createElement("div");
      title.className = "dfr-modal-title";
      title.textContent = "📊 表格全屏宽看";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "dfr-modal-btn";
      closeBtn.textContent = "✕ 关闭";
      closeBtn.addEventListener("click", dismissPreviewModal);
      bar.appendChild(title);
      bar.appendChild(closeBtn);
      box.appendChild(bar);

      const body = document.createElement("div");
      body.className = "dfr-table-modal-body";
      const clone = tableEl.cloneNode(true);
      clone.removeAttribute("data-dfr-table");
      clone.style.display = "";
      body.appendChild(clone);
      box.appendChild(body);

      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    function buildCardsFromTable(tableEl) {
      const wrap = document.createElement("div");
      wrap.className = "dfr-table-cards";

      const headerCells = Array.from(tableEl.querySelectorAll("thead tr:first-child th, thead tr:first-child td"));
      let bodyRows = Array.from(tableEl.querySelectorAll("tbody tr"));
      let headers = headerCells.map((el) => (el.textContent || "").trim());
      if (headers.length === 0) {
        const allRows = Array.from(tableEl.querySelectorAll("tr"));
        if (allRows.length > 0) {
          headers = Array.from(allRows[0].children).map((el) => (el.textContent || "").trim());
          bodyRows = allRows.slice(1);
        }
      }

      for (const tr of bodyRows) {
        const cells = Array.from(tr.children);
        if (cells.length === 0) continue;
        const card = document.createElement("div");
        card.className = "dfr-table-card";

        const head = document.createElement("div");
        head.className = "dfr-table-card-head";
        head.innerHTML = cells[0].innerHTML;
        card.appendChild(head);

        for (let i = 1; i < cells.length; i++) {
          const valHtml = cells[i].innerHTML.trim();
          if (!valHtml) continue;
          const row = document.createElement("div");
          row.className = "dfr-table-card-row";

          const key = document.createElement("div");
          key.className = "dfr-table-card-key";
          key.textContent = headers[i] || `列 ${i + 1}`;

          const val = document.createElement("div");
          val.className = "dfr-table-card-val";
          val.innerHTML = valHtml;

          row.appendChild(key);
          row.appendChild(val);
          card.appendChild(row);
        }
        wrap.appendChild(card);
      }
      return wrap;
    }

    function enhanceMarkdownTables() {
      const tables = document.querySelectorAll("table");
      for (const table of tables) {
        if (table.closest(`#${MODAL_ID}`)) continue;
        const firstRow = table.querySelector("thead tr, tr");
        if (!firstRow) continue;
        const colCount = firstRow.children.length;
        const rowCount = table.querySelectorAll("tr").length;
        if (colCount < 2 || rowCount < 2) continue;

        table.setAttribute("data-dfr-table", "1");
        const scrollWrap = table.parentElement;
        if (scrollWrap && scrollWrap.tagName === "DIV" && scrollWrap.children.length === 1) {
          scrollWrap.style.overflowX = "visible";
        }

        if (colCount < 4) continue;

        const sig = `${colCount}x${rowCount}:${(table.textContent || "").length}`;
        const prevSig = table.getAttribute("data-dfr-sig");
        if (prevSig === sig) continue;
        table.setAttribute("data-dfr-sig", sig);

        const host = scrollWrap && scrollWrap.tagName === "DIV" && scrollWrap.children.length === 1 ? scrollWrap : table;
        const parent = host.parentElement;
        if (!parent) continue;

        const existingBar = host.previousElementSibling?.classList?.contains("dfr-table-bar")
          ? host.previousElementSibling
          : null;
        const existingCards = host.nextElementSibling?.classList?.contains("dfr-table-cards")
          ? host.nextElementSibling
          : null;
        const preferredMode = table.getAttribute("data-dfr-mode") || "cards";

        const cards = buildCardsFromTable(table);
        if (existingCards) existingCards.replaceWith(cards);
        else host.insertAdjacentElement("afterend", cards);

        const applyMode = (mode, toggleBtn) => {
          table.setAttribute("data-dfr-mode", mode);
          const liveCards = host.nextElementSibling?.classList?.contains("dfr-table-cards")
            ? host.nextElementSibling
            : null;
          if (mode === "cards") {
            host.style.display = "none";
            if (liveCards) liveCards.style.display = "flex";
            if (toggleBtn) toggleBtn.textContent = "切回横表";
          } else {
            host.style.display = "";
            if (liveCards) liveCards.style.display = "none";
            if (toggleBtn) toggleBtn.textContent = "卡片视图";
          }
        };

        let toggleBtn = existingBar?.querySelector("button[data-dfr-toggle]");
        if (!existingBar) {
          const bar = document.createElement("div");
          bar.className = "dfr-table-bar";

          toggleBtn = document.createElement("button");
          toggleBtn.type = "button";
          toggleBtn.setAttribute("data-dfr-toggle", "1");
          toggleBtn.addEventListener("click", () => {
            const cur = table.getAttribute("data-dfr-mode") || "cards";
            applyMode(cur === "cards" ? "table" : "cards", toggleBtn);
          });

          const zoomBtn = document.createElement("button");
          zoomBtn.type = "button";
          zoomBtn.textContent = "全屏宽看";
          zoomBtn.addEventListener("click", () => showTableModal(table));

          bar.appendChild(toggleBtn);
          bar.appendChild(zoomBtn);
          host.insertAdjacentElement("beforebegin", bar);
        }

        applyMode(preferredMode, toggleBtn);
      }
    }

    function createQuickDockComponent() {
      let ReactMod = null;
      try {
        ReactMod = require("react");
      } catch {
        return null;
      }
      const h = ReactMod?.createElement;
      const useState = ReactMod?.useState;
      const useEffect = ReactMod?.useEffect;
      const useRef = ReactMod?.useRef;
      if (typeof h !== "function" || typeof useState !== "function" || typeof useEffect !== "function") {
        return null;
      }

      return function QuickCompactDock() {
        const [autoCompact, setAutoCompact] = useState(() => {
          try {
            return localStorage.getItem(AUTO_COMPACT_KEY) !== "0";
          } catch {
            return true;
          }
        });
        const [collapsed, setCollapsed] = useState(() => {
          try {
            return localStorage.getItem(COLLAPSED_KEY) === "1";
          } catch {
            return false;
          }
        });
        const [pct, setPct] = useState(null);
        const lastAutoRef = useRef(0);
        const autoRef = useRef(autoCompact);
        autoRef.current = autoCompact;

        useEffect(() => {
          const tick = () => {
            const nextPct = readContextPercent();
            setPct(nextPct);
            if (nextPct !== null && nextPct >= 85 && autoRef.current && !isConversationBusy()) {
              const now = Date.now();
              if (now - lastAutoRef.current > 90_000) {
                lastAutoRef.current = now;
                if (sendToComposer("/acompact", { autoSubmit: true })) {
                  showToast(`上下文已达 ${nextPct}%，已自动触发 /acompact 压缩`);
                }
              }
            }
          };
          tick();
          const timer = setInterval(tick, 2500);
          return () => clearInterval(timer);
        }, []);

        const onCompactClick = () => {
          if (isConversationBusy()) {
            showToast("当前正在回复中，稍等片刻再压缩");
            return;
          }
          if (sendToComposer("/acompact", { autoSubmit: true })) {
            showToast("已发送 /acompact 压缩上下文");
          }
        };

        const onToggleAuto = () => {
          const next = !autoCompact;
          setAutoCompact(next);
          try {
            localStorage.setItem(AUTO_COMPACT_KEY, next ? "1" : "0");
          } catch {}
          showToast(next ? "已开启 ≥85% 自动压缩" : "已关闭自动压缩");
        };

        const onToggleCollapsed = () => {
          const next = !collapsed;
          setCollapsed(next);
          try {
            localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
          } catch {}
        };

        let compactClass = "dfr-pill";
        let compactLabel = "⚡ 压缩";
        if (pct !== null && pct >= 85) {
          compactClass = "dfr-pill dfr-pill--danger";
          compactLabel = `⚡ 立即压缩 ${pct}%`;
        } else if (pct !== null && pct >= 75) {
          compactClass = "dfr-pill dfr-pill--warn";
          compactLabel = `⚡ 建议压缩 ${pct}%`;
        }

        const quickBtn = (label, cmd, autoSubmit, key) =>
          h(
            "button",
            {
              key,
              type: "button",
              className: "dfr-pill",
              onClick: () => sendToComposer(cmd, { autoSubmit }),
            },
            label,
          );

        return h(
          "div",
          { id: DOCK_ID, className: "dfr-dock" },
          h(
            "div",
            { className: "dfr-dock-group" },
            h(
              "button",
              {
                key: "compact",
                type: "button",
                className: compactClass,
                title: "一键发送 /acompact 压缩上下文",
                onClick: onCompactClick,
              },
              compactLabel,
            ),
            !collapsed &&
              h(
                "button",
                {
                  key: "auto",
                  type: "button",
                  className: autoCompact ? "dfr-pill dfr-pill--on" : "dfr-pill",
                  title: "上下文 ≥85% 且空闲时自动发送 /acompact",
                  onClick: onToggleAuto,
                },
                autoCompact ? "自动压缩:开" : "自动压缩:关",
              ),
            !collapsed && quickBtn("计划", "/plan ", false, "plan"),
            !collapsed && quickBtn("目标", "/goal ", false, "goal"),
            !collapsed && quickBtn("文档", "/md", true, "md"),
            h(
              "button",
              {
                key: "radar",
                type: "button",
                className: "dfr-pill",
                title: "一键呼出/收起 DSH 实时施工进度面板",
                onClick: () => toggleTaskRadarDrawer(),
              },
              "实时进度",
            ),
            h(
              "button",
              {
                key: "toggle",
                type: "button",
                className: "dfr-pill dfr-pill--toggle",
                title: collapsed ? "展开快捷指令条" : "收起快捷指令条",
                onClick: onToggleCollapsed,
              },
              collapsed ? "▸" : "▾",
            ),
          ),
        );
      };
    }

    let activeDrawerCleanup = null;

    function formatDurationShort(ms) {
      const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
      if (totalSec < 60) return `${totalSec}s`;
      const m = Math.floor(totalSec / 60);
      const s = totalSec % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function formatStepMs(ms) {
      if (!ms || ms < 0) return "";
      if (ms < 1000) return `${ms}ms`;
      if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
      return formatDurationShort(ms);
    }

    function renderLivePulseIcon(h) {
      return h(
        "svg",
        {
          width: 14,
          height: 14,
          viewBox: "0 0 16 16",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.5,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          style: { display: "block" },
        },
        h("polyline", { points: "1.5 8.5 4.5 8.5 6.2 3.5 9.5 12.5 11.4 8.5 14.5 8.5" }),
      );
    }

    function createDshLiveMonitorComponent() {
      const React = resolveReact();
      if (!React || typeof React.createElement !== "function") return null;
      const { useState, useEffect, useRef, useCallback } = React;
      const h = React.createElement;

      return function DshLiveMonitorPanel(props) {
        const boundSessionId = props?.scope?.sessionId || props?.sessionId || "";
        const visible = props?.visible !== false;
        const [selectedSessionId, setSelectedSessionId] = useState(boundSessionId);
        const [payload, setPayload] = useState(null);
        const [nowTs, setNowTs] = useState(() => Date.now());
        const [connState, setConnState] = useState("connecting");
        const esRef = useRef(null);

        useEffect(() => {
          if (boundSessionId) setSelectedSessionId(boundSessionId);
        }, [boundSessionId]);

        const effectiveSessionId = selectedSessionId || boundSessionId || "";

        const fetchOnce = useCallback(async () => {
          try {
            const q = effectiveSessionId ? `?sessionId=${encodeURIComponent(effectiveSessionId)}` : "";
            const res = await fetch(`${getApiOrigin()}/plugins/finder-reveal/live${q}`, { cache: "no-store" });
            if (!res.ok) return;
            const data = await res.json();
            if (data && data.ok) {
              setPayload(data);
              setConnState("live");
            }
          } catch {
            setConnState("offline");
          }
        }, [effectiveSessionId]);

        useEffect(() => {
          if (!visible) return undefined;
          let closed = false;
          void fetchOnce();

          const q = effectiveSessionId ? `?sessionId=${encodeURIComponent(effectiveSessionId)}` : "";
          const streamUrl = `${getApiOrigin()}/plugins/finder-reveal/live/stream${q}`;
          let es = null;
          try {
            es = new EventSource(streamUrl);
            esRef.current = es;
            es.addEventListener("snapshot", (ev) => {
              if (closed) return;
              try {
                const parsed = JSON.parse(ev.data);
                if (parsed && parsed.ok) {
                  setPayload(parsed);
                  setConnState("live");
                }
              } catch {}
            });
            es.onerror = () => {
              if (!closed) setConnState("reconnecting");
            };
          } catch {
            setConnState("offline");
          }

          return () => {
            closed = true;
            if (es) {
              try {
                es.close();
              } catch {}
            }
            esRef.current = null;
          };
        }, [visible, effectiveSessionId, fetchOnce]);

        const current = payload?.current || null;
        const sessions = Array.isArray(payload?.sessions) ? payload.sessions : [];
        const isActive = current?.status === "running" || current?.status === "streaming";
        const isError = current?.status === "error";

        useEffect(() => {
          if (!visible || !isActive) return undefined;
          const timer = setInterval(() => setNowTs(Date.now()), 1000);
          return () => clearInterval(timer);
        }, [visible, isActive]);

        const elapsedMs =
          isActive && current?.turnStartedAt
            ? Math.max(0, nowTs - current.turnStartedAt)
            : current?.lastEventAt && current?.turnStartedAt && current.lastEventAt >= current.turnStartedAt
              ? current.lastEventAt - current.turnStartedAt
              : 0;

        const todos = Array.isArray(current?.todos) ? current.todos : [];
        const doneTodos = todos.filter((t) => t.status === "done").length;
        const todoPct = todos.length > 0 ? Math.round((doneTodos / todos.length) * 100) : 0;
        const subagents = Array.isArray(current?.subagents) ? current.subagents : [];
        const steps = Array.isArray(current?.steps) ? current.steps : [];

        const dotClass = isActive
          ? "dfr-live-dot dfr-live-dot--active"
          : isError
            ? "dfr-live-dot dfr-live-dot--error"
            : "dfr-live-dot";
        const badgeClass = isActive
          ? "dfr-live-badge dfr-live-badge--active"
          : isError
            ? "dfr-live-badge dfr-live-badge--error"
            : "dfr-live-badge";

        return h(
          "div",
          { className: "dfr-live-root" },
          // Card 1: Session header & live status
          h(
            "div",
            { className: "dfr-live-card" },
            h(
              "div",
              { className: "dfr-live-row" },
              sessions.length > 1
                ? h(
                    "select",
                    {
                      className: "dfr-live-select",
                      value: current?.sessionId || effectiveSessionId,
                      onChange: (e) => setSelectedSessionId(e.target.value),
                      title: "切换查看本机其他活跃 DSH 会话",
                    },
                    sessions.map((s) =>
                      h(
                        "option",
                        { key: s.sessionId, value: s.sessionId },
                        `${s.status === "running" || s.status === "streaming" ? "● " : ""}${s.title}`,
                      ),
                    ),
                  )
                : h("div", { className: "dfr-live-title" }, current?.title || "等待当前 DSH 会话活动"),
              h(
                "button",
                {
                  type: "button",
                  className: "dfr-live-icon-btn",
                  onClick: () => void fetchOnce(),
                  title: "立即同步最新状态",
                },
                "刷新",
              ),
            ),
            h(
              "div",
              { className: "dfr-live-row" },
              h(
                "span",
                { className: badgeClass },
                h("span", { className: dotClass }),
                h("span", null, current?.phaseLabel || (connState === "offline" ? "未连接" : "空闲")),
              ),
              h(
                "span",
                { className: "dfr-live-sub" },
                elapsedMs > 0 ? `本轮 ${formatDurationShort(elapsedMs)}` : connState === "live" ? "实时同步中" : "连接中…",
              ),
            ),
            current &&
              h(
                "div",
                { className: "dfr-live-metrics" },
                h(
                  "div",
                  { className: "dfr-live-metric" },
                  h("span", { className: "dfr-live-metric-val" }, String(current.stats?.totalTools ?? 0)),
                  h("span", { className: "dfr-live-metric-label" }, "工具调用"),
                ),
                h(
                  "div",
                  { className: "dfr-live-metric" },
                  h("span", { className: "dfr-live-metric-val" }, String(current.stats?.editedFiles ?? 0)),
                  h("span", { className: "dfr-live-metric-label" }, "改动文件"),
                ),
                h(
                  "div",
                  { className: "dfr-live-metric" },
                  h("span", { className: "dfr-live-metric-val" }, String(subagents.length)),
                  h("span", { className: "dfr-live-metric-label" }, "子助手"),
                ),
              ),
            isActive &&
              current?.liveText &&
              h("div", { className: "dfr-live-stream-box", title: current.liveText }, current.liveText),
          ),

          // Card 2: Goal & Todos (only shown when present)
          (current?.goal || todos.length > 0) &&
            h(
              "div",
              { className: "dfr-live-card" },
              h(
                "div",
                { className: "dfr-live-sec-head" },
                h("span", null, current?.goal ? `目标 · ${current.goal.title}` : "任务清单"),
                todos.length > 0 && h("span", { className: "dfr-live-sub" }, `${doneTodos}/${todos.length} (${todoPct}%)`),
              ),
              todos.length > 0 &&
                h(
                  "div",
                  { className: "dfr-live-bar-track" },
                  h("div", { className: "dfr-live-bar-fill", style: { width: `${todoPct}%` } }),
                ),
              todos.length > 0 &&
                h(
                  "div",
                  { className: "dfr-live-list" },
                  todos.map((item, idx) => {
                    const tDot =
                      item.status === "done"
                        ? "dfr-live-dot dfr-live-dot--done"
                        : item.status === "in_progress"
                          ? "dfr-live-dot dfr-live-dot--active"
                          : item.status === "failed"
                            ? "dfr-live-dot dfr-live-dot--error"
                            : "dfr-live-dot";
                    return h(
                      "div",
                      {
                        key: `${idx}-${item.title}`,
                        className: item.status === "done" ? "dfr-live-todo dfr-live-todo--done" : "dfr-live-todo",
                      },
                      h("span", { className: tDot, style: { marginTop: "5px" } }),
                      h("span", null, item.title),
                    );
                  }),
                ),
            ),

          // Card 3: Subagents (only shown when present)
          subagents.length > 0 &&
            h(
              "div",
              { className: "dfr-live-card" },
              h(
                "div",
                { className: "dfr-live-sec-head" },
                h("span", null, "子助手线程"),
                h(
                  "span",
                  { className: "dfr-live-sub" },
                  `${subagents.filter((s) => s.activity === "running").length} 运行中`,
                ),
              ),
              h(
                "div",
                { className: "dfr-live-list" },
                subagents.map((sub) =>
                  h(
                    "div",
                    {
                      key: sub.id,
                      className: "dfr-live-step",
                      style: { paddingLeft: `${8 + Math.min(3, Math.max(0, (sub.depth || 1) - 1)) * 12}px` },
                    },
                    h("span", {
                      className: sub.activity === "running" ? "dfr-live-dot dfr-live-dot--active" : "dfr-live-dot dfr-live-dot--done",
                    }),
                    h("span", { className: "dfr-live-step-detail" }, sub.label),
                    h("span", { className: "dfr-live-step-time" }, sub.activity === "running" ? "运行中" : "已结束"),
                  ),
                ),
              ),
            ),

          // Card 4: Live execution timeline
          h(
            "div",
            { className: "dfr-live-card" },
            h(
              "div",
              { className: "dfr-live-sec-head" },
              h("span", null, "执行时间轴"),
              h("span", { className: "dfr-live-sub" }, steps.length > 0 ? `最近 ${steps.length} 步` : "暂无工具记录"),
            ),
            steps.length === 0
              ? h("div", { className: "dfr-live-empty" }, "当前会话开始调用读写文件或执行命令后，这里会实时同步每一步进度。")
              : h(
                  "div",
                  { className: "dfr-live-list" },
                  steps.map((step) => {
                    const sDot =
                      step.status === "running"
                        ? "dfr-live-dot dfr-live-dot--active"
                        : step.status === "error"
                          ? "dfr-live-dot dfr-live-dot--error"
                          : "dfr-live-dot dfr-live-dot--done";
                    return h(
                      "div",
                      { key: step.callId, className: "dfr-live-step", title: `${step.actionLabel}: ${step.detail}` },
                      h("span", { className: sDot }),
                      h("span", { className: "dfr-live-step-tag" }, step.actionLabel),
                      h("span", { className: "dfr-live-step-detail" }, step.detail),
                      step.durationMs > 0 && h("span", { className: "dfr-live-step-time" }, formatStepMs(step.durationMs)),
                      step.filePath &&
                        h(
                          "button",
                          {
                            type: "button",
                            className: "dfr-live-step-link",
                            title: `在访达中定位：${step.filePath}`,
                            onClick: () => void openPath(step.filePath, true),
                          },
                          "定位",
                        ),
                    );
                  }),
                ),
          ),
        );
      };
    }

    function dismissTaskRadarDrawer() {
      if (typeof activeDrawerCleanup === "function") {
        try {
          activeDrawerCleanup();
        } catch {}
        activeDrawerCleanup = null;
      }
      document.getElementById(RADAR_DRAWER_ID)?.remove();
    }

    function renderLiveDrawerDom(container, data) {
      container.textContent = "";
      const root = document.createElement("div");
      root.className = "dfr-live-root";
      const current = data?.current || null;
      const isActive = current?.status === "running" || current?.status === "streaming";
      const isError = current?.status === "error";

      const headCard = document.createElement("div");
      headCard.className = "dfr-live-card";
      const row1 = document.createElement("div");
      row1.className = "dfr-live-row";
      const title = document.createElement("div");
      title.className = "dfr-live-title";
      title.textContent = current?.title || "等待当前 DSH 会话活动";
      row1.appendChild(title);
      headCard.appendChild(row1);

      const row2 = document.createElement("div");
      row2.className = "dfr-live-row";
      const badge = document.createElement("span");
      badge.className = isActive ? "dfr-live-badge dfr-live-badge--active" : isError ? "dfr-live-badge dfr-live-badge--error" : "dfr-live-badge";
      const dot = document.createElement("span");
      dot.className = isActive ? "dfr-live-dot dfr-live-dot--active" : isError ? "dfr-live-dot dfr-live-dot--error" : "dfr-live-dot";
      const lbl = document.createElement("span");
      lbl.textContent = current?.phaseLabel || "空闲";
      badge.appendChild(dot);
      badge.appendChild(lbl);
      row2.appendChild(badge);
      headCard.appendChild(row2);

      if (current?.stats) {
        const metrics = document.createElement("div");
        metrics.className = "dfr-live-metrics";
        for (const [val, nameText] of [
          [current.stats.totalTools ?? 0, "工具调用"],
          [current.stats.editedFiles ?? 0, "改动文件"],
          [(current.subagents || []).length, "子助手"],
        ]) {
          const m = document.createElement("div");
          m.className = "dfr-live-metric";
          const v = document.createElement("span");
          v.className = "dfr-live-metric-val";
          v.textContent = String(val);
          const l = document.createElement("span");
          l.className = "dfr-live-metric-label";
          l.textContent = nameText;
          m.appendChild(v);
          m.appendChild(l);
          metrics.appendChild(m);
        }
        headCard.appendChild(metrics);
      }
      root.appendChild(headCard);

      const stepsCard = document.createElement("div");
      stepsCard.className = "dfr-live-card";
      const secHead = document.createElement("div");
      secHead.className = "dfr-live-sec-head";
      secHead.innerHTML = `<span>执行时间轴</span><span class="dfr-live-sub">${(current?.steps || []).length > 0 ? `最近 ${current.steps.length} 步` : "暂无工具记录"}</span>`;
      stepsCard.appendChild(secHead);

      const list = document.createElement("div");
      list.className = "dfr-live-list";
      const steps = Array.isArray(current?.steps) ? current.steps : [];
      if (steps.length === 0) {
        const empty = document.createElement("div");
        empty.className = "dfr-live-empty";
        empty.textContent = "当前会话开始调用读写文件或执行命令后，这里会实时同步每一步进度。";
        list.appendChild(empty);
      } else {
        for (const step of steps) {
          const item = document.createElement("div");
          item.className = "dfr-live-step";
          const sDot = document.createElement("span");
          sDot.className = step.status === "running" ? "dfr-live-dot dfr-live-dot--active" : step.status === "error" ? "dfr-live-dot dfr-live-dot--error" : "dfr-live-dot dfr-live-dot--done";
          const tag = document.createElement("span");
          tag.className = "dfr-live-step-tag";
          tag.textContent = step.actionLabel;
          const detail = document.createElement("span");
          detail.className = "dfr-live-step-detail";
          detail.textContent = step.detail;
          item.appendChild(sDot);
          item.appendChild(tag);
          item.appendChild(detail);
          if (step.durationMs > 0) {
            const tm = document.createElement("span");
            tm.className = "dfr-live-step-time";
            tm.textContent = formatStepMs(step.durationMs);
            item.appendChild(tm);
          }
          if (step.filePath) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dfr-live-step-link";
            btn.textContent = "定位";
            btn.onclick = () => void openPath(step.filePath, true);
            item.appendChild(btn);
          }
          list.appendChild(item);
        }
      }
      stepsCard.appendChild(list);
      root.appendChild(stepsCard);
      container.appendChild(root);
    }

    function openTaskRadarDrawer() {
      dismissTaskRadarDrawer();
      const drawer = document.createElement("aside");
      drawer.id = RADAR_DRAWER_ID;
      drawer.setAttribute("role", "complementary");
      drawer.setAttribute("aria-label", "DSH 实时进度");

      const head = document.createElement("div");
      head.className = "dfr-drawer-head";
      const title = document.createElement("span");
      title.textContent = "DSH 实时进度";

      const actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.gap = "6px";

      const body = document.createElement("div");
      body.className = "dfr-drawer-body";

      const fetchAndRender = async () => {
        try {
          const res = await fetch(`${getApiOrigin()}/plugins/finder-reveal/live`, { cache: "no-store" });
          const data = await res.json();
          if (data && data.ok) renderLiveDrawerDom(body, data);
        } catch {}
      };

      const reloadBtn = document.createElement("button");
      reloadBtn.type = "button";
      reloadBtn.className = "dfr-live-icon-btn";
      reloadBtn.textContent = "刷新";
      reloadBtn.onclick = () => void fetchAndRender();

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "dfr-live-icon-btn";
      closeBtn.textContent = "收起";
      closeBtn.onclick = dismissTaskRadarDrawer;

      actions.appendChild(reloadBtn);
      actions.appendChild(closeBtn);
      head.appendChild(title);
      head.appendChild(actions);
      drawer.appendChild(head);
      drawer.appendChild(body);
      document.body.appendChild(drawer);

      void fetchAndRender();
      let es = null;
      try {
        es = new EventSource(`${getApiOrigin()}/plugins/finder-reveal/live/stream`);
        es.addEventListener("snapshot", (ev) => {
          try {
            const parsed = JSON.parse(ev.data);
            if (parsed && parsed.ok) renderLiveDrawerDom(body, parsed);
          } catch {}
        });
      } catch {}
      activeDrawerCleanup = () => {
        if (es) {
          try {
            es.close();
          } catch {}
        }
      };
    }

    function toggleTaskRadarDrawer() {
      if (document.getElementById(RADAR_DRAWER_ID)) {
        dismissTaskRadarDrawer();
      } else {
        openTaskRadarDrawer();
      }
    }

    function apply(ctx) {
      if (typeof document === "undefined") return;
      const install = () => {
        if (!document.getElementById(STYLE_ID)) {
          const style = document.createElement("style");
          style.id = STYLE_ID;
          style.textContent = CSS;
          document.head.appendChild(style);
        }

        let disposeDockSlot = null;
        try {
          const QuickCompactDock = createQuickDockComponent();
          if (QuickCompactDock && ctx?.slots && typeof ctx.slots.inject === "function" && typeof ctx.slots.register === "function") {
            disposeDockSlot = ctx.slots.inject("conversation.input.right", () =>
              ctx.slots.register(
                {
                  name: "conversation.input.right",
                  id: "dfr-quick-dock",
                  order: -100,
                },
                QuickCompactDock,
              ),
            );
          }
        } catch (err) {
          console.warn("[dsh-finder-reveal] failed to mount input right slot:", err);
        }

        // Register a native DSH Live Monitor tab in dsh-better-sidebar (optional — safe no-op if absent).
        let disposeRadarSidebarTab = null;
        try {
          const mountRadarTab = (bs) => {
            if (!bs || typeof bs.registerTab !== "function" || disposeRadarSidebarTab) return;
            const React = resolveReact();
            const LivePanel = createDshLiveMonitorComponent();
            if (!React || typeof React.createElement !== "function" || !LivePanel) return;
            const h = React.createElement;
            disposeRadarSidebarTab = bs.registerTab({
              id: "dfr-live-monitor",
              title: "实时进度",
              description: "实时查看当前 DSH 会话的执行状态、待办进度、子助手与工具时间轴",
              icon: () => renderLivePulseIcon(h),
              order: 35,
              single: true,
              component: LivePanel,
            });
          };
          const directBs = ctx?.betterSidebar ?? ctx?.get?.("betterSidebar");
          if (directBs) {
            mountRadarTab(directBs);
          } else if (typeof ctx?.inject === "function") {
            ctx.inject(["betterSidebar"], (sub) => {
              mountRadarTab(sub?.betterSidebar ?? sub?.get?.("betterSidebar"));
            });
          }
        } catch (err) {
          console.warn("[dsh-finder-reveal] failed to register betterSidebar live-monitor tab:", err);
        }

        const onContextMenu = (e) => {
          const filePath = extractPathFromTarget(e.target);
          if (!filePath) return;
          e.preventDefault();
          e.stopPropagation();
          showContextMenu(e.clientX, e.clientY, filePath);
        };

        const onPointerDown = (e) => {
          const menu = document.getElementById(MENU_ID);
          if (menu && !menu.contains(e.target)) dismissMenu();
        };

        const onClick = (e) => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          const anchor = e.target instanceof Element ? e.target.closest("a[href]") : null;
          if (!anchor) return;
          const href = anchor.getAttribute("href") || "";
          const filePath = cleanCandidatePath(href);
          if (!filePath || !previewKindOf(filePath)) return;
          e.preventDefault();
          e.stopPropagation();
          showPreviewModal(filePath);
        };

        const onKeyDown = (e) => {
          if (e.key === "Escape") {
            dismissMenu();
            dismissPreviewModal();
            dismissTaskRadarDrawer();
          }
        };

        let tableTimer = null;
        const scheduleEnhanceTables = () => {
          if (tableTimer) clearTimeout(tableTimer);
          tableTimer = setTimeout(() => {
            tableTimer = null;
            enhanceMarkdownTables();
          }, 180);
        };
        scheduleEnhanceTables();
        const tableObserver = typeof MutationObserver !== "undefined"
          ? new MutationObserver((mutations) => {
              for (const m of mutations) {
                if (m.addedNodes.length > 0 || m.type === "characterData") {
                  scheduleEnhanceTables();
                  break;
                }
              }
            })
          : null;
        if (tableObserver && document.body) {
          tableObserver.observe(document.body, { childList: true, subtree: true });
        }

        document.addEventListener("click", onClick, true);
        document.addEventListener("contextmenu", onContextMenu, true);
        document.addEventListener("pointerdown", onPointerDown, true);
        document.addEventListener("keydown", onKeyDown, true);
        window.addEventListener("blur", dismissMenu);

        return () => {
          dismissMenu();
          dismissPreviewModal();
          dismissTaskRadarDrawer();
          if (tableTimer) clearTimeout(tableTimer);
          if (tableObserver) tableObserver.disconnect();
          try {
            if (typeof disposeDockSlot === "function") disposeDockSlot();
          } catch {}
          try {
            if (typeof disposeRadarSidebarTab === "function") disposeRadarSidebarTab();
          } catch {}
          document.getElementById(DOCK_ID)?.remove();
          document.removeEventListener("click", onClick, true);
          document.removeEventListener("contextmenu", onContextMenu, true);
          document.removeEventListener("pointerdown", onPointerDown, true);
          document.removeEventListener("keydown", onKeyDown, true);
          window.removeEventListener("blur", dismissMenu);
          document.getElementById(STYLE_ID)?.remove();
        };
      };

      if (ctx && typeof ctx.effect === "function") {
        ctx.effect(install);
      } else {
        install();
      }
    }

    exports.apply = apply;
    exports.inject = inject;
    exports.name = name;
    return module.exports;
  },
});
