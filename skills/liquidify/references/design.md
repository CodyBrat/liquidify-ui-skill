# Design: using glass well

Glass draws the eye. Used for everything, it turns a page into mush; used for the controls, it
makes them feel like objects you can press.

## Where glass goes

- **Glass is for controls:** buttons, the navbar or dock, tabs, toggles, sliders, inputs, small
  cards, menus, dialogs, toasts, badges.
- **Panels are plain:** page sections, sidebars and layout containers are ordinary surfaces.
  Never make a sidebar or a whole page section out of a glass card.
- **Clear glass needs something behind it:** imagery, colour, a hero. Over a flat empty panel it
  reads as a grey pill. Use tinted glass there.
- **Tinted glass** is the right choice on plain backgrounds and for the main action, where you
  want one strong colour.

## Sizes

Row heights come from a size prop, never from ad-hoc heights or scaling:

| Size | Height | Use |
|---|---|---|
| sm | 32 px | Compact toolbars, icon buttons in dense UI |
| md | 40 px | The default for buttons, tabs, groups |
| lg | 48 px | Primary actions, search fields, selects |

- Switches are 22, 28 or 36 px tall.
- Checkboxes are 18, 22 or 28 px.
- Badges are about 22 px tall and hold one short word.

## Spacing

- Keep **separate glass controls at least 8 px apart**. Under about 6 px they read as one body
  (or melt into one, if you built melting).
- A starting rhythm: 8 px between controls in a row, 12 px between rows, 16 px padding inside a
  panel, 12 px between panels.
- The gap between groups should be at least twice the gap inside a group.
- Put labels on the leading edge of a panel and values on the trailing edge.

## Choosing a control

- **Select:** choosing a value in a form.
- **Dropdown menu:** a few plain actions.
- **Menu:** actions with checkboxes or radios, submenus, or a fixed side.
- **Popover:** a little more about one control.
- **Dialog:** only for a task the page must wait for, or before something that cannot be undone.
- **Slide to confirm:** only for a routine action a stray tap must not trigger. Not for things
  that are easily undone.

## Dialog copy

- The title says what happened or what will happen.
- At most three answers, each a verb ("Delete", "Keep editing").
- "Cancel" is always the way out and never the main action.
- Use the destructive style only for an answer that destroys something the user did not choose
  to destroy.

## Accessibility

- **The canvas is `aria-hidden`.** The real element carries the role, name, focus and keys.
- **Icon-only controls** need an `aria-label`.
- **Text contrast:** text colour follows `data-glass-tone` (light text on dark glass, dark on
  light). Check it over the brightest part of what sits behind clear glass.
- **Focus:** every control shows a visible focus ring. Draw it on the host. The glass canvas
  draws no focus.
- **Reduced motion:** springs stand still, nothing swells, lenses jump, dialogs only fade.
- **Reduced transparency** (`prefers-reduced-transparency: reduce`): use tinted glass everywhere,
  or turn the glass off and keep the CSS look.

## Performance

- The loop stops when nothing moves. A still page costs nothing.
- The picture of the page is painted on change, not every frame. Only `live` glass repaints
  every frame.
- Off-screen glass is not drawn.
- Keep the device pixel ratio at most 2.
- Prefer tinted glass for things that move across the page.
