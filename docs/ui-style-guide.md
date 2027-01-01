# UI style guide

Rules for interactive controls, labels, and attention markers. For SVG art, see `docs/art-style-guide.md`.

## Dialog screens

The shop, closet, and minigame screens share the fixed dialog layout built by `src/ui/dialog-layout.ts`: a header with the top-left arrow-left back button, the title, and decorative sparkles, with the screen content centered below. Use that shared layout for any new dialog screen: keep the back button icon-only with a screen-specific leave test id and an accessible label/tooltip matching where it leads (`backToRoom` by default, or a destination-specific key for multi-step dialogs such as the Pet Exchange chooser or Settings), and keep the header fixed above the content instead of adding a bottom back button. An optional edit action sits directly after the dialog title in the same header line, as the Closet's Pet-name edit icon does. Every dialog header uses the shared top row alignment: the back button sits at the same Room-relative inset, size, and vertical center as the main screen's play and shop action buttons (4% of the Room width and height), including the full-screen Settings overlay which matches that row from the Room behind it, so the back button takes the play button's place on the upper action row. Dialog-opening controls and the shared back button activate on `click` after the pointer/tap ends, never on `pointerdown`, so a screen change cannot re-render under a live touch and let its trailing click hit a control on the new screen.

For the Closet and Makeup Mirror, place category controls in a vertical rail on the left
of the shared close-up Pet stage. Category controls are icon-only or swatch-only and use
the existing localized category name for `aria-label` and `title`; their artwork is
decorative. Outfit cards and Mirror palette options remain in a horizontally scrollable
row below the close-up area.

The Shop category rail is a horizontally scrollable, non-wrapping tab row at the top of
its content. Shop cards use a responsive, vertically scrollable grid below the tabs.

## UI shadows (buttons and labels)

Every interactive button and label must stand out from the room background with a soft shadow:

- **Buttons and pill labels** (action buttons, language selector, prompt cards): a 2–3px solid bottom edge in the border color plus a soft drop shadow, e.g. `box-shadow: 0 2px 0 #ffb3c6, 0 4px 8px rgba(107, 58, 78, 0.18)`.
- **Pressed state**: the solid edge shrinks to 1px and the element moves down 2px.
- **Text on the background** (coins): a subtle `text-shadow: 0 1px 2px rgba(107, 58, 78, 0.25)`.
- **Bubbles** (prompt, desire, egg hint): a soft drop shadow `0 3px 8px rgba(107, 58, 78, 0.18)`. The egg hint is anchored inside the egg wrapper at the egg's top-right, above the shell, so it pans with the egg and stays fully inside the viewport.
- Shadow color is always a translucent plum (`rgba(107, 58, 78, …)`), never black.

## Highlight color (unread / attention)

The single highlight color for attention markers (e.g. the unread dot on the todo-list button) is **`#ff5c8a`** — a saturated pink that stands out against the pastel palette without introducing a new hue family.

- Use it only for small attention markers (dots, badges), never for large fills.
- Pair it with a white border and a soft `rgba(255, 92, 138, 0.35)` glow so it reads on any background.
- A gentle pulse animation (`scale 1 → 1.15`) draws the eye without being loud.
- Do not use `#ff5c8a` for regular buttons or text; those stay in the softer `#ff8fab` / `#ffb3c6` range.
