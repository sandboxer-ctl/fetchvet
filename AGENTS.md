# Cageside engineering contract

## Product
- Product name is exactly `cageside`.
- This is a mobile/tablet veterinary ER treatment-sheet and AI clinical-documentation app, not an EMR, practice-management system, or client portal.
- Treatment sheet and clinician-approved clinical documentation are the core workflows.
- The Whiteboard patient card is the visual source of truth. Patient cards on other pages must match its layout, typography, and weight placement unless the user explicitly requests a difference.

## User interface constraints
- Do not add visible words, labels, badges, icons, navigation items, or decorative elements unless explicitly requested.
- Preserve existing labels and content when a request is limited to visual styling.
- Keep the existing pastel-blue / near-white visual direction and Arial UI typography.
- Design and test for mobile and tablet first.
- Never make unrelated UI changes while fixing a specific issue.

## CSS engineering rules
- Inspect the rendered DOM, selector specificity, source order, media queries, and computed styles before changing CSS.
- Do not append another override block as the default repair strategy.
- Prefer one authoritative component stylesheet/rule set; remove obsolete rules only after checking that no component uses the selector.
- Avoid broad selectors that resize every SVG or flatten every button.
- Do not introduce CSS cascade layers until the legacy unlayered stylesheet has been deliberately migrated; unlayered declarations outrank normal layered declarations.
- Any necessary `!important` must be scoped to the component and justified by a documented legacy conflict.
- Keep layout borders, shadows, radii, and spacing consistent; avoid decorative nested borders.

## Clinical safety
- AI may draft, summarize, organize, and flag missing information for clinician review.
- AI must never independently prescribe, alter medication doses, or mark a treatment as administered/completed.
- Clinical facts must come from documented source data; never invent vitals, exam findings, or results.

## Delivery
- Run the project build and tests after changes.
- Use isolated preview deployments only. Never deploy to production unless the user explicitly authorizes it.
- Report what was actually tested. Do not claim visual/device QA unless screenshots or a real device were inspected.
- For shared CSS, navigation, or patient-card changes, request an independent read-only review when an agent runner is available. The reviewer must return evidence and file/line references, not just an approval.
