# RPG-like environment simulation for CAS4127.01-00, Assignment 4, Extra Credit.

## How to start
- Create `.env.local` (see `.env.local.example`) with `VITE_GEMINI_API_KEY=your_key`.
- This project uses Gemini; if you don't have a Gemini API key, please let me know.
- Requires Node 18+ (Vite 5).
- Run `npm install`, then `npm run dev`.
- Open `http://localhost:5173/`.

## Major features
1. You can see an entity's status by hovering the mouse cursor over it.
2. The basic Persona and Question set is located at the bottom-left of the page.
3. You can change Persona on the web.
4. You can copy the questions from the question tab and paste them into the chat on the right side of the page.
5. If your prompt doesn't need simulations, the LLM simply replies with plain text.
6. But if your prompt needs simulations, you will see the messages in the chat bar and simulations.
7. You can change persona and write your own prompts.
8. The Reset button only clears chat history; the world state auto-resets on your next message.
9. Characters can grab items to carry them around and drop them at specific locations.

## Structure
- `src/main.js` — bootstrap.
- `src/state.js` — single source of truth (persona, world, chatHistory) + localStorage.
- `src/entities.js` — 20-entity catalog with action types, positions, and emojis.
- `src/simulation.js` — JSON schema, prompt builder, defensive parser.
- `src/gemini.js` — Gemini API wrapper.
- `src/chat.js` — user input → LLM → simulation execution.
- `src/stage.js` — character sprite animation, speech bubbles, entity hover.
- `src/persona.js` — persona editor.
- `src/questions.js` — question preset editor.

Data flow: User → `chat.js` → `buildStructuredChatPrompt()` → Gemini (JSON) → `parseStructuredChatReply()` (validation) → `applyActionToWorld()` + stage animation.

## Design highlights
- Type-safe LLM responses via Gemini's `responseJsonSchema` (`simulation.js:25`), not plain prompt engineering.
- Defensive parser (`simulation.js:247`) silently drops hallucinated entities and invalid state values.
