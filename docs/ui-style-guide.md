# UI style guide

Rules for interactive controls, labels, and attention markers. For SVG art, see `docs/art-style-guide.md`.

## UI shadows (buttons and labels)

Every interactive button and label must stand out from the room background with a soft shadow:

- **Buttons and pill labels** (action buttons, pet name, language selector, prompt cards): a 2–3px solid bottom edge in the border color plus a soft drop shadow, e.g. `box-shadow: 0 2px 0 #ffb3c6, 0 4px 8px rgba(107, 58, 78, 0.18)`.
- **Pressed state**: the solid edge shrinks to 1px and the element moves down 2px.
- **Text on the background** (coins): a subtle `text-shadow: 0 1px 2px rgba(107, 58, 78, 0.25)`.
- **Bubbles** (prompt, desire, egg hint): a soft drop shadow `0 3px 8px rgba(107, 58, 78, 0.18)`.
- Shadow color is always a translucent plum (`rgba(107, 58, 78, …)`), never black.

## Highlight color (unread / attention)

The single highlight color for attention markers (e.g. the unread dot on the todo-list button) is **`#ff5c8a`** — a saturated pink that stands out against the pastel palette without introducing a new hue family.

- Use it only for small attention markers (dots, badges), never for large fills.
- Pair it with a white border and a soft `rgba(255, 92, 138, 0.35)` glow so it reads on any background.
- A gentle pulse animation (`scale 1 → 1.15`) draws the eye without being loud.
- Do not use `#ff5c8a` for regular buttons or text; those stay in the softer `#ff8fab` / `#ffb3c6` range.
