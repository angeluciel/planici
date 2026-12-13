---
name: ui-verify
description: Screenshot, review and fix loop for UI work in apps/web. Use after building or changing any component, screen or style, and before reporting UI work as done. Covers stories, screenshots in both themes and locales, the visual checklist and the evidence to report.
---

# UI verify

The rendered result is what gets judged, not the code. UI work is not done without screenshots
from this turn that you opened and checked.

## 1. Before editing
- Find what exists first: `docs-list` and `docs-show` (Storybook MCP), then `apps/web/src/components/`.
  Reuse or extend; never re-create a component that exists.
- Know the target. With a Figma link or node id, use `figma-to-component`. Without one, use the nearest
  existing story or screen plus the spec's acceptance criteria.
- Colors only through semantic tokens (`apps/web/src/styles/tokens/semantic/*`). The post-edit hook rejects
  raw and primitive colors: fix the code, never silence the rule. Add a missing token to the semantic
  layer and report it.

## 2. Story
- Each component you add or change has `<name>.stories.tsx` next to it, in the format of
  `src/components/ui/button.stories.tsx`.
- One story per variant and per state it can show: loading, empty, error, disabled, success.
  Props and fixtures only, no API calls. Portuguese fixture text, no real personal data.

## 3. Screenshot
1. Check that Storybook answers at http://localhost:6006. If not, start `pnpm --filter web storybook`
   in the background.
2. Get story links with `stories-preview`, or `stories-find-by-component` for one component.
3. Open each changed story with `browser_navigate` at
   `http://localhost:6006/iframe.html?id=<story-id>&viewMode=story&globals=theme:<light|dark>;locale:<pt-BR|en-US>`
   and save `browser_take_screenshot` to `.screenshots/<story-id>-<theme>-<locale>.png`.
4. Shoot light + pt-BR for every changed story, and dark + en-US for at least its default story.
   Use `browser_resize` to 375 px wide for anything that changes layout on mobile.
5. Open every screenshot with Read. A screenshot you did not look at does not count.

## 4. Review
Compare with the target and list every mismatch before changing anything:
- Spacing and alignment: consistent gaps, aligned edges.
- Hierarchy: one clear primary action; headings, body and secondary text read in that order.
- Theme: every element changes correctly in dark; nothing ends light-on-light or dark-on-dark.
- Text: no overflow or clipping in either locale; truncation only where intended.
- States: empty gives guidance, error says what to do, disabled looks disabled, loading keeps the layout.
- Interaction: hover, active and focus-visible styles exist (check hover with `browser_hover`);
  focus uses `border-focused`.
- Icons and assets: right icon, right size, aligned with the text.

## 5. Fix and repeat
Fix the mismatches, screenshot the affected stories again, check again. Stop after 3 rounds and report
what is still off instead of looping.

## 6. Tests and report
- Run `pnpm --filter web test:storybook`, or `test-run` for the changed stories. Accessibility
  violations count as failures.
- Report: stories checked, screenshot paths, mismatches fixed, anything still off, test output tail.