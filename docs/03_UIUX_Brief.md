# ScamGuard - UI/UX Brief

## 1. Experience goals

- Help users pause and assess a message without implying certainty where evidence is weak.
- Keep the scan flow short and make the result easy to understand.
- Explain privacy at the point where a user submits data.
- Make real local history distinct from sample dashboard data.
- Provide clear navigation between scanning, overview, history, insights, and settings.

## 2. Information architecture

The public landing page routes into a guest workspace with a persistent responsive sidebar and top navigation.

| Screen | Purpose |
|---|---|
| Landing | Explain ScamGuard and direct users to scan or workspace. |
| Overview | Show saved-result totals, seven-day activity, risk distribution, and recent analyses; sample fallback is used when there is no local history. |
| Message scanner | Collect message source and text, submit to the API, and show a result. |
| Analysis history | Search/filter locally saved result metadata and clear it. |
| Security insights | Present safety guidance and scam-awareness content. |
| Settings | Manage theme, local history retention, local data clearing, and view API status/URL. |

## 3. Scanner interaction

1. The scanner has SMS/WhatsApp source options, a message textarea, character count, example-message buttons, and an Analyze action.
2. The form validates blank and too-short content before sending.
3. During submission, the button is disabled and a loading indicator is shown.
4. On success, the result card displays:
   - Safe, Suspicious, or Uncertain status.
   - Confidence, when provided.
   - Explanation and assistant reply.
   - Classifier indicators, when provided.
   - A cautious next step for uncertain outcomes.
   - An external-processing notice when applicable.
5. API and validation errors are shown inline and announced through an alert region.

Message content is sent only when Analyze is submitted. The scanner does not store message text in local history.

## 4. Overview and history

- The overview uses local saved results for counts, the last-seven-calendar-day activity chart, risk distribution, and recent rows.
- Up to 100 records are stored in the browser. The empty-history state uses clearly labeled sample data.
- Saved timestamps are displayed in the browser's local timezone, with seconds and timezone information.
- The history screen states which metadata is stored and supports classification filtering, source search, and clearing.
- Clearing or disabling history removes the local result metadata.

## 5. Visual and interaction conventions

- Dark theme is the default; a light theme is available.
- Risk colors are used consistently: green for Safe, red for Suspicious, and amber for Uncertain.
- Cards and tables create a consistent dashboard hierarchy.
- Route transitions use brief motion; responsive navigation collapses to a mobile menu.
- Form labels, button names, visible focus behavior, and live error text should remain available to keyboard and assistive-technology users.

## 6. Copy and safety language

- Prefer “assessment,” “potential scam,” and “verify independently” over absolute claims.
- Uncertain does not mean Safe.
- Do not imply that the model validates the sender or establishes link safety.
- Disclose that external providers may process a redacted message when configured.
- Keep sample analytics clearly labeled as sample data.
