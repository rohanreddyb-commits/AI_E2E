# Design Stack
## Agentic E2E Testing Platform

**Version:** 1.0.0  
**Last Updated:** 2026-06-22

---

## 1. Design Philosophy

The UI is a developer tool. It must be dense but readable, fast to scan during a live test run, and never decorative for its own sake. Design decisions follow three rules:

1. **Signal over noise** — status, errors, and live logs are the most important things on screen. Everything else is secondary.
2. **Flat and fast** — no gradients, no drop shadows, no animations that aren't communicating state change.
3. **Dark-mode first** — developers work in dark environments. Build dark mode first; light mode is derived.

---

## 2. Fonts

### Primary — Geist Sans
Used for all UI text: headings, labels, buttons, body copy, chat messages.

```css
font-family: 'Geist', 'Inter', system-ui, sans-serif;
```

Install via Next.js font optimisation:
```typescript
// app/layout.tsx
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
```

### Monospace — Geist Mono
Used exclusively for: log pane output, code snippets in bug reports, selectors, API endpoints, file paths.

```css
font-family: 'Geist Mono', 'Fira Code', monospace;
```

### Type Scale

| Token | Size | Weight | Line Height | Usage |
|---|---|---|---|---|
| `text-xs` | 11px | 400 | 1.4 | Log timestamps, status labels |
| `text-sm` | 13px | 400 | 1.5 | Sidebar items, secondary labels |
| `text-base` | 14px | 400 | 1.6 | Body text, chat messages |
| `text-md` | 15px | 500 | 1.4 | Card titles, section labels |
| `text-lg` | 18px | 500 | 1.3 | Page headings |
| `text-xl` | 22px | 500 | 1.2 | Run summary numbers |
| `mono-sm` | 12px | 400 | 1.6 | Log pane output |
| `mono-base` | 13px | 400 | 1.6 | Code snippets |

---

## 3. Colour System

### Base Palette

```css
/* Dark mode (default) */
--bg-base:        #0d0d0d;   /* Outermost shell */
--bg-surface:     #141414;   /* Cards, panels */
--bg-elevated:    #1c1c1c;   /* Inputs, hover states */
--bg-overlay:     #242424;   /* Dropdowns, tooltips */

--border-subtle:  rgba(255,255,255,0.06);
--border-default: rgba(255,255,255,0.10);
--border-strong:  rgba(255,255,255,0.18);

--text-primary:   #f0f0f0;
--text-secondary: #9a9a9a;
--text-tertiary:  #5c5c5c;
--text-disabled:  #3a3a3a;

/* Light mode */
--bg-base:        #f8f8f7;
--bg-surface:     #ffffff;
--bg-elevated:    #f0f0ee;
--bg-overlay:     #e8e8e6;

--border-subtle:  rgba(0,0,0,0.05);
--border-default: rgba(0,0,0,0.09);
--border-strong:  rgba(0,0,0,0.16);

--text-primary:   #111110;
--text-secondary: #6b6b69;
--text-tertiary:  #9b9b98;
--text-disabled:  #c8c8c4;
```

### Semantic Status Colours

Used for test result indicators, log line colours, and badge fills. Never use raw hex in components — always reference semantic tokens.

```css
/* Pass */
--status-pass-bg:     #0d2e1a;   /* dark */ / #edfaf2  /* light */
--status-pass-border: #1a5c34;   / #5ec98a
--status-pass-text:   #4ade80;   / #166534

/* Warn */
--status-warn-bg:     #2e2410;   / #fefbec
--status-warn-border: #5c4a1a;   / #e8c84a
--status-warn-text:   #facc15;   / #854d0e

/* Fail */
--status-fail-bg:     #2e0f0f;   / #fef2f2
--status-fail-border: #5c1a1a;   / #f87171
--status-fail-text:   #f87171;   / #991b1b

/* Running */
--status-run-bg:      #0f1e2e;   / #eff6ff
--status-run-border:  #1a3a5c;   / #93c5fd
--status-run-text:    #60a5fa;   / #1d4ed8

/* Idle */
--status-idle-bg:     var(--bg-elevated);
--status-idle-border: var(--border-subtle);
--status-idle-text:   var(--text-tertiary);
```

### Accent — Purple (AI / Chat)
All AI-related UI elements (chat panel, Qwen indicator, AI-generated content badges) use the purple ramp to distinguish them from test infrastructure.

```css
--accent-purple-bg:     #1e1a3a;
--accent-purple-border: #4a3f8c;
--accent-purple-text:   #a89cf5;
--accent-purple-strong: #7c6fcd;
```

---

## 4. Layout

### Page Structure

```
┌─────────────────────────────────────────────────────────┐
│  Topbar (48px) — URL, auth badge, run status, stop btn  │
├─────────────────────────────────────────────────────────┤
│  Scope bar (40px) — scope selector buttons              │
├──────────────────────────────────┬──────────────────────┤
│                                  │                      │
│  Test tree (flex-1, scrollable)  │  Chat panel (240px)  │
│                                  │                      │
│  --------------------------------│  ─ Chat header       │
│                                  │  ─ Messages          │
│  Log pane (120px, fixed bottom)  │  ─ Quick buttons     │
│                                  │  ─ Input             │
└──────────────────────────────────┴──────────────────────┘
```

### Grid & Spacing

All spacing uses a 4px base unit. Use Tailwind spacing tokens directly.

| Token | Value | Usage |
|---|---|---|
| `gap-1` | 4px | Tight internal gaps (icon + label) |
| `gap-2` | 8px | Chip/badge gaps, list item padding |
| `gap-3` | 12px | Card internal padding |
| `gap-4` | 16px | Section gaps, standard padding |
| `gap-6` | 24px | Between major sections |
| `p-3` | 12px | Compact panel padding |
| `p-4` | 16px | Standard card padding |

### Border Radius

```css
--radius-sm:  4px;   /* Tags, small badges */
--radius-md:  8px;   /* Buttons, inputs, chips */
--radius-lg:  12px;  /* Cards, panels */
--radius-xl:  16px;  /* Modal dialogs */
--radius-full: 9999px; /* Status dots, avatar circles */
```

---

## 5. Components

### 5.1 Status Dot

```tsx
// components/StatusDot.tsx
type Status = 'pass' | 'warn' | 'fail' | 'running' | 'idle';

const dotStyles: Record<Status, string> = {
  pass:    'bg-green-500 ring-1 ring-green-700',
  warn:    'bg-yellow-400 ring-1 ring-yellow-600',
  fail:    'bg-red-500 ring-1 ring-red-700',
  running: 'bg-blue-400 ring-1 ring-blue-600 animate-pulse',
  idle:    'bg-zinc-700 ring-1 ring-zinc-600',
};

export function StatusDot({ status }: { status: Status }) {
  return <span className={`w-2 h-2 rounded-full inline-block ${dotStyles[status]}`} />;
}
```

### 5.2 Test Group

```tsx
// Test group header colours by audit type
const groupStyles = {
  ui_ux:      'bg-purple-950 text-purple-300 border-purple-800',
  content:    'bg-teal-950 text-teal-300 border-teal-800',
  functional: 'bg-blue-950 text-blue-300 border-blue-800',
  flow:       'bg-orange-950 text-orange-300 border-orange-800',
};
```

### 5.3 Log Line

```tsx
// components/LogLine.tsx
const logColour = {
  pass:  'text-green-400',
  warn:  'text-yellow-400',
  fail:  'text-red-400',
  info:  'text-zinc-500',
  run:   'text-blue-400',
};
```

### 5.4 Chat Message

```tsx
// User messages: right-aligned, purple-tinted bg
// AI messages: left-aligned, surface bg with subtle border
// Both: 13px Geist Sans, 1.5 line height, max-w full within panel
```

### 5.5 Bug Report Card

Structure:
```
┌─ FAIL badge ────────────────────────────────────────────┐
│  Test name                                   [Page URL] │
├─────────────────────────────────────────────────────────┤
│  Steps to reproduce                                     │
│  1. Navigate to /checkout                               │
│  2. Click the "Summbit" button                          │
├─────────────────────────────────────────────────────────┤
│  Expected: Button labelled "Submit"                     │
│  Actual:   Button labelled "Summbit"                    │
├─────────────────────────────────────────────────────────┤
│  Selector: button[data-testid="checkout-submit"]        │
├─────────────────────────────────────────────────────────┤
│  Recommended fix:                                       │
│  ┌──────────────────────────────────────────────────┐  │
│  │ <button>Submit</button>                          │  │
│  └──────────────────────────────────────────────────┘  │
│                                          [Screenshot ↗] │
└─────────────────────────────────────────────────────────┘
```

---

## 6. Tailwind Configuration

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'monospace'],
      },
      colors: {
        surface: {
          base:     '#0d0d0d',
          panel:    '#141414',
          elevated: '#1c1c1c',
          overlay:  '#242424',
        },
        accent: {
          purple: '#7c6fcd',
          'purple-bg': '#1e1a3a',
        },
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      keyframes: {
        pulse: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.4' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
```

---

## 7. shadcn/ui Components Used

Install via: `npx shadcn-ui@latest add <component>`

| Component | Usage |
|---|---|
| `button` | Scope selector, quick action buttons, run/stop |
| `input` | URL field, chat input, auth credential fields |
| `select` | Auth mode dropdown |
| `slider` | Execution speed (slow_mo) |
| `badge` | Status badges, audit type tags |
| `scroll-area` | Test tree, log pane, chat messages |
| `tooltip` | Hover hints on status dots and icons |
| `separator` | Visual dividers between sections |

All shadcn components are initialised with the `zinc` base colour to match the dark-first palette.

```bash
npx shadcn-ui@latest init
# Base colour: zinc
# CSS variables: yes
# Dark mode: class
```

---

## 8. Icons

**Library:** `lucide-react`

| Icon | Usage |
|---|---|
| `Eye` | UI/UX audit group header |
| `TextCursor` | Content audit group header |
| `Zap` | Functional tests group header |
| `Route` | Flow tests group header |
| `MessageCircle` | Chat panel header |
| `Play` | Run button |
| `Square` | Stop button |
| `CheckCircle2` | Pass state |
| `AlertTriangle` | Warn state |
| `XCircle` | Fail state |
| `Loader2` | Running state (with `animate-spin`) |
| `Bug` | Bug report icon |
| `Send` | Chat send button |
| `ChevronDown` | Expandable test groups |
| `Copy` | Copy selector / code snippet |

---

## 9. Responsive Behaviour

The platform is desktop-first (developers run it on a workstation). Minimum supported viewport: **1024px wide**.

Below 1024px: chat panel collapses to a floating button that opens a slide-over drawer.

| Breakpoint | Layout |
|---|---|
| `≥ 1280px` | Default — test tree + 240px chat panel |
| `1024–1279px` | Chat panel shrinks to 200px |
| `< 1024px` | Chat panel hidden; floating chat button bottom-right |

---

## 10. Animation Rules

Only two animations are permitted:

1. **`animate-pulse`** on the running status dot — communicates active state.
2. **`animate-spin`** on the `Loader2` icon in the run button during active run.

No page transitions, no skeleton loaders, no entrance animations. Content appears immediately — this is a tool, not a product landing page.

---

## 11. Accessibility

- All interactive elements must have visible focus rings (`focus-visible:ring-2 focus-visible:ring-purple-500`)
- Status dots must have `aria-label` or adjacent text — never rely on colour alone
- Log pane: `role="log" aria-live="polite"` for screen reader compatibility
- Chat input: `aria-label="Chat with test assistant"`
- Keyboard shortcut: `Cmd+K` opens chat panel focus; `Esc` blurs

---

## 12. File Naming Conventions

```
components/
  ControlPanel/
    ControlPanel.tsx        # Main component
    ControlPanel.types.ts   # Local types
    index.ts                # Re-export

  TestTree/
    TestTree.tsx
    TestGroup.tsx
    TestItem.tsx
    StatusDot.tsx
    index.ts

  ChatPanel/
    ChatPanel.tsx
    ChatMessage.tsx
    QuickActions.tsx
    index.ts

  BugReport/
    BugReport.tsx
    BugReportCard.tsx
    index.ts
```

All components: named exports, no default exports except page files.  
All files: PascalCase for components, camelCase for hooks and utilities.
