# TurnOver — five-minute demo script

Four speakers, five minutes. Judging is "on what runs, not on what the slide
says", so the rule for everything below is: **show it, then say it.**

## The one structural change worth making

The running order you had puts the live demo last. That is the highest-scoring
part of the five minutes, and it is the part most likely to get cut if you run
long. **Move a working thing into the first thirty seconds**, and let Rayan's
real-life demo be the finish rather than the proof.

So: open on screen, not on a slide.

---

## Running order

### 0:00 – 0:40 · Rayan — the problem, over a live screen

Have the home page already open, scrolled to the top.

> "Small landlords run their business in their head and a spreadsheet. What
> does this place actually earn? What did the tenant report last week? If I
> have ten grand, where does it go?
>
> Every answer exists — it is just scattered across receipts, texts and three
> different apps. So we built TurnOver: you ask your portfolio out loud, and
> it answers."

Scroll once, slowly, to the VoiceOS section. Hand over.

**Do not** say the company backstory, the team names, or the tech stack here.
None of it scores.

---

### 0:40 – 2:00 · Melo — the site and the integration

This is the design and UX score, and half the technical score. Lead with the
integration, because that is what they are checking for.

> "VoiceOS is a desktop assistant — it has no browser SDK, so you cannot just
> drop it into a web page. The way you actually integrate it is MCP: you
> expose your app as a set of tools its agent can call.
>
> So that is what TurnOver is. Five tools."

Open **/voice**. Scroll to the tool list.

> "Portfolio briefing, list properties, property numbers, rank upgrades for a
> budget, compare. All read-only, all running the same calculation code the
> screen uses — so the spoken answer and the page can never disagree.
>
> This is the server URL. You paste it into VoiceOS and it is connected."

Back to the home page. Press one **"Say this"** chip.

> "Every section of the site states what you can say to it. These are the
> same phrases the tools answer."

Scroll to **the morning debrief**. Press play.

> "Two jobs overdue, two due this month, about $2,940 of work, three
> renovations waiting on a decision. That is the whole portfolio in one
> answer — and those sentences are literally what the tool returns, because
> the agent reads from the JSON, not from the screen."

---

### 2:00 – 3:00 · Aleksa — the CRM

> "Behind the voice layer is the actual system of record."

Walk one property end to end. Say out loud, once:

> "Everything here is a small sample dataset for Toronto, so the numbers are
> illustrative, not live listings."

That line costs four seconds and protects you from the obvious question.

---

### 3:00 – 4:20 · Rayan — the live demo

The money moment. Do the budget question, because it is the one nobody else
is doing.

Say to VoiceOS, out loud:

> **"I have ten thousand dollars. Which of my properties should I improve?"**

It answers roughly:

> "In-suite laundry at the Annex duplex: about $3,900 to $5,800 all in,
> $1,050 to $1,630 more cash flow a year, paying back in 2.4 to 5.5 years."

…and opens the planner on that exact plan.

> "That is not a lookup. It costed every upgrade across the portfolio —
> materials, labour, permits, contingency, and the rent lost while the unit
> is empty — and picked the combination that fits ten thousand at the
> cautious end of its range."

Change the goal to **Fastest payback** on screen. The plan changes.

> "Different question, different answer, same data."

---

### 4:20 – 5:00 · Close

> "Everything you just saw runs. The tool layer is live and callable; it is a
> sample dataset, not a live feed, and we will say that plainly.
>
> Next is the listings feed and real maintenance history. The voice layer
> does not change — it is already the interface."

Then stop talking. Do not trail off into future features.

---

## If the voice demo fails

Do not debug on stage. Say:

> "Mic is not cooperating — here is the same call."

Then press a **"Say this"** chip, which runs the identical logic in the
browser. You lose nothing: the answer, the numbers and the navigation are the
same. Rehearse this once so it looks deliberate.

**Before you go on:** test the VoiceOS connection. Paste the server URL in,
ask the briefing question once, and confirm the round trip. That handshake is
the one thing never tested end to end.

---

## How this maps to the rubric

| Weight | What covers it |
| --- | --- |
| **30 — Technical** | The MCP server with five tools; one calculation layer feeding both voice and screen; a budget search that costs contingency and lost rent |
| **25 — Impact** | A real job small landlords do badly today, answered in one sentence instead of nine clicks |
| **20 — Innovation** | Voice as the interface to a portfolio, not a chatbot bolted on; the answer opens the page it came from |
| **15 — Design** | Let the screen do this. Do not narrate the design |
| **10 — Pitch** | Short sentences, show before tell, and name the limits before a judge does |

## Three things that lose points

1. **Explaining instead of showing.** Every sentence that is not over a live
   screen is a sentence spent.
2. **Overclaiming.** If asked whether the data is real, answer straight: it is
   a sample dataset. Judges forgive scope and punish bluffing.
3. **Running long.** If you are at 4:00 and have not done the budget question,
   skip whatever is left and do it.
