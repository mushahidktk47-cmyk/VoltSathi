# VoltSathi — AI Circuit Study Agent ⚡

**Live app:** https://voltsathi.vercel.app

VoltSathi is an AI study assistant for electrical engineering students, built for the PakAngels GenAI & Agentic AI Training Mid Hackathon (Cohort 12).

## The idea

Generic AI chatbots often give confident but wrong numerical answers to circuit problems. VoltSathi separates explanation from calculation:

- **Router Agent** identifies the topic and intent of the student's question.
- **Tutor Agent** (Groq, `openai/gpt-oss-20b`) explains the concept in simple English/Urdu.
- **Deterministic calculators** produce every numerical result from formulas, with steps — the AI never calculates.
- **Quiz Agent** generates practice questions to check understanding.

## Calculators

1. Ohm's law + power
2. Voltage divider
3. Series / parallel resistance
4. RC time constant

Verified examples: voltage divider 12 V, 1 kΩ, 2 kΩ → 8 V · 6 Ω ∥ 3 Ω → 2 Ω · RC 10 kΩ × 100 µF → 1 s · Ohm's law 9 V / 330 Ω → 27.3 mA.

## Tech stack

- Frontend: single-page HTML/CSS/JS (`public/index.html`)
- Backend: Node.js + Express (`src/server.js`, serverless entry `api/index.js`)
- Generative AI: Groq API (`openai/gpt-oss-20b`) — Router, Tutor and Quiz agents, called only from the backend so the API key stays private
- Deployment: Vercel

## Run locally

```bash
npm install
cp .env.example .env   # then put your own GROQ_API_KEY in .env
npm start
```

## Team

- **Mushahid Ullah** — team leader, EE formulas, demo, deployment, submission
- **Muhammad Bilal Ahmad** — AI/API developer (Groq Router/Tutor/Quiz integration)
- **Taha Naeem** — presentation slides
- **Rubella Saqib** — PRD, presentation video, EE testing support
