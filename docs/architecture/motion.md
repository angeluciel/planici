# Motion guidelines

Status: **approved** by the owner, 2026-12-15.

Motion explains a change: where something came from, or that a press registered. If it explains nothing, leave it out.

## Durations

| Tier | Duration | Use |
| --- | --- | --- |
| Micro | 100 ms; up to 150 ms when something travels | Hover, press and focus; checkbox, switch, button. 100 ms for color and opacity, 150 ms for a moving part such as a switch thumb. |
| Standard | 200 ms | Anything that opens, closes or changes the layout: dropdown, dialog, popover, side card, sidebar width. |
| None | 0 ms | Keyboard-driven changes that repeat quickly (moving through a list, typing in a search), and content that only replaces a skeleton. |

Nothing in the interface takes longer than 200 ms, except loading indicators and gestures, which follow the finger and settle with a spring.

## Movement

- **Entering:** fade in and grow from 96%. Never grow from 0.
- **Leaving:** the same movement reversed, in the same tier.
- **Origin:** a dropdown or popover grows from its trigger; a dialog from its own center.
- **Easing:** ease-out for entering and leaving. No linear, except for spinners; no ease-in, which feels late.
- **Springs:** for gestures and for what the user can interrupt. Set them by visual duration, so they fit the tiers. Bounce is 0 for text and dialogs, and at most 0.15 for small cards.
- **Properties:** animate opacity and transform. Width or height only when neighbors must move along, as in the sidebar and the list card.
- **Interruption:** closing something that is still opening starts from where it is, without a jump.

## Reduced motion

Everything that changes size or position needs a reduced version: a 100 ms fade, or no transition. Color and opacity changes may stay. Loading indicators stop moving but remain visible.

## In code

- **CSS transitions** for micro-interactions: `transition-colors duration-100 ease-out`. Name the property; avoid `transition-all`.
- **Motion** (`motion/react`) for what enters and leaves: `AnimatePresence` plays the exit before removal, and `useReducedMotion` selects the reduced version. With CSS, use `motion-reduce:`.

```tsx
const reducedMotion = useReducedMotion();
const hidden = { opacity: 0, scale: reducedMotion ? 1 : 0.96 };
const transition = {
	duration: reducedMotion ? 0.1 : 0.2,
	ease: "easeOut",
} as const;
```

## Where the app differs today

Not bugs. Align each one when its component is next changed.

| Component | Today | Guideline |
| --- | --- | --- |
| Switch thumb | 100 ms | 150 ms |
| Sidebar width | 150 ms | 200 ms |
| List card width | 180 ms spring | 200 ms |
| Dropdown | spring set by stiffness and damping | spring set by visual duration, 200 ms |
| Button | `transition-all`; press and hover spring with no reduced version | named properties; no scaling under reduced motion |
| Swipe row | spring with no reduced version | no transition under reduced motion |
| Sheet | no transition | 200 ms, sliding from the bottom edge |
| Dialogs | no transition | SPEC-0020 |
