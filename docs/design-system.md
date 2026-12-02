# TripNova UI/UX Design System

A modern, trending 2026 **Tourism & SaaS Travel Management** design system synthesizing storefront conversion patterns from leading tour marketplaces (**Klook**, **TourRadar**, **Airbnb Experiences**) and operational control dashboards.

## 1. Brand Identity
- **Website Name:** TripNova
- **Tagline:** Holidays & Tours
- **Logo Assets:**
  - Inline React component: [BrandLogo.jsx](file:///c:/Users/work/Desktop/Tour%20and%20Travel%20mangement%20system/frontend/src/components/BrandLogo.jsx)
  - Standalone SVG mark + wordmark: [logo.svg](file:///c:/Users/work/Desktop/Tour%20and%20Travel%20mangement%20system/frontend/public/logo.svg)
  - Favicon SVG: [favicon.svg](file:///c:/Users/work/Desktop/Tour%20and%20Travel%20mangement%20system/frontend/public/favicon.svg)

## 2. Color Tokens ([index.css](file:///c:/Users/work/Desktop/Tour%20and%20Travel%20mangement%20system/frontend/src/index.css))
| Token / Role | Hex | Usage |
| :--- | :--- | :--- |
| Midnight Obsidian (`--color-tn-obsidian`) | `#0B1120` | Hero dark vignettes, Admin SaaS sidebar, dark footer, telemetry showcase |
| Deep Slate (`--color-tn-slate-dark`) | `#0F172A` | Primary headings, secondary dark buttons, PDF header banner |
| Ocean Emerald-Teal (`--color-tn-teal`) | `#0D9488` | Active badges, route trails, timeline nodes, interactive borders, brand emphasis |
| Deep Teal (`--color-tn-teal-dark`) | `#0F766E` | Dark gradients, hover accents, PDF section headers |
| Cyan Glow (`--color-tn-cyan`) | `#06B6D4` | Animated gradient paths and shimmer rings |
| Sunset Terracotta (`--color-tn-coral`) | `#F97316` | High-conversion CTAs (`Book`, `Search`, `Create`), low-seat scarcity chips |
| Warm Alabaster (`--color-tn-canvas`) | `#FAF9F6` | Global storefront background surface |
| Crisp Border (`--color-tn-border`) | `#E2E8F0` | Card hairlines and table dividers |

## 3. Storefront & Admin Architecture
1. **Responsive Full-Width Layout (`.tn-container`):** Fluid `width: 100%; max-width: 100%` containers with viewport-scaled gutters (`clamp(1rem, 3vw, 3.5rem)`) fill mobile, laptop, and `1920px+` widescreens smoothly without narrow center margins.
2. **Chromeless Auth Pages Only:** `/login` and `/register` render without storefront navbar or footer chrome using full-bleed 50/50 split auth panels (`AuthSplitShell`) and minimal inline links (`BrandLogo` -> `/`, `← Back to Home`).
3. **Storefront Header & Midnight Footer:** Sticky `glass-panel` nav with single-occurrence auth buttons (`Sign In` / `Register`), responsive mobile drawer, and 3-column dark obsidian footer render on `/`, `/destinations`, `/packages`, `/checkout/:id`, `/booking-success/:id`, `/account/profile`, `/account/bookings`, `/about`, and `/contact`.
3. **Animated Graphical Hero & Telemetry:** Stacked cross-fade Ken Burns photography, single frosted search pill bar (`Search Tours →`), and desktop slide progress switcher.
4. **Interactive SVG Journey Diagram:** `AnimatedJourneyGraphic` with clickable vector route waypoints (`animate-dash-flow`), dark telemetry window, and synchronized 4-step breakdown.
5. **Direct Portal Login & Split Auth Showcase:** Customers can sign in directly from `#landing-login` or use the modern split `/login`, `/register`, and `/account/profile` pages with strength bars and show/hide password toggles.
6. **High-Detail Catalog & Itinerary Timeline:** `CardGridSkeleton` / `TableSkeleton` shimmer loading states, INR quick-budget presets on `/packages`, sticky section quick-jump anchors, vertical gradient itinerary timeline, and live seat progress bars per departure date.
7. **Modern SaaS Admin Console:** Persistent `#0B1120` collapsible sidebar grouped into **Overview**, **Catalog & Fleet**, and **Operations & CRM**, live Booking Retention Ratio visualization on `/admin`, table skeletons, and clean single-action page headers.

## 4. Local Bundled Travel Photography
- `/images/hero-alpine.jpg`
- `/images/dest-alpine-valley.jpg`
- `/images/dest-coastal-bay.jpg`
- `/images/dest-heritage-lake.jpg`

## 5. Motion & Accessibility
- Cursor pointer applied globally across interactive links, clickable cards, and buttons (`cursor: not-allowed` on disabled fields/buttons).
- Full `@media (prefers-reduced-motion: reduce)` fallbacks disable continuous keyframe animations and scroll transitions cleanly.
