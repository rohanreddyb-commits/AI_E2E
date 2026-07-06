---
name: Agentic Tester
colors:
  surface: '#fcf8ff'
  surface-dim: '#dcd8e5'
  surface-bright: '#fcf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f2ff'
  surface-container: '#f0ecf9'
  surface-container-high: '#eae6f4'
  surface-container-highest: '#e4e1ee'
  on-surface: '#1b1b24'
  on-surface-variant: '#464555'
  inverse-surface: '#302f39'
  inverse-on-surface: '#f3effc'
  outline: '#777587'
  outline-variant: '#c7c4d8'
  surface-tint: '#4d44e3'
  primary: '#3525cd'
  on-primary: '#ffffff'
  primary-container: '#4f46e5'
  on-primary-container: '#dad7ff'
  inverse-primary: '#c3c0ff'
  secondary: '#5f5e5d'
  on-secondary: '#ffffff'
  secondary-container: '#e2dfdd'
  on-secondary-container: '#636261'
  tertiary: '#7e3000'
  on-tertiary: '#ffffff'
  tertiary-container: '#a44100'
  on-tertiary-container: '#ffd2be'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#0f0069'
  on-primary-fixed-variant: '#3323cc'
  secondary-fixed: '#e5e2e0'
  secondary-fixed-dim: '#c9c6c4'
  on-secondary-fixed: '#1c1c1a'
  on-secondary-fixed-variant: '#474745'
  tertiary-fixed: '#ffdbcc'
  tertiary-fixed-dim: '#ffb695'
  on-tertiary-fixed: '#351000'
  on-tertiary-fixed-variant: '#7b2f00'
  background: '#fcf8ff'
  on-background: '#1b1b24'
  surface-variant: '#e4e1ee'
  bg-page: '#f9f9f8'
  bg-surface: '#ffffff'
  bg-subtle: '#f4f4f3'
  bg-hover: '#efefed'
  border-light: '#e8e8e5'
  border-default: '#d4d4d0'
  border-strong: '#b0b0aa'
  text-secondary: '#6b6b69'
  text-tertiary: '#9b9b98'
  text-disabled: '#c8c8c4'
  accent-light: '#eef2ff'
  accent-border: '#c7d2fe'
  accent-text: '#4338ca'
  pass: '#16a34a'
  pass-bg: '#f0fdf4'
  pass-border: '#bbf7d0'
  warn: '#d97706'
  warn-bg: '#fffbeb'
  warn-border: '#fde68a'
  fail: '#dc2626'
  fail-bg: '#fef2f2'
  fail-border: '#fecaca'
  running: '#2563eb'
  running-bg: '#eff6ff'
  running-border: '#bfdbfe'
  info: '#0891b2'
  info-bg: '#ecfeff'
  info-border: '#a5f3fc'
typography:
  display:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: '1.2'
  heading-lg:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  heading-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  heading-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  caption:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
  stat-number:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  mono-base:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  mono-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  sp-1: 4px
  sp-2: 8px
  sp-3: 12px
  sp-4: 16px
  sp-5: 20px
  sp-6: 24px
  sp-8: 32px
  sp-12: 48px
---

# DESIGN.md
# Agentic Tester — QA IDE v2
# Minimalist · Professional · Dashboard-first
# Load into Google Stitch before generating any screen.

---

## Design Character

Minimal. Every element has a purpose. White space is intentional.
Think: Notion meets Linear meets a medical dashboard.
Not a developer tool aesthetic — closer to a clean SaaS product.
Light mode primary. Calm. High contrast where it matters.

Reference products: Notion, Linear, Vercel, Raycast, Clerk dashboard.

---

## Colour Tokens

### Base (Light mode — primary)

| Token           | Hex       | Usage                                     |
|-----------------|-----------|-------------------------------------------|
| bg-page         | #f9f9f8   | Page background                           |
| bg-surface      | #ffffff   | Cards, panels, modals                     |
| bg-subtle       | #f4f4f3   | Section backgrounds, table rows           |
| bg-hover        | #efefed   | Hover states                              |
| border-light    | #e8e8e5   | Dividers, card borders                    |
| border-default  | #d4d4d0   | Input borders, section separators         |
| border-strong   | #b0b0aa   | Focused inputs, active elements           |

### Text

| Token           | Hex       | Usage                                     |
|-----------------|-----------|-------------------------------------------|
| text-primary    | #111110   | Headings, important values                |
| text-secondary  | #6b6b69   | Body text, descriptions                   |
| text-tertiary   | #9b9b98   | Labels, captions, placeholders            |
| text-disabled   | #c8c8c4   | Inactive states                           |

### Accent — Indigo (single accent colour)

| Token               | Hex       | Usage                                 |
|---------------------|-----------|---------------------------------------|
| accent              | #4f46e5   | Primary CTA, active states, links     |
| accent-light        | #eef2ff   | Active tab bg, selected row bg        |
| accent-border       | #c7d2fe   | Active borders                        |
| accent-text         | #4338ca   | Accent text on light bg               |

### Status

| Token           | Hex       | Bg        | Border    | Usage              |
|-----------------|-----------|-----------|-----------|--------------------|
| pass            | #16a34a   | #f0fdf4   | #bbf7d0   | Tests passing      |
| warn            | #d97706   | #fffbeb   | #fde68a   | Warnings           |
| fail            | #dc2626   | #fef2f2   | #fecaca   | Test failures      |
| running         | #2563eb   | #eff6ff   | #bfdbfe   | Active execution   |
| idle            | #9b9b98   | #f4f4f3   | #e8e8e5   | Pending            |
| info            | #0891b2   | #ecfeff   | #a5f3fc   | Info / neutral     |

---

## Typography

Font: Inter (primary), JetBrains Mono (code/logs)
Fallback: system-ui, sans-serif

| Token        | Size  | Weight | Usage                                   |
|--------------|-------|--------|-----------------------------------------|
| display      | 28px  | 600    | Hero headings on Screen 1               |
| heading-lg   | 20px  | 600    | Page titles                             |
| heading-md   | 16px  | 600    | Section headings, card titles           |
| heading-sm   | 14px  | 600    | Group labels, subsection titles         |
| body-md      | 14px  | 400    | Primary body text                       |
| body-sm      | 13px  | 400    | Secondary text, descriptions            |
| label        | 12px  | 500    | Input labels, table headers             |
| caption      | 11px  | 400    | Timestamps, metadata                    |
| mono-base    | 13px  | 400    | Code blocks, log lines, selectors       |
| mono-sm      | 12px  | 400    | Inline code, small values               |

Section labels above inputs: 12px, weight 500, text-secondary, no uppercase.
Stat numbers: 24px, weight 700, text-primary.

---

## Spacing

Base: 4px unit. Use multiples only.

| Token | Value | Usage                              |
|-------|-------|------------------------------------|
| sp-1  | 4px   | Tight gaps (icon + label)          |
| sp-2  | 8px   | Between small elements             |
| sp-3  | 12px  | Component internal padding         |
| sp-4  | 16px  | Card padding, section gaps         |
| sp-5  | 20px  | Between cards                      |
| sp-6  | 24px  | Section separators                 |
| sp-8  | 32px  | Large section gaps                 |
| sp-12 | 48px  | Hero section spacing               |

---

## Border Radius

| Token       | Value  | Usage                                  |
|-------------|--------|----------------------------------------|
| radius-xs   | 4px    | Badges, status tags                    |
| radius-sm   | 6px    | Buttons, inputs                        |
| radius-md   | 8px    | Cards, panels, dropdowns               |
| radius-lg   | 12px   | Large cards, modals                    |
| radius-full | 9999px | Pills, avatars, progress dots          |

---

## Component Specs

### Cards
Background: #ffffff
Border: 1px #e8e8e5
Border-radius: 8px
Padding: 20px 24px
No shadow (use border only)

### Input fields
Height: 38px
Background: #ffffff
Border: 1px #d4d4d0
Border-radius: 6px
Padding: 0 12px
Font: 14px Inter
Placeholder: #9b9b98
Focus: border-color #4f46e5, ring: 2px rgba(79,70,229,0.12)

### Primary button
Height: 38px
Background: #4f46e5
Text: #ffffff, 14px, weight 500
Border-radius: 6px
Hover: #4338ca

### Secondary button
Height: 38px
Background: #ffffff
Border: 1px #d4d4d0
Text: #111110, 14px, weight 500
Border-radius: 6px
Hover background: #f4f4f3

### Ghost button
Background: transparent
Text: #6b6b69, 14px
Hover background: #f4f4f3
No border

### Status badges
Padding: 3px 8px, border-radius: 4px, font-size: 12px, weight 500
Pass:    text #16a34a, bg #f0fdf4, border 1px #bbf7d0
Warn:    text #d97706, bg #fffbeb, border 1px #fde68a
Fail:    text #dc2626, bg #fef2f2, border 1px #fecaca
Running: text #2563eb, bg #eff6ff, border 1px #bfdbfe

### Tabs
Height: 36px, font: 13px weight 500
Active: text #4f46e5, border-bottom 2px #4f46e5, bg transparent
Inactive: text #6b6b69, no border

### Table rows
Default bg: transparent
Hover bg: #f9f9f8
Border-bottom: 1px #e8e8e5
Cell padding: 12px 16px
Font: body-sm 13px

### Code / log blocks
Background: #f4f4f3
Border: 1px #e8e8e5
Border-radius: 6px
Padding: 12px 16px
Font: mono-base 13px JetBrains Mono
Text: #111110

---

## Layout System

### Navigation (left sidebar)
Width: 220px
Background: #ffffff
Border-right: 1px #e8e8e5
Logo area: 48px top
Nav items: 36px height, padding 0 12px, border-radius 6px, font 14px
Active nav item: bg #eef2ff, text #4338ca, weight 500
Inactive: text #6b6b69

### Top bar (all screens except Screen 1)
Height: 52px
Background: #ffffff
Border-bottom: 1px #e8e8e5
Padding: 0 24px

### Page content area
Left: 220px (sidebar) + 1px border
Remaining: flex column, padding 0
Max content width: 1100px centered within content area
