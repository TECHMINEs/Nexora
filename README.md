<div align="center">

<a href="https://techmines.github.io/"><img src="public/logo-lockup.svg" alt="Nexora by TECHMINES" height="84" /></a>

# Nexora

**Know what a disaster would cost your factory, what your insurance would not pay, and what to fix first.**

[![Nexora CI](https://github.com/TECHMINEs/Nexora/actions/workflows/ci.yml/badge.svg)](https://github.com/TECHMINEs/Nexora/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5_strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)
![Radix UI](https://img.shields.io/badge/Radix_UI-primitives-161618?logo=radixui)
![Golden tests](https://img.shields.io/badge/golden_tests-447%2F447-39FF14)

</div>

Nexora is a free disaster-planning site for small factories in India. An owner enters what the factory is worth, how ready it is and what the policy covers. Nexora estimates the loss from a flood, cyclone, fire or long power cut, shows the part insurance would not pay, ranks the fixes, tracks them to completion, and prints an emergency plan and a report. It works in English and Hindi, needs no account, and keeps working without internet.

**Live site: https://techmines.github.io/Nexora/**

> Estimates use simplified damage assumptions that have not been calibrated against real claims. The worked example uses made-up factories.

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

    Own["FactoryProvider<br/>visitor's factories, saved in the browser"]
    Store["DemoStore<br/>worked example"]
    Met[("Open-Meteo<br/>town search · 30-year history · forecast")]
    UI["App Router pages<br/>Assess · Actions · Plan · Weather<br/>Report · Backup · Games · Worked example"]
    Verify["scripts/verify.ts<br/>447 golden assertions"]

    Data --> Engines --> Store --> UI
    Engines --> Own --> UI
    Met --> UI
    Data --> Verify
    Engines --> Verify
```

Nexora has no backend. All calculation runs in the browser. Only a town name and its coordinates ever leave it, to fetch weather.

## Tech Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript (strict)
- **UI:** Tailwind CSS 3, Radix UI primitives (dialog, select, slider, tabs, tooltip and more), class-variance-authority, lucide-react
- **Charts:** Recharts (stacked loss decomposition, tornado sensitivity, signal timelines) and custom SVG schematics
- **State:** two React contexts, one for the visitor's factories and one for the worked example, both saved to `localStorage`
- **Offline:** a small hand-written service worker, network first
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
| `npm run verify` | Run the 447 golden-value engine assertions |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint (`next/core-web-vitals` and `next/typescript`) |
| `npm run build && npm start` | Production build and server |

## Key Features

**Your factory**
- **Assessment:** loss by event, the uninsured share, days shut, and what each fix would save. Set a budget to get the best combination of fixes.
- **Local weather history:** find any Indian town to see its wettest day and strongest gust since 1996, with suggested flood and cyclone levels.
- **Insurance check:** finds the standard policy for the site's size (Bharat Sookshma or Bharat Laghu Udyam Suraksha) and shows how far each claim would be cut for underinsurance.
- **Action list:** owner, due date, cost and status for every fix. Finishing one updates the estimate; reopening it puts the old answer back. Due dates export to a calendar.
- **Emergency plan:** a printable checklist for each disaster, built from the factory's own answers.
- **Weather watch:** a 7-day forecast for any Indian town against India Meteorological Department classes, with the jobs to do when a warning level is reached.
- **Report and backup:** one printable report, several factories, share links, backup, restore and delete.

**Practise**
- **Disaster drill:** spend a budget on the example factory or your own, face a random disaster, and get scored against the best possible plan.
- **Spot the danger**, **Domino effect** and a **replay** of Cyclone Amphan and the 2020 Visakhapatnam gas release.

**Worked example**
- Two made-up factories taken through risks, losses, fixes, evidence, insurance, emergency access, warning signs and a report.

## How It Compares

| | Nexora | Checklist toolkits ([OFB-EZ](https://ibhs.org/ibhs-news-releases/new-toolkit-for-small-businesses-streamlines-business-continuity-planning/), [UNDRR QRE](https://www.undrr.org/quick/12983)) | Insurer income calculators ([Aviva](https://www.aviva.co.uk/risksolutions/PreventionSolutions/business-interruption-calculator/)) | Enterprise platforms ([Jupiter](https://jupiterintel.com/by-industry/infrastructure-and-industrial)) |
|---|---|---|---|---|
| Made for | Small Indian factories | Any small business | Buyers of income cover | Large companies |
| Main output | Rupee loss, uninsured share, ranked fixes | Written plan or risk level | Sum to insure | Asset-level risk and loss metrics |
| Science behind it | Simple, uncalibrated | Expert guidance | Insurer method | Detailed climate models |

Nexora joins these steps up for one small factory. The enterprise platforms have far stronger hazard science, and OFB-EZ goes deeper on written continuity planning.

## Engineering Highlights

- **Provenance as a type.** Computed values are `Tracked<T>`, carrying their source IDs, assumption IDs and a confidence score derived from each source's authority and licence. The UI renders these as confidence chips and source badges, so no number appears without its lineage.
- **Pure, deterministic engines.** There are more than 16 side-effect-free modules (risk, cascade, scenario, insurance, ledger, priority and more). They are trivially testable and shared by the UI and the verification suite.
- **Golden-value regression suite.** `scripts/verify.ts` asserts 447 expected outputs across every engine. A change to any formula, threshold or dataset fails loudly.
- **Graph analysis on dependency networks.** Chain enumeration and single-point-of-failure detection run over the facility dependency graph to explain *why* a scenario cascades.
- **Event-sourced state machine.** Historical replay folds an ordered event stream through `nextEventState`, so any timeline step can be reconstructed exactly.

## Known Limitations

- **Browser-only storage:** there are no accounts or sync. Use a backup file to move between devices.
- **No alerts:** the weather watch has to be opened; it cannot send messages.
- **Area weather:** history and forecasts describe the town, not the exact site.
- **Part translated:** the worked example, replay and response plan are in English only.
- **Uncalibrated assessment:** the own-factory damage assumptions are simplified and have not been fitted to claims data.
- **Indicative outputs:** the risk model is not certified actuarial advice. The insurance view repeats this in the UI.

---

<div align="center">

Created by **Pranav Jangid** | [**TECHMINES**](https://github.com/TECHMINEs)

</div>
