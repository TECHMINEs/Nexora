<div align="center">

<a href="https://techmines.github.io/"><img src="public/logo-lockup.svg" alt="Nexora by TECHMINES" height="84" /></a>

# Nexora

**Plan a new building against your city's rules, or see what a flood, storm, earthquake or fire would cost the one you have.**

[![Nexora CI](https://github.com/TECHMINEs/Nexora/actions/workflows/ci.yml/badge.svg)](https://github.com/TECHMINEs/Nexora/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5_strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)
![Radix UI](https://img.shields.io/badge/Radix_UI-primitives-161618?logo=radixui)
![Golden tests](https://img.shields.io/badge/golden_tests-610%2F606-39FF14)

</div>

Nexora is a free site for anyone in India who is planning a building or already has one: homes, shops, offices, restaurants, hotels, warehouses, factories, hospitals, schools and halls.

- **Before you build:** choose a city and a plot. Nexora draws a first version, checks setbacks, floor area, height, rooms, stairs and exits against the loaded rules, and shows what each protection is worth. Take the printed brief and the CAD file to an architect.
- **Once it stands:** enter what the building is worth and how ready it is. Nexora estimates the loss from a flood, cyclone, earthquake, fire or long power cut, shows what insurance would not pay, ranks the fixes and tracks them to completion.

It works in English and Hindi, in metres or feet, in a light or dark theme, needs no account, and keeps working without internet.

**Live site: https://techmines.github.io/Nexora/** (choose "See a finished example" on the home page to see every page filled in)

> A planning aid, not an approved drawing. Only a licensed architect and structural engineer can design a building, and only the local authority can approve it. Loss estimates use simplified damage assumptions that have not been calibrated against real claims.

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

    Rules["lib/rules.ts · lib/towns.ts<br/>building rules · earthquake zones · wind"]
    Design["design<br/>layouts · checks · DXF"]
    Own["BuildingProvider<br/>visitor's buildings and designs, saved in the browser"]
    Store["DemoStore<br/>worked example"]
    Met[("Open-Meteo<br/>town search · 30-year history · forecast")]
    UI["App Router pages<br/>Design · Rules · Check · Actions · Plan<br/>Weather · Report · Backup · Learn"]
    Verify["scripts/verify.ts<br/>610 golden assertions"]

    Data --> Engines --> Store --> UI
    Engines --> Own --> UI
    Rules --> Design --> Own
    Rules --> Verify
    Design --> Verify
    Met --> UI
    Data --> Verify
    Engines --> Verify
```

Nexora has no backend. All calculation runs in the browser. Only a town name and its coordinates ever leave it, to fetch weather.

## Tech Stack

- **Framework:** Next.js 14 (App Router), React 18, TypeScript (strict)
- **Themes:** light by default, dark on a switch; every colour is a CSS token in `app/globals.css`
- **UI:** Tailwind CSS 3, Radix UI primitives (dialog, select, slider, tabs, tooltip and more), class-variance-authority, lucide-react
- **Charts:** Recharts (stacked loss decomposition, tornado sensitivity, signal timelines) and custom SVG schematics
- **State:** two React contexts, one for the visitor's buildings and one for the worked example, both saved to `localStorage`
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
| `npm run verify` | Run the 610 golden-value engine assertions |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint (`next/core-web-vitals` and `next/typescript`) |
| `npm run build && npm start` | Production build and server |

## Key Features

**Before you build**
- **Designer:** drag the walls on the plot, arrange rooms floor by floor with snapping and undo, and turn the building in 3D. Every change is checked at once, and most problems have a one-tap fix.
- **First drafts:** a starting layout for each of 11 kinds of new building, slim enough for daylight and with stairs placed so nobody has too far to walk.
- **Building rules:** a lookup by place, kind of building, plot and road, with the clause and source for every figure.
- **Protection:** the loss with and without an earthquake-resistant frame, a tied-down roof, drainage, alarms and a higher floor.
- **Handover:** a printable brief with drawings, the permissions to apply for, and a DXF file for CAD.

**Once it stands**
- **Assessment:** questions, labels and safety checks suited to 12 kinds of building. Loss by event, the uninsured share, days shut, and what each fix would save within a budget.
- **Local hazards:** 30 years of rain and wind for any Indian town, and the earthquake zone of the nearest listed one.
- **Insurance check:** the standard policy for the building (Bharat Griha Raksha, Bharat Sookshma or Bharat Laghu Udyam Suraksha) and how far a claim would be cut for underinsurance.
- **Action list, emergency plan, weather watch and report:** owners and due dates with calendar export, a checklist for each disaster and kind of building, a 7-day forecast against India Meteorological Department classes, and one printable report.
- **Backup:** several buildings, share links, backup, restore and delete.

**Learn**
- Disaster drill, Spot the danger, and a replay of Cyclone Amphan and the 2020 Visakhapatnam gas release.

- A worked example: two made-up industrial sites, showing how one failure spreads, proof that fixes were done, emergency access and the response plan.

## Rules Loaded

Read on 22 December 2026. The [rules page](https://techmines.github.io/Nexora/rules) says what each one includes and leaves out.

| Place | Document | How it was read |
|---|---|---|
| Uttar Pradesh | [Model Building Byelaws 2025](https://invest.up.gov.in/wp-content/uploads/2026/08/Model_Building_Byla_250826.pdf) | Government file |
| Maharashtra, outside Mumbai | [UDCPR 2020](https://www.grihaindia.org/sites/default/files/pdf/Griha-incentives/udcpr-sanctioned.pdf) | Government text on another host |
| Tamil Nadu | [TNCDBR 2019](https://ccmc.gov.in/img/upload/TNCDBR_Rules,_2019.pdf) and G.O. Ms. 219 of 3 December 2026 | Government gazette |
| Ahmedabad, Surat, Vadodara | [CGDCR 2017, Part II](https://www.auda.org.in/uploads/Assets/rdp/test02142019031627184.pdf) | Government file |
| Kerala | [KMBR 2019 with G.O. (P) 53/2025](https://buildingpermit.lsgkerala.gov.in/Content/Rules/KBR2025.pdf) | Government gazette |
| Bengaluru | [UDD 235 MNJ 2025(E)](https://archive.org/details/in.gazette.karnataka_eo.2026-01-05.9676), setbacks only | Scanned gazette |
| Delhi | MPD-2021 clause 4.4.3, homes only | [Quoted in a High Court judgment](https://courtkutchehry.com/judgments/dr-amitabh-maini-vs-union-of-india-and-ors) |
| Kolkata | [Building Rules 2009](https://legitquest.com/act/kolkata-municipal-corporation-building-rules-2009/b006) | A legal site's copy |

Everywhere else uses national minimums, and the owner can type in local figures. To update a book, edit `lib/rules.ts`, change `CHECKED`, and add the new figures to `scripts/verify.ts`. The site warns visitors once the rules are over a year old.

## Engineering Highlights

- **Provenance as a type.** Computed values are `Tracked<T>`, carrying their source IDs, assumption IDs and a confidence score derived from each source's authority and licence. The UI renders these as confidence chips and source badges, so no number appears without its lineage.
- **Pure, deterministic engines.** There are more than 16 side-effect-free modules (risk, cascade, scenario, insurance, ledger, priority and more). They are trivially testable and shared by the UI and the verification suite.
- **Golden-value regression suite.** `scripts/verify.ts` asserts 610 expected outputs across every engine. A change to any formula, threshold or dataset fails loudly.
- **Graph analysis on dependency networks.** Chain enumeration and single-point-of-failure detection run over the facility dependency graph to explain *why* a scenario cascades.
- **Event-sourced state machine.** Historical replay folds an ordered event stream through `nextEventState`, so any timeline step can be reconstructed exactly.

## Known Limitations

- **Rules go out of date:** they are a dated copy, not a live feed, and plots can have conditions of their own.
- **No structural design:** Nexora does not size foundations, columns, wiring or plumbing.
- **Rectangular buildings only:** the designer handles one rectangular block, with the same layout on every upper floor.
- **Browser-only storage:** there are no accounts or sync. Use a backup file to move between devices.
- **No alerts:** the weather watch has to be opened; it cannot send messages.
- **Area weather:** history and forecasts describe the town, not the exact site.
- **Part translated:** the worked example, replay and response plan are in English only.
- **Uncalibrated assessment:** the damage assumptions for a visitor's own building are simplified and have not been fitted to claims data.
- **Indicative outputs:** the risk model is not certified actuarial advice. The insurance view repeats this in the UI.

---

<div align="center">

Created by **Pranav Jangid** | [**TECHMINES**](https://github.com/TECHMINEs)

</div>
