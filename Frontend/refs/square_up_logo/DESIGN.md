# Design System Strategy: Neon Geometric Minimalism

## 1. Overview & Creative North Star
**Creative North Star: "The Digital Monolith"**

This design system eschews the cluttered, hyper-expressive tropes of traditional gaming interfaces in favor of an elite, "Editorial Web3" aesthetic. It is defined by radical geometry, razor-sharp edges (0px border radius), and a sophisticated hierarchy of dark tones punctuated by high-frequency neon accents. 

By utilizing **intentional symmetry** and **absolute square forms**, the system creates a sense of immutable digital logic. We break the "standard template" feel by avoiding rounded corners entirely and replacing traditional structural lines with tonal layering. The experience should feel less like a game and more like a high-end financial terminal for a digital-native combat simulator.

---

## 2. Colors
The palette is built on a foundation of deep, astronomical blues (`surface`) and aggressive neon highlights. 

### The Palette Logic
- **Primary (`#a1faff`):** Use for active states and critical game-state information (e.g., current player status).
- **Secondary (`#ff51fa`):** Used for antagonistic forces or high-energy power-ups.
- **Tertiary (`#f3ffca`):** Lime accents reserved for success states, health bars, or "Ready" indicators.
- **Surface Tiers:** Use `surface_container_lowest` (#000000) for the most recessed "void" areas and `surface_container_highest` (#1d2635) for active interactive modules.

### Core Visual Rules
- **The "No-Line" Rule:** 1px solid borders are strictly prohibited for sectioning. Define boundaries through shifts in surface containers. For example, a combat log should be a `surface_container_low` block sitting directly on the `background` without a stroke.
- **Signature Textures:** Utilize subtle linear gradients (e.g., `primary` to `primary_container`) for main action buttons. This provides a "digital glow" that feels premium rather than flat.
- **The "Glass & Gradient" Rule:** Floating HUD elements should utilize the `surface_variant` with a `backdrop-blur` of 12px-20px. This allows the dark gameplay background to bleed through, creating a sense of sophisticated depth.

---

## 3. Typography
The system uses a high-contrast pairing of **Space Grotesk** for technical data and **Manrope** for readability.

- **Display & Headlines (Space Grotesk):** These are the "hero" elements. The wide tracking and geometric construction of Space Grotesk reinforce the "Digital Monolith" theme. Use `display-lg` for round numbers or high-score announcements.
- **Body & Titles (Manrope):** A clean, workhorse sans-serif. It provides a necessary grounding to the more aggressive headline font.
- **Labeling:** All labels (`label-md`) should be set in Space Grotesk, uppercase, with +5% letter spacing to evoke a tactical, military-grade interface.

---

## 4. Elevation & Depth
In this design system, depth is a matter of light and tone, not shadows.

- **The Layering Principle:** Stack surfaces to create focus. An "Inventory Square" should be `surface_container_highest` placed on a `surface_container_low` background. This creates a "soft lift" that feels architectural.
- **Ambient Glows:** Traditional black drop shadows are forbidden. If an element must "float," use a subtle glow: a shadow with a 24px blur, 10% opacity, using the `primary` or `secondary` token color. This simulates the light emitted from neon UI elements hitting the dark surface.
- **The Ghost Border Fallback:** If accessibility requires a container edge, use the `outline_variant` at 15% opacity. It should be felt, not seen.
- **Geometric Rigidity:** All containers must maintain a 1:1 aspect ratio where possible. The "fighters" are represented as simple squares; do not soften them with icons or portraits unless absolutely necessary.

---

## 5. Components

### Buttons (The Tactical Core)
- **Primary:** High-contrast square blocks using a `primary` to `primary_container` vertical gradient. Text is `on_primary`, bold, uppercase Space Grotesk.
- **Secondary:** Transparent background with a `ghost border` (outline-variant at 20%). On hover, the background fills with a 10% opacity `primary` tint.
- **Symmetry:** Action buttons must be centered at the bottom of the viewport, flanking the central "Fighter" representation.

### Health & Energy Bars
- **Style:** Segmented blocks rather than smooth gradients. Use the `tertiary` (Lime) for health. Avoid rounded ends; each segment must be a sharp rectangle.
- **Spacing:** Use 2px gaps between segments to maintain the geometric grid.

### Square Fighter Icons
- **Primary State:** A solid `surface_container_highest` square with a 2px `primary` (Cyan) "Ghost Border."
- **Active/Selected State:** The border increases to 4px and gains an ambient glow of the same color.

### Input Fields
- **Design:** Minimalist underlines or full-bleed `surface_container_low` blocks. No rounded corners. Helper text uses `label-sm` in `on_surface_variant`.
- **Error State:** The underline or container border shifts to `error` (#ff716c) with a subtle `error_container` glow.

---

## 6. Do's and Don'ts

### Do
- **Do** lean into extreme symmetry. The UI should feel balanced and intentional.
- **Do** use uppercase for all labels and headers to maintain a "tactical" feel.
- **Do** allow for significant "negative space" using the `background` color to let the neon elements breathe.
- **Do** use 0px border radius on everything. No exceptions.

### Don't
- **Don't** use standard Material Design drop shadows. They look "cheap" in a high-end dark-mode interface.
- **Don't** use 1px solid white or high-contrast borders; they break the immersion of the "Digital Monolith."
- **Don't** mix geometric shapes. Avoid circles, triangles, or hexagons. The square is our primary unit of measure.
- **Don't** use decorative icons. Let typography and color gradients communicate function.