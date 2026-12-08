<div align="center">

<a href="https://techmines.github.io/"><img src="public/logo-lockup.svg" alt="Nexora by TECHMINES" height="84" /></a>

# Nexora

**Pre-disaster resilience intelligence for industrial facilities — risk, losses, insurance gaps and response readiness, every number traceable to its source.**

[![Nexora CI](https://github.com/TECHMINEs/Nexora/actions/workflows/ci.yml/badge.svg)](https://github.com/TECHMINEs/Nexora/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5_strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)
![Radix UI](https://img.shields.io/badge/Radix_UI-primitives-161618?logo=radixui)
![Golden tests](https://img.shields.io/badge/golden_tests-421%2F421-39FF14)

</div>

Nexora models how floods, cyclones, toxic releases and grid outages could affect an illustrative facility. It covers exposed assets, dependency chains, possible losses and insurance gaps, and response access. The frontend now guides visitors through choosing a factory, exploring a risk, changing a scenario, comparing losses, and reviewing actions. Calculation metadata and source assumptions remain in the data and engines; the optional **How the model works** page explains the method and limits without interrupting each result.

> All facilities and figures in this build are **illustrative synthetic data**; the app shows a persistent demo banner.

---

## Architecture

```mermaid
flowchart LR
    Data[("data/*.json<br/>facilities · assets · hazards<br/>scenarios · policies · sources · replay")]

    subgraph Engines["lib/engines — pure TypeScript"]
        Risk["risk · exposure · vulnerability"]
        Casc["cascade<br/>dependency chains · SPOFs"]
        Scen["scenario<br/>loss · sensitivity"]
        Ins["insurance gap"]
        Acc["accessibility"]
        SM["stateMachine · ledger<br/>monitoring · preparedness"]
        Prov["provenance → Tracked&lt;T&gt;"]
    end

    Store["DemoStore<br/>React context + reducer"]
    UI["App Router pages<br/>Portfolio · Risk · Scenarios · Ledger<br/>Insurance · Monitoring · Replay · Report"]
    Verify["scripts/verify.ts<br/>421 golden assertions"]

    Data --> Engines --> Store --> UI
    Data --> Verify
    Engines --> Verify
```

Nexora has no backend. All computation runs deterministically in the browser over a versioned dataset, so the same inputs always produce the same, auditable outputs.

## Tech Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript (strict)
- **UI:** Tailwind CSS 3, Radix UI primitives (dialog, select, slider, tabs, tooltip and more), class-variance-authority, lucide-react
- **Charts:** Recharts (stacked loss decomposition, tornado sensitivity, signal timelines) and custom SVG schematics
- **State:** a React context with a typed reducer (ledger transitions, scenario overrides, replay stepping)
- **Testing:** a golden-value verification suite run with `tsx`

## Local Setup

**Prerequisites:** Node.js 20+ and npm 10+. No environment variables or services are needed.

```bash
git clone https://github.com/TECHMINEs/Nexora.git && cd Nexora
npm install
npm run dev          # http://localhost:3000
```

| Command | Purpose |
|---|---|
| `npm run verify` | Run the 421 golden-value engine assertions |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint (`next/core-web-vitals` and `next/typescript`) |
| `npm run build && npm start` | Production build and server |

## Key Features

- **Domino effect:** break any part of a factory, watch the failure spread with exact probabilities, and try to stop it with two shields.
- **Hindi:** the menu, home page, assessment and emergency plan switch between English and Hindi.
- **Emergency plan:** a tickable, printable checklist for each disaster, tailored to the factory's answers.
- **Budget planner:** price each fix, set a budget, and get the combination that leaves the least uninsured loss. Results can be shared as a link.
- **Disaster drill:** spend a budget on protection, then face a random animated disaster and get scored against the best possible plan.
- **Live weather watch:** a real 7-day Open-Meteo forecast for ten Indian cities, checked against the alert limits.
- **Assess your own factory:** enter asset values, hazards, readiness and cover at `/assess`. The same engines estimate losses, the uninsured share and the value of each fix. Answers stay in the browser.
- **Portfolio intelligence:** a multi-facility roll-up of total protection gap, open critical actions, evidence-backed rate and mean preparedness.
- **Risk explorer:** hazard × asset exposure and vulnerability with Low/Medium/High bands, adjusted for verified mitigations.
- **Cascade engine:** enumerates dependency chains (for example utility → equipment → production line) and flags single points of failure.
- **Scenario studio:** stress-test sliders (downtime, inventory loss, supplier interruption). Losses are decomposed into physical, inventory, business-interruption, extra-expense and supply-chain components, with a sensitivity tornado.
- **Insurance adequacy:** policy schedules compared against modelled losses to show the protected and exposed gap.
- **Resilience ledger:** mitigation actions move through an evidence-gated state machine; an action can't be marked "verified" without evidence. Actions are ranked by urgency × likelihood × impact.
- **Emergency accessibility:** responder travel, dispatch and mobilisation time for each facility.
- **Monitoring and early warning:** threshold tables, advisories and alert-quality checks.
- **Historical replay and lifecycle:** step through real-world event timelines, with BCP mode cards driven by the event state machine.
- **Evidence and report:** a source register, an assumption register and a print-ready report export.

## Engineering Highlights

- **Provenance as a type.** Computed values are `Tracked<T>`, carrying their source IDs, assumption IDs and a confidence score derived from each source's authority and licence. The UI renders these as confidence chips and source badges, so no number appears without its lineage.
- **Pure, deterministic engines.** There are 16 side-effect-free modules (risk, cascade, scenario, insurance, ledger, priority and more). They are trivially testable and shared by the UI and the verification suite.
- **Golden-value regression suite.** `scripts/verify.ts` asserts 421 expected outputs across every engine. A change to any formula, threshold or dataset fails loudly.
- **Graph analysis on dependency networks.** Chain enumeration and single-point-of-failure detection run over the facility dependency graph to explain *why* a scenario cascades.
- **Event-sourced state machine.** Historical replay folds an ordered event stream through `nextEventState`, so any timeline step can be reconstructed exactly.

## Known Limitations

- **Browser-only storage:** changes are saved on the device with `localStorage`; there are no accounts or sync.
- **Uncalibrated assessment:** the own-factory damage assumptions are simplified and have not been fitted to claims data.
- **Indicative outputs:** the risk model is not certified actuarial advice. The insurance view repeats this in the UI.

---

<div align="center">

Created by **Pranav Jangid** | [**TECHMINES**](https://github.com/TECHMINEs)

</div>
