# UX brief: <feature>

Fill this in before building any screen or feature with more than one control.
Keep it under one page. The owner approves it before code starts.

## Users
Who uses this, on what device, how often. <e.g. "Team leads, mostly on phones between meetings, daily.">

## Top tasks (max 3, in order)
1. <the task most users come here to do>
2. <...>
3. <...>

## Familiar reference
Name 1-2 well-known products whose screen does the same job, and what we copy from them.
<e.g. "Linear issue list: one row per item, actions in a ... menu on the right.">
New users should recognise the layout without learning it.

## Wireframe, then variants
1. **Wireframe** at `/mocks/<feature>/wireframe`: grey boxes and real labels only, no colour. Agree the
   structure (what is on the screen, in what order) before any styling.
2. **3 variants** at `/mocks/<feature>/a`, `/b`, `/c`, built with the real UI kit and fake data. Each one
   changes something that matters (layout, where actions live, how much is shown), not just colours.
   Each file exports `note`: one line on what makes it different.
3. **Pick or combine.** The owner picks parts from each. Record it here:

| Part | From | Why |
|---|---|---|
| <e.g. list layout> | <a> | |
| <e.g. actions> | <c> | |
| Missing in all variants | | <what to add> |

## Psychology used (only for onboarding, pricing, retention, notifications)
Principle from `growth-psychology.md` (standards-kit:ux-process-standard), and the true fact it rests on. None used: write "none".

## Shown vs hidden
| Shown on the screen | Behind "more", a detail screen, or settings |
|---|---|
| <controls for the top tasks only> | <everything else, with where it lives> |

Rule: anything not in the top tasks is hidden by default. Name where each hidden item lives.

## First run
What a new user sees with no data, and the one action that gets them started (empty state).

## Screen budget
Add each new route to the screen budget file (`ui-budget.json`). Defaults: 6 controls at 375 px, 10 at 1280 px,
one primary button per screen. A choice group (radios, segmented buttons) counts as one control.
Over budget: group or hide first (sections, "more", detail screen). Raising a budget needs the
owner's explicit OK for that number, written in the table; a reason alone is not enough.

| Route | Mobile | Desktop | Reason if above default | Owner OK (date) |
|---|---|---|---|---|
| <path> | <n> | <n> | | |

## Done means
`npm run budget` passes, screenshots at 375 and 1280 checked, every icon from the icon registry.
