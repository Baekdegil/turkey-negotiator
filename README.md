# 🦃 Turkey Negotiator — Fly.io Hacksgiving 2026

A personal agent that lives on a **Fly.io Sprite** and negotiates Thanksgiving leftovers with your family — dead seriously. Turkey is oil. Gravy is currency. Pie is leverage.

**Prizes aimed at:** The Weird Uncle Award ($1,000 for the strangest agent). Also entered for the $2,500 grand prize, obviously.

## What it does

- Chat UI: you play a family member, the Negotiator haggles over turkey, stuffing, gravy and pie with escalating absurdity (Cranberry Clause, pie-based demilitarized zone, stuffing inspection regime, summit at the kids' table).
- Every deal becomes a clause in a **persistent treaty log** stored on the Sprite's filesystem (`treaty.json`), which survives hibernation because Sprites keep their ext4 disk between runs.
- LLM replies go through the **OpenRouter Sprites connector** via the Sprites gateway. The Sprite never holds an API key.

## How it runs on a Sprite

1. Install the Sprites CLI and log in:
   ```bash
   curl https://sprites.dev/install.sh | bash
   sprite login
   ```
2. Enable the **managed OpenRouter connector** in the Fly.io dashboard (Organization → Connectors → Add connection → OpenRouter → managed, one click), then grant access to Sprites named `turkey-*` (or allow-all for the demo). Copy the **connection ID** from the connector detail page.
3. Deploy:
   ```bash
   export OPENROUTER_CONNECTION_ID=<id from the dashboard>
   bash deploy.sh
   ```
   This creates the Sprite `turkey-negotiator`, pushes the code, and starts the server as a service on port 8080 with a public Sprite URL.
4. Open the Sprite URL and negotiate.

## How the connector works

The server calls `https://api.sprites.dev/v1/gateway/openrouter/<connection_id>/v1/chat/completions` with **no Authorization header** — the gateway identifies the calling Sprite from Fly.io's request signature, checks the access policy, and forwards to OpenRouter with the stored credential. If no connector is configured (e.g. running locally), the server falls back to a built-in deterministic negotiator and labels replies `local-fallback`, so the demo always works.

## Files

- `server.js` — zero-dependency Node server (chat UI + `/api/negotiate` + `/api/treaty` + `/health`)
- `treaty.json` — persistent treaty log
- `deploy.sh` — Sprite deploy script
- `package.json` — metadata

## Demo

Live Sprite URL: _(added once deployed — see SUBMISSION notes below)_

## Submission

- Code: this repo
- Demo: the Sprite URL above (chat UI)
- Description: a dead-serious diplomatic agent that negotiates Thanksgiving leftovers on a Fly.io Sprite, using the OpenRouter connector for its LLM calls and a persistent treaty log on the Sprite's disk.
