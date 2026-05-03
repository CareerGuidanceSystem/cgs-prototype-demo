# Career Guidance System — Stage A Prototype (public demo mirror)

Public mirror of the **Stage A** clickable prototype for the Career Guidance System. India v1, SSC → post-SSC pathway selection. Investor / stakeholder demo only.

> Live demo: https://careerguidancesystem.github.io/cgs-prototype-demo/

## What this is

A low-fidelity, clickable HTML prototype demonstrating the three-audience experience (parent / counselor / student) for the Career Guidance System. The same student data drives all three views via a worked-example switcher (Priya, Arjun, Sneha).

## What this is not

- Not the real product — it's a frozen UI contract for stakeholder review
- Not the source of truth for product decisions (that lives in the private `CareerGuidanceSystem/CareerGuidanceSystem` repo, alongside spec, design, roadmap, and traceability matrix)
- Not connected to any backend — assessment items are placeholders, AI/LLM responses are mocked, no real psychometric data is collected

## How to review

1. Open the live demo URL above
2. Click each role card on the landing page
3. Inside the parent brief, switch between **Priya / Arjun / Sneha** to see the system handle three different decision types
4. Pay attention to the **Arjun** example — polytechnic recommended over engineering. This is the anti-prestige-bias test case.

## Local preview

```bash
python -m http.server 8899
# open http://localhost:8899/
```
