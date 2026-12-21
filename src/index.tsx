import {
  ButtonItem,
  PanelSection,
  PanelSectionRow,
  SliderField,
  staticClasses,
  ToggleField,
} from "@decky/ui";
import { definePlugin } from "@decky/api";
import { useState } from "react";

interface Settings {
  enabled: boolean;
  opacity: number; // 0-100, opacity of the keyboard background
  overlay: boolean; // float the keyboard over the page instead of shrinking it
}

const STYLE_ID = "kb-opacity-style";
const STORAGE_KEY = "kbOpacity.settings2";
const DEFAULTS: Settings = { enabled: true, opacity: 30, overlay: true };

function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveSettings(s: Settings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

// Steam's CSS class names are scrambled and no longer exposed by name, so rely on what stays
// readable in the page: the "Layout_*" class on the keyboard, its DOM structure, and the CSS
// variables that Steam's keyboard themes are built on.
const KEYBOARD = 'div[class*=" Layout_"]';
// Wrapper below the page: first child is a dark blurred backdrop, second one holds the keyboard.
const POSITIONER = `div:has(> div:first-child + div > ${KEYBOARD})`;
// Resting key backgrounds. Focused/touched/toggled keys use other variables and stay solid.
const KEY_BACKGROUNDS = ["", "meta-", "tab-", "caps-", "shift-", "enter-", "backspace-", "spacebar-", "spacer-", "deadkey-"];

function buildCss(s: Settings, onWebPage: boolean): string {
  if (!s.enabled) return "";
  const a = s.opacity / 100;
  const key = `rgba(14, 20, 27, ${Math.min(1, a + 0.1)})`;
  // Fade only the backgrounds so the key labels stay readable.
  let css = `${KEYBOARD} { --background-color: rgba(35, 38, 46, ${a}) !important; text-shadow: 0 0 3px #000, 0 0 6px #000; `;
  css += KEY_BACKGROUNDS.map((k) => `--key-${k}background-color: ${key} !important;`).join(" ") + " }\n";
  // Steam paints the same background again behind the keyboard, plus a dark blurred panel.
  css += `div:has(> ${KEYBOARD})::before { background: transparent !important; }\n`;
  css += `${POSITIONER} > div:first-child { opacity: 0 !important; }\n`;
  if (s.overlay && !onWebPage) {
    // Float the keyboard over the page instead of letting Steam shrink the page above it.
    css += `${POSITIONER} { position: absolute !important; left: 0; right: 0; bottom: 0; z-index: 6000; }\n`;
  }
  return css;
}

function steamWindows(): Window[] {
  const list: Window[] = [window];
  try {
    for (const w of (window as any).SteamUIStore?.WindowStore?.SteamUIWindows ?? []) {
      const bw: Window | undefined = w.BrowserWindow ?? w.m_BrowserWindow;
      if (bw && !list.includes(bw)) list.push(bw);
    }
  } catch {
    /* ignore */
  }
  return list;
}

// Store/web pages are drawn in a separate view on top of Steam's UI, so a floating keyboard ends
// up hidden behind them. There, let Steam shrink the page as usual.
const WEB_ROUTES = ["/steamweb", "/externalweb", "/browser"];
function steamInstance(w: Window): any {
  const list = (window as any).SteamUIStore?.WindowStore?.SteamUIWindows ?? [];
  return Array.from(list as any[]).find((i) => (i.BrowserWindow ?? i.m_BrowserWindow) === w);
}

// Re-apply as soon as the page changes.
const listeners = new Map<any, () => void>();
function watchRoute(history: any) {
  if (!history?.listen || listeners.has(history)) return;
  listeners.set(history, history.listen(() => setTimeout(applyStyles, 0)));
}

let current = loadSettings();

function applyStyles() {
  for (const w of steamWindows()) {
    try {
      const history = steamInstance(w)?.m_history;
      watchRoute(history);
      const path: string = history?.location?.pathname ?? "";
      const text = buildCss(current, WEB_ROUTES.some((x) => path.startsWith(x)));
      const d = w.document;
      let el = d.getElementById(STYLE_ID) as HTMLStyleElement | null;
      if (!el) {
        el = d.createElement("style");
        el.id = STYLE_ID;
        d.head.appendChild(el);
      }
      if (el.textContent !== text) el.textContent = text;
    } catch {
      /* window may be closing */
    }
  }
}

function removeStyles() {
  for (const w of steamWindows()) {
    try {
      w.document.getElementById(STYLE_ID)?.remove();
    } catch {
      /* ignore */
    }
  }
}

function showKeyboard() {
  try {
    (window as any).SteamUIStore.ActiveWindowInstance.VirtualKeyboardManager.SetVirtualKeyboardVisible();
  } catch {
    /* ignore */
  }
}

function KeyboardIcon() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
      <path
        opacity={0.6}
        d="M20 5H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"
      />
    </svg>
  );
}

function Content() {
  const [s, setS] = useState<Settings>(current);
  const update = (patch: Partial<Settings>) => {
    const next = { ...s, ...patch };
    current = next;
    saveSettings(next);
    applyStyles();
    setS(next);
  };

  return (
    <PanelSection title="On-screen keyboard">
      <PanelSectionRow>
        <ToggleField label="Translucent keyboard" checked={s.enabled} onChange={(v) => update({ enabled: v })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <SliderField
          label="Background opacity"
          value={s.opacity}
          min={0}
          max={100}
          step={5}
          showValue
          valueSuffix="%"
          disabled={!s.enabled}
          onChange={(v) => update({ opacity: v })}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField
          label="See through to the screen"
          description="Keyboard floats over the page instead of pushing it up"
          checked={s.overlay}
          disabled={!s.enabled}
          onChange={(v) => update({ overlay: v })}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={showKeyboard}>
          Show keyboard to preview
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

export default definePlugin(() => {
  applyStyles();
  // Re-apply periodically to catch newly opened Steam windows.
  const timer = setInterval(applyStyles, 3000);

  return {
    name: "Keyboard Opacity",
    titleView: <div className={staticClasses.Title}>Keyboard Opacity</div>,
    content: <Content />,
    icon: <KeyboardIcon />,
    onDismount() {
      clearInterval(timer);
      listeners.forEach((unlisten) => unlisten());
      listeners.clear();
      removeStyles();
    },
  };
});
