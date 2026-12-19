# Design System — ZJU Genetic Tests (Linear-Anchored Dual Theme)

- **Anchor & School**: `linear` (`Modern Tool / Builder SaaS`), adapted for full light/dark mode parity.
- **Core principles**:
  - Neutral monochrome grounds with hairline `1px` borders separating flat surfaces.
  - Zero ambient glow, zero gradients, zero glassmorphism, zero decorative eyebrow pills, zero emoji icons (use `lucide-react` exclusively).
  - Single brand accent (`#5E6AD2` / `#6F7BF7` in dark) kept below 5% pixel area; restrained semantic green/red strictly for answer judgment (all correct options stay green whether answered right, answered wrong, or missed, so "green = correct answer, red = wrong pick" stays visually unified).
  - Keyboard-first cues: monospaced `<kbd>` shortcut chips integrated cleanly into controls without clutter.
  - Modest radius ladder: `4px` (kbd/tags), `6px` (buttons/inputs), `10px` (panels/cards), never above `12px`.
  - Utilitarian motion: `120–150ms cubic-bezier(0.22, 1, 0.36, 1)`, zero bounce or spring decoration.
- **Typography**:
  - Display / headings: `'Inter Tight', 'Noto Sans SC', sans-serif` (weights 500–600, tight tracking `-0.015em`).
  - Body: `'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif` (14–15px, line-height 1.6).
  - Mono / numbers / shortcuts: `'JetBrains Mono', ui-monospace, monospace` (`font-variant-numeric: tabular-nums`).
- **Palette**:
  - **Light mode**: Ground `#F8F9FA`, Surface 1 `#FFFFFF`, Surface 2 `#F2F3F5`, Border `rgba(15, 23, 42, 0.09)`, Strong Border `rgba(15, 23, 42, 0.16)`, Ink `#111317`, Secondary `#525866`, Muted `#7C8494`, Accent `#5E6AD2`.
  - **Dark mode**: Ground `#08090A`, Surface 1 `#131418`, Surface 2 `#1B1D23`, Surface 3 `#242730`, Border `rgba(255, 255, 255, 0.08)`, Strong Border `rgba(255, 255, 255, 0.16)`, Ink `#F3F4F6`, Secondary `#9CA3AF`, Muted `#6B7280`, Accent `#6F7BF7`.
