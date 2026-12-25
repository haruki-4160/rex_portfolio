# REX (`@rexn0ir`) — Design & Motion System Spec

> **Theme:** Dark Obsidian-Crimson × **NOCTERRA** ("The Land of Eternal Night")
> **Design DNA:** Tactical HUD precision meets moody editorial portraiture, tied together by the **4-point crimson eclipse star flare** motif extracted directly from `nocterra_banner.png` and `nocterra_profile.png`.
> **Rule:** **Verified facts only.** Zero fabricated bio paragraphs, fake metrics, ages, locations, or placeholder projects.

---

## 1. Stack Decision & File Architecture

### Chosen Stack: Zero-Dependency Vanilla HTML5 + Modern CSS3 + ES6 Modules

| Dimension | Why Vanilla Wins Here |
| --- | --- |
| **Frame Budget** | Zero virtual DOM diffing, zero framework scheduler overhead — animations drive compositor layers (`transform`, `opacity`, `clip-path`) at a locked **60fps** even on mid-range mobile GPUs. |
| **Payload** | Target **< 25 KB gzipped** total code (HTML + CSS + JS combined, excluding media & webfonts). Zero runtime bundles, zero hydration cost. |
| **Deploy** | Native static site for Vercel — push folder, instant edge CDN deploy, zero build step required (`vercel.json` optional for cache headers). |
| **Maintainability** | Single source of truth in `js/data.js` — adding skills, repos, or updated stats takes ~10 seconds without touching markup. |
| **Modern Platform APIs** | Uses CSS Custom Properties, `@layer`, `clamp()`, `100svh`, `overflow-x: clip`, `content-visibility: auto`, native ES modules (`type="module"`), `IntersectionObserver`, and `matchMedia` gating. |

### Recommended Module Layout

```text
/
├── index.html            # Semantic landmarks, inline critical preloader CSS, exact image dims
├── css/
│   ├── tokens.css        # Palette, typography, spacing, radii, z-index, easing tokens
│   ├── base.css          # Reset, typography defaults, focus-visible, Reduced Motion rules
│   ├── layout.css        # Header, drawer, hero, sections, footer, responsive breakpoints
│   └── motion.css        # Keyframes, orbital rings, reveals, spotlight, reticle, shimmer
├── js/
│   ├── data.js           # Single-source verified content + empty-ready SKILLS_DATA slot
│   ├── main.js           # Boot controller, preloader, header/drawer, copy-to-clipboard, back-to-top
│   ├── motion.js         # Ember canvas, scroll progress, rAF hero parallax, reveals, tilt/magnetic/cursor
│   └── live.js           # Optional client-side Discord invite counts + GitHub repo refresh with fallback
└── images/
    ├── rex.png           # 1200×1200 (1:1), 562 KB — hero editorial portrait
    ├── nocterra_banner.png   # 2048×768 (8:3), 2,121 KB — featured world banner
    └── nocterra_profile.png  # 1254×1254 (1:1), 2,151 KB — circular chrome-crimson emblem
```

---

## 2. Visual & Typography System

### Color Palette Tokens (WCAG AA Verified)

Harmonizes **NOCTERRA**'s obsidian-crimson palette with **`rex.png`**'s warm taupe-charcoal shadow lighting (`#0A0A09`–`#1F1B1A` darks, warm sunlight slats).

```css
:root {
  /* Surfaces (Obsidian -> Blood-Velvet elevation) */
  --bg-void:       #080808; /* Primary canvas */
  --bg-surface:    #0E0A0B; /* Elevated cards / header glass base */
  --bg-elevated:   #160C0F; /* Interactive panels / drawers */
  --bg-crimson-dk: #241014; /* Hover state / deep crimson tint surface */
  --glass-bg:      rgba(14, 10, 11, 0.72);
  --glass-blur:    14px;

  /* Borders & Hairlines */
  --border-subtle: rgba(242, 218, 218, 0.08);
  --border-muted:  rgba(242, 218, 218, 0.14);
  --border-blood:  rgba(224, 75, 88, 0.28);
  --border-glow:   rgba(224, 75, 88, 0.62);

  /* Brand Crimson Accents */
  --crimson-deep:  #6E1B29; /* Darkened press/active fill */
  --crimson-core:  #8E2638; /* Solid button fill, badges, glow core (NOT for dark-bg text) */
  --crimson-edge:  #E04B58; /* Primary accent, links, active borders, scanline */
  --crimson-hot:   #FF6B77; /* Hover accent, small telemetry highlights, high-contrast spark */

  /* Warm Bone-Blush Ink (matches rex.png warm highlights) */
  --ink-primary:   #F2DADA; /* Headings, primary text, CTA label on crimson */
  --ink-body:      #D4C2C2; /* Body copy, card descriptions */
  --ink-muted:     #A69092; /* Secondary labels, nav links, captions */
  --ink-subtle:    #8F7A7C; /* Metadata, coordinates, timestamps (min AA floor) */

  /* Warm Portrait Rim Harmony (derived from rex.png sunlight slats) */
  --warm-taupe:    rgba(154, 140, 130, 0.14);
  --ember-glow:    radial-gradient(circle, rgba(224, 75, 88, 0.26) 0%, rgba(142, 38, 56, 0.08) 45%, transparent 72%);
}
```

#### Verified Contrast Matrix (Exact Relative Luminance Ratios)

| Foreground \ Background | `#080808` | `#0E0A0B` | `#160C0F` | `#241014` | Usage Rule |
| --- | :---: | :---: | :---: | :---: | --- |
| `#F2DADA` (`--ink-primary`) | **15.08** | **14.82** | **14.46** | **13.64** | AAA — Headings, primary UI |
| `#D4C2C2` (`--ink-body`) | **11.73** | **11.52** | **11.24** | **10.61** | AAA — Copy & descriptions |
| `#A69092` (`--ink-muted`) | **6.70** | **6.59** | **6.42** | **6.06** | AA+ — Secondary UI, nav links |
| `#8F7A7C` (`--ink-subtle`) | **5.00** | **4.91** | **4.79** | **4.52** | AA — Metadata, coordinates (do not go dimmer) |
| `#E04B58` (`--crimson-edge`) | **5.07** | **4.98** | **4.86** | **4.59** | AA — Accent text, active states, links |
| `#FF6B77` (`--crimson-hot`) | **7.27** | **7.14** | **6.97** | **6.57** | AAA/AA+ — Hover labels, status pulses |
| `#8E2638` (`--crimson-core`) | *2.37* | *2.33* | *2.27* | *2.14* | **DECORATIVE/FILL ONLY** — never use as text on obsidian |

**Button / Chip Contrast:**
- `#F2DADA` on `#8E2638`: **6.37:1** (AA pass — primary crimson button)
- `#F2DADA` on `#6E1B29`: **8.54:1** (AAA — pressed/active crimson button)
- `#080808` on `#E04B58`: **5.07:1** (AA — inverted highlight chip)
- `#080808` on `#F2DADA`: **15.08:1** (AAA — primary light ghost hover)

---

### Typography Pairing (Minimal Google Fonts, `display=swap`)

Keep webfonts lean (**3 families, max 2–3 weights each**, total font payload minimized; `preconnect` to `fonts.googleapis.com` & `fonts.gstatic.com`):

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Orbitron:wght@600;700;800&display=swap"
  rel="stylesheet"
/>
```

| Role | Family | Weights | Sizing / Tracking | Rationale |
| --- | --- | --- | --- | --- |
| **HUD / Display** | `Orbitron` | `600, 700, 800` | `clamp(3.2rem, 11vw, 7.2rem)` hero; `-0.01em` to `+0.08em` tracking | Matches NOCTERRA's existing live site HUD identity & blade-like cyber-gothic geometry. |
| **UI / Body** | `Inter` | `400, 500, 600` | `0.9375rem–1.0625rem` (`15–17px`), `1.6` line-height | Ultra-legible neutral sans so `Orbitron` stays punchy and never fatigues. |
| **Telemetry / Mono** | `JetBrains Mono` | `400, 500` | `0.72rem–0.8125rem` (`11.5–13px`), `0.12em` tracking, uppercase | Coordinates, timestamps, status chips (`[COMING SOON // TRANSMITTING]`), member counts. |

*Alternative note:* Avoid loading `Cinzel` alongside `Orbitron` — Nocterra's own website pairs `Orbitron` + `Inter`, and the bespoke blade lettering already lives inside `nocterra_banner.png` and `nocterra_profile.png`.

### Signature Brand Motif: The 4-Point Eclipse Star Flare

Reuse one tiny inline `<svg>` symbol (`#icon-star`, `viewBox="0 0 24 24"`) everywhere — divider joints, nav active indicators, preloader focal point, button accents, and cursor center reticle. This visually binds the minimal HUD UI directly to the artwork inside `nocterra_banner.png` and `nocterra_profile.png`.

### Spacing, Radii & Elevation Tokens

- **Container:** `width: min(100% - 2rem, 1200px)` (desktop `2.5rem` side gutter), centered.
- **Section vertical rhythm:** `padding-block: clamp(4.5rem, 9vw, 8rem)` with crisp subtle crimson hairline divider + centered `#icon-star` notch.
- **Radii:** `--r-xs: 2px` (tactical HUD chips), `--r-sm: 6px` (buttons), `--r-md: 12px` (cards), `--r-lg: 18px` (Nocterra feature frame), `--r-full: 9999px` (emblem, pills).
- **Corner-cut aesthetic (HUD polish):** Optional subtle chamfered corner bracket ticks (`::before` / `::after` 10px L-borders in `--crimson-edge`) on featured cards instead of heavy box-shadows.
- **Z-Index Ladder:** `0` ambient canvas → `1` content → `20` hero portrait overlays → `50` sticky header → `60` scroll hairline progress → `80` mobile drawer → `90` custom cursor → `100` boot preloader.

---

### Section Architecture & Verified Content Blueprint

> **Copy Discipline:** No fabricated bio paragraphs. Atmospheric, sharp, factual copy only.

#### 0. Minimal Ambient Boot Preloader (≤ 0.9s, Skippable)
- Pure CSS-first `#080808` overlay with rotating thin crimson eclipse ring, centered 4-point star flare, and mono readout: `NOCTERRA.OS // INIT`.
- **Rules:** Auto-dismisses at `~900ms` (or immediately on click/`Escape` or if `sessionStorage` marks already seen in session). **Completely skipped** under `prefers-reduced-motion: reduce`. Never delays LCP text/image discovery (markup renders behind it immediately; fading out via `opacity` + `visibility`).

#### 1. Sticky Glass HUD Header
- Left: Minimal 4-point star + `REX` (`Orbitron 700`) anchor link to `#top`.
- Center (desktop `>= 900px`): Anchors — `Nocterra`, `Archive`, `Loadout`, `Circle`, `Signal`.
- Right: Compact `@rexn0ir` copy-pill (desktop) + hamburger trigger (`>= 44×44px`) opening a full-height glass mobile drawer.
- Top edge: **2px scroll-progress crimson hairline** (`transform: scaleX(var(--progress))`, `transform-origin: left`).
- Backdrop: transparent at `y = 0`, transitions cleanly to `--glass-bg` + `backdrop-filter: blur(14px)` + `1px solid var(--border-subtle)` after `40px` scroll.

#### 2. Hero (`#top`, `min-height: 100svh`)
- **Visual composition:** Full-bleed dark editorial framing.
  - Background: Obsidian void with subtle crimson radial nebula behind portrait, warm taupe edge harmony (`--warm-taupe`), and ambient ember `<canvas>`.
  - Right/Center-right (desktop) or background-blended upper focal (mobile): **`images/rex.png`** (`1200×1200`, `object-fit: cover`, `object-position: center 22%`, `fetchpriority="high"`) wrapped in dual slow-rotating **Eclipse Orbital SVG Rings** + seamless obsidian edge-fade vignette mask so there are zero harsh rectangular seams.
  - Left/Foreground (desktop) or lower-third anchored over dark gradient (mobile):
    - Role Telemetry Badge: `OWNER // NOCTERRA` (pulsing crimson dot)
    - Kinetic Display Wordmark: **`REX`** (`Orbitron 800`, glitch/clip-path reveal on entry + ultra-subtle hover shimmer)
    - Handle Copy-Pill: **`@rexn0ir`** (one-click copy to clipboard with inline `COPIED` toast feedback)
    - Atmospheric Quote/Tagline (verified Nocterra copy): *"The Land of Eternal Night — Same Server, Bigger Dreams."*
    - Primary CTAs (min-height `48px`):
      1. Solid Crimson (`#8E2638` / `#F2DADA`): **Join Discord** → `https://discord.gg/DVBGTy8NtD` (`target="_blank" rel="noopener noreferrer"`)
      2. Glass Outlined: **Explore Work** → `#nocterra`
    - Subtle Corner Telemetry Strip (mono, desktop & compact mobile): `EST. 2025` · `NOCTERRA.SYS` · `SCROLL ↓` (no fake GPS coordinates!).

#### 3. Featured World — **NOCTERRA** (`#nocterra`)
- Section eyebrow: `01 // FEATURED WORLD`
- **Cinematic Banner Card:** Full-width frame housing **`images/nocterra_banner.png`** (`2048×768`, `aspect-ratio: 8 / 3`, subtle scroll parallax `translateY` inside `overflow: clip`). Edge gradient scrim blends the bottom border into `--bg-elevated`.
- **Identity Header Row:** Overlapping circular **`images/nocterra_profile.png`** (`1254×1254`, `border-radius: 50%`, crimson ring glow, `width/height: 88px` mobile / `112px` desktop) alongside title **`NOCTERRA`**, subtitle *"The Land of Eternal Night"*, and tagline row: `Play + Chat + Vibe`.
- **Live Discord Status Strip:**
  - Verified snapshot defaults (rendered immediately, zero layout shift): `FOUNDED 2025` · **`22 Members`** · **`17 Online`** (green/crimson pulse indicator).
  - Client-side progressive enhancement (`js/live.js`): queries `https://discord.com/api/v9/invites/DVBGTy8NtD?with_counts=true` once on idle/load with 4s `AbortController` timeout; updates `approximate_member_count` / `approximate_presence_count` seamlessly if successful, silently keeps snapshot on CORS/network failure.
  - Action buttons: **Open Invite (`DVBGTy8NtD`)** + **Visit Website (`nocterra-teal.vercel.app`)**.
- **4 Core Pillars Grid** (2×2 mobile, 4×1 desktop, subtle spotlight cards):
  1. `Gaming`
  2. `Friendships`
  3. `Voice Chat`
  4. `Events`
  - Paired with compact verified motto strip: *Good People + Great Vibes + Stronger Together · Different People + Same Sky*.
- **Games Universe Showcase:** Seamless CSS-only infinite horizontal marquee (pauses on hover, converts to clean wrap grid under `prefers-reduced-motion`) displaying all **8 verified titles** as crisp HUD chips:
  `Free Fire` · `Valorant` · `Minecraft` · `eFootball` · `Roblox` · `BGMI` · `Wuthering Waves` · `Call of Duty`.

#### 4. Work / GitHub Archive (`#archive`)
- Section eyebrow: `02 // ARCHIVE`
- Heading: `Selected Builds`
- **Primary Spotlight Card (featured full-span or 2:1 lead card)** with 3D tilt + crimson cursor spotlight (desktop only):
  - **`NOCTERRA-`** (`HTML / CSS / JS` · Primary lang: `CSS` · `Updated Dec 2026`)
  - Verified feature tags: `Custom AI Boot Loader`, `JARVIS-Inspired HUD`, `Custom Cursor`, `Community & Gaming Showcase`, `Admin Roster`.
  - Links: **Live Preview** (`https://nocterra-teal.vercel.app/`) + **GitHub Repo** (`https://github.com/AMAR12324Q34556/NOCTERRA-`).
- **Secondary / Expansion Slot:** Designed cleanly as a quiet dashed-crimson **Repo Feed Slot** (`GITHUB // AMAR12324Q34556`).
  - `js/live.js` optionally fetches `https://api.github.com/users/AMAR12324Q34556/repos?sort=pushed&per_page=4` (gracefully skipping `NOCTERRA-` if already shown).
  - If rate-limited, offline, or no additional public repos exist, renders a refined **Archive Expanding** tactical card linking directly to GitHub — never looks broken or empty!

#### 5. Skills / Loadout — *Intentional Coming-Soon Slot* (`#loadout`)
- Section eyebrow: `03 // LOADOUT`
- Heading: `Arsenal & Capabilities`
- **When `SKILLS_DATA` is empty (initial state):**
  - Renders a sleek **Calibrating Radar / Terminal Module**:
    - Concentric dashed SVG radar rings with one slow-sweeping crimson conic beam (`transform: rotate(...)` only!).
    - Center status tag: `[COMING SOON // TRANSMITTING]`
    - Clean micro-copy: *"Skill matrix awaiting calibration. Slots ready for live deployment."*
    - 4 subtle ghosted placeholder slots (`SLOT 01` – `SLOT 04`, `STANDBY`) framed in low-opacity crimson dashed hairlines so the layout has purposeful visual weight and rhythm.
- **When the user adds items to `SKILLS_DATA` later:**
  - `main.js` automatically swaps the standby module for a responsive HUD skill card grid grouped by `category` with optional `level` bar / `tags` — **zero HTML/CSS editing required**.

#### 6. Leadership Circle (`#circle`)
- Section eyebrow: `04 // LEADERSHIP`
- Compact, balanced 3-card Nocterra credits strip (no fake avatars or bios — uses crisp typographic monogram crests with the 4-point star flare):
  1. **`REX`** — `Owner` *(highlighted with subtle crimson core border + `@rexn0ir` link)*
  2. **`HARUKI`** — `Co-Founder`
  3. **`KASPER`** — `Head Admin`

#### 7. Signal / Connect Footer (`#signal`)
- Section eyebrow: `05 // SIGNAL`
- Headline: `Open Channel`
- **Big Kinetic Hover Link Rows** (full-width tactile bars with sliding crimson sweep underline + arrow nudge + `>= 60px` tap height):
  1. **Discord Direct** — `@rexn0ir` *(click copies handle + shows inline confirmation pill)*
  2. **Discord Server** — `discord.gg/DVBGTy8NtD` *(permanent invite)*
  3. **NOCTERRA Site** — `nocterra-teal.vercel.app`
  4. **Instagram** — `@rexn0ir` (`https://www.instagram.com/rexn0ir`)
  5. **GitHub** — `AMAR12324Q34556` (`https://github.com/AMAR12324Q34556`)
- **Bottom Utility Bar:**
  - Left: `© 2026 REX (@rexn0ir) · Built for Eternal Night`
  - Right: **Back-to-Top Orbital Button** (circular button ringed with SVG arc progress stroke that smooth-scrolls to `#top`).

---

### `js/data.js` Contract (Single Source of Truth)

Builders should structure `js/data.js` with these exact exports so future edits are trivial:

```js
export const PROFILE = {
  name: 'REX',
  handle: '@rexn0ir',
  role: 'OWNER // NOCTERRA',
  tagline: 'The Land of Eternal Night',
  quote: 'Same Server, Bigger Dreams.',
  founded: '2025',
};

export const SOCIAL_LINKS = {
  discordHandle: '@rexn0ir',
  discordInviteCode: 'DVBGTy8NtD',
  discordInviteUrl: 'https://discord.gg/DVBGTy8NtD',
  nocterraUrl: 'https://nocterra-teal.vercel.app/',
  instagramUrl: 'https://www.instagram.com/rexn0ir',
  githubUser: 'AMAR12324Q34556',
  githubUrl: 'https://github.com/AMAR12324Q34556',
};

export const NOCTERRA_SNAPSHOT = {
  members: 22,
  online: 17,
  pillars: ['Gaming', 'Friendships', 'Voice Chat', 'Events'],
  mottos: [
    'Play + Chat + Vibe',
    'Good People + Great Vibes + Stronger Together',
    'Different People + Same Sky',
  ],
  games: [
    'Free Fire', 'Valorant', 'Minecraft', 'eFootball',
    'Roblox', 'BGMI', 'Wuthering Waves', 'Call of Duty',
  ],
};

export const FEATURED_PROJECT = {
  name: 'NOCTERRA-',
  repoUrl: 'https://github.com/AMAR12324Q34556/NOCTERRA-',
  liveUrl: 'https://nocterra-teal.vercel.app/',
  stack: ['HTML', 'CSS', 'JavaScript'],
  primaryLanguage: 'CSS',
  pushedLabel: 'Dec 2026',
  features: [
    'Custom AI Boot Loader',
    'JARVIS-Inspired HUD',
    'Custom Cursor',
    'Gaming Universe Showcase',
    'Admin Roster',
  ],
};

/**
 * Add your skills here anytime, e.g.:
 * { category: 'Core', name: 'HTML & CSS', tag: 'UI', level: 'Active' }
 * Leaving this array empty renders the intentional [COMING SOON // TRANSMITTING] module.
 */
export const SKILLS_DATA = [];

export const LEADERSHIP_DATA = [
  { name: 'REX', role: 'Owner', isOwner: true, href: 'https://www.instagram.com/rexn0ir' },
  { name: 'HARUKI', role: 'Co-Founder', isOwner: false },
  { name: 'KASPER', role: 'Head Admin', isOwner: false },
];
```

---

## 3. 60fps Animation Choreography Spec

### Core Performance Law
- **Animate strictly compositor-safe properties:** `transform`, `opacity`, and `clip-path`.
- **Never animate:** `width`, `height`, `top`, `left`, `filter: blur(...)`, `box-shadow` continuously, or `background-position` on large layers.
- **Easing tokens:**
  - `--ease-eclipse: cubic-bezier(0.22, 1, 0.36, 1)` (decisive luxury deceleration for reveals & drawers)
  - `--ease-hud: cubic-bezier(0.16, 1, 0.3, 1)` (snappy tactical hover/exit)
- **Universal Reduced Motion Guard:**
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
    .ember-canvas, .custom-cursor, .preloader { display: none !important; }
    .reveal { opacity: 1 !important; transform: none !important; clip-path: none !important; }
  }
  ```
- **Capability Gating in JS:**
  ```js
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer   = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isMobile      = matchMedia('(max-width: 767px)').matches;
  const lowPower      = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
                        || (navigator.deviceMemory && navigator.deviceMemory <= 4);
  ```

### Choreography Inventory

| Effect | Mechanism | Spec & Caps | Active Conditions |
| --- | --- | --- | --- |
| **Ambient Crimson Embers** | Single full-viewport fixed `<canvas>` (`pointer-events: none`) | **Cap: 28 particles desktop, 14 mobile** (`dpr` clamped to `Math.min(devicePixelRatio, 1.5)`). Tiny soft-crimson/warm-bone drifting ash flecks rising slowly with gentle sinusoidal drift. **Paused on `visibilitychange`** (`document.hidden`) via canceling `rAF`. | Disabled when `reducedMotion`. Drops to 8 static/slow flecks on `lowPower`. |
| **Eclipse Orbital SVG Rings** | Inline SVG around `rex.png` + radar rings in Loadout | Pure CSS `@keyframes rotate360`: outer ring `60s linear infinite`, inner dashed counter-ring `38s linear infinite reverse`. Uses `transform: rotate(...)` only. | Disabled animation under `reducedMotion` (remains statically visible). |
| **Hero Entry & Kinetic Wordmark** | CSS `clip-path` + `translateY` stagger + micro chromatic glitch | Preloader finishes → `0ms`: badge & portrait scale `1.04 → 1.0`; `120ms`: `REX` slides via `clip-path: inset(0 0 0 0)` with one brief (`260ms`) subtle crimson edge flash (`text-shadow` static step toggle, no infinite jitter); `260ms`: quote + copy-pill; `380ms`: CTAs. | Immediate final state under `reducedMotion`. |
| **Scroll-Reveal Stagger** | `IntersectionObserver` (`threshold: 0.14`, `rootMargin: '0px 0px -6% 0px'`) | Adds `.is-visible` once (then `unobserve()`). Siblings stagger via `style="--i: 0..n"` (`transition-delay: calc(var(--i) * 55ms)`). Animates `opacity: 0 → 1` and `transform: translateY(20px) → 0`. | All devices; skipped under `reducedMotion`. |
| **Scroll-Linked Hairline & Parallax** | Single passive `scroll` listener gated by `rAF` tick flag | Updates CSS custom property `--progress` (`0..1`) on header hairline (`scaleX`) & subtle `transform: translate3d(0, y, 0)` parallax on hero portrait (`0.12×` speed, clamped `±48px`) and Nocterra banner (`0.08×` speed, clamped `±32px`). | Hairline everywhere; parallax disabled on `reducedMotion` & reduced on `isMobile`. |
| **Card Spotlight + 3D Tilt + Magnetic CTAs** | Pointer tracking inside `rAF` | **Spotlight:** sets `--mx`/`--my` on card for radial-gradient border/surface shimmer (pseudo-element opacity toggle only). **3D Tilt:** max `±4deg` `perspective(900px) rotateX/Y` with smooth spring reset on `pointerleave`. **Magnetic:** primary buttons nudge max `±5px` toward cursor. | **Strictly `finePointer && !reducedMotion`** — zero jank or stuck hover on touch screens! |
| **Custom Crimson Reticle Cursor** | Fixed lightweight DOM pair (inner 4-point dot + lagged outer thin ring via `rAF` lerp `0.18`) | Expands smoothly (`scale(1.8)`) on `a, button, [data-magnetic]`; switches subtle bracket tint on `[data-copy]`. Hides native cursor only inside `.has-custom-cursor` (added by JS after first `pointermove` so keyboard/touch never lose cursor!). | **Strictly `finePointer && !reducedMotion`**. |
| **Kinetic Text Shimmer & Scanline Pulse** | CSS pseudo-element sheen (`linear-gradient` sliding via `transform: translateX`) | Very restrained: single ultra-slow ambient scanline sweep inside hero/preloader (`8s linear infinite` opacity `0.06`) + hover sheen across `REX` wordmark and primary signal links. | Disabled under `reducedMotion`. |
| **Games Universe Marquee** | Duplicated track inside `overflow: hidden` | Pure CSS `transform: translateX(-50%)` (`34s linear infinite`), `pause` on `:hover`/`:focus-within`. | Falls back to clean wrapping chip grid under `reducedMotion`. |

---

## 4. Mobile-First Responsiveness & Performance Checklist

### Breakpoints (Mobile-First `min-width`)

| Tier | Range | Key Layout Behavior |
| --- | --- | --- |
| **Mobile (Base)** | `320px – 767px` | Single-column stack; Hero portrait sits framed cleanly behind/above bottom-anchored text stack with rich bottom obsidian gradient scrim; header shows brand + hamburger drawer; pillars `2×2` grid; Loadout ghost slots `2×2`; games marquee tight gap; compact footer links. |
| **Tablet** | `768px – 1023px` | Hero shifts to balanced split/centered overlay; pillars `4×1` or `2×2`; archive card comfortable 2-col metadata; Leadership `3×1` strip. |
| **Desktop** | `1024px – 1440px+` | Full editorial split hero (copy left, orbital-framed `rex.png` right); full inline glass nav bar; hover spotlight/3D tilt/magnetic/reticle enabled via `pointer: fine`; max container `1200px`. |

### Mandatory Checklist (Verify Before Ship)

- [ ] **Touch Targets:** Every link, button, nav item, copy-pill, and drawer trigger has `min-height: 44px; min-width: 44px` (with visual padding preserving sleek HUD look).
- [ ] **Viewport Height:** Use `min-height: 100svh` (with `100vh` fallback right before) on Hero so iOS Safari / Android Chrome URL bars never cause jumping or clipped CTAs.
- [ ] **Horizontal Overflow:** Set `overflow-x: clip` (NOT `hidden`, which breaks `position: sticky`) on `html, body` or main wrapper; verify zero horizontal scroll at `320px`, `375px`, `768px`, `1280px`, `1440px`.
- [ ] **Zero CLS (Exact Intrinsic Dimensions):**
  - `images/rex.png`: `width="1200" height="1200"` + `fetchpriority="high" decoding="async"` (LCP candidate — **do NOT lazy-load**).
  - `images/nocterra_banner.png`: `width="2048" height="768"` + `aspect-ratio: 8 / 3` + `loading="lazy" decoding="async"`.
  - `images/nocterra_profile.png`: `width="1254" height="1254"` + `aspect-ratio: 1 / 1` + `loading="lazy" decoding="async"`.
- [ ] **Image Weight Optimization Note (Recommended Follow-Up):** Current source PNGs total **4.83 MB** (`nocterra_banner.png` 2.12 MB, `nocterra_profile.png` 2.15 MB, `rex.png` 562 KB). Converting copies to **WebP** (`q=82`, banner capped `1600w`, profile capped `320w`, portrait `1200w`) via `<picture>` will cut image transfer by **~85–92%** (< 400 KB total) with indistinguishable visual quality! Builders should keep `<img src="images/*.png">` intact if no WebP assets exist yet, OR wire `<picture>` once generated.
- [ ] **Offscreen Rendering Cost:** Apply `content-visibility: auto; contain-intrinsic-size: auto 480px;` to below-the-fold sections (`#nocterra`, `#archive`, `#loadout`, `#circle`, `#signal`).
- [ ] **Accessibility Basics:**
  - Skip-to-content link (`Skip to main content`) visible on `:focus-visible`.
  - Distinct `:focus-visible` crimson outline (`2px solid #FF6B77; outline-offset: 3px`).
  - Proper `aria-label` on icon buttons, `aria-expanded` + `aria-controls` on mobile drawer, `aria-live="polite"` toast for `@rexn0ir` copy feedback, descriptive `alt` text on all 3 images.
  - External links carry `rel="noopener noreferrer"`.
  - Contrast verified against the matrix in Section 2 (`#8F7A7C` floor).
- [ ] **Code Weight Check:** Confirm total gzipped HTML + CSS + JS stays **< 25 KB** before final handoff.
- [ ] **Fact Integrity Audit:** Confirm zero fabricated bio paragraphs, zero fake stats/skills, accurate links (`DVBGTy8NtD`, `nocterra-teal.vercel.app`, `instagram.com/rexn0ir`, `github.com/AMAR12324Q34556`), and exact 8 games + 3 leaders (`REX`, `HARUKI`, `KASPER`).
