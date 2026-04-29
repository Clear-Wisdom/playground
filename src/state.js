import { initialWorldState } from './entities.js';
import { PERSONA_PRESET } from './presets.js';

const STORAGE_KEY = 'twinState';

export const State = {
  persona: [],
  questions: [],
  chatHistory: [],
  world: {},
  // True after a simulation completes. The next chat submit resets world to
  // initial values before Gemini sees the prompt, keeping simulations independent
  // while still leaving the final state inspectable immediately after playback.
  simulationNeedsReset: false,

  load() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      this.world = initialWorldState();
      this.persona = PERSONA_PRESET.map(p => ({ ...p }));
      return;
    }
    try {
      const parsed = JSON.parse(saved);
      this.persona = Array.isArray(parsed.persona) ? parsed.persona : [];
      this.questions = Array.isArray(parsed.questions) ? parsed.questions : [];
      this.chatHistory = Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [];
      this.simulationNeedsReset = parsed.simulationNeedsReset === true;
      this.world = mergeWithDefaultWorld(parsed.world);
    } catch (e) {
      console.error('Failed to load state', e);
      this.world = initialWorldState();
    }
  },

  save() {
    const { persona, questions, chatHistory, world, simulationNeedsReset } = this;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      persona,
      questions,
      chatHistory,
      world,
      simulationNeedsReset,
    }));
  },

  resetWorld() {
    this.world = initialWorldState();
    this.simulationNeedsReset = false;
  },

  generateSystemPrompt() {
    const lines = [
      'You are now my real friend. I will give you his persona, so please answer the questions as if you were him.',
      '',
    ];
    for (const { dimension, value } of this.persona) {
      if (dimension?.trim() && value?.trim()) {
        lines.push(`${dimension.trim()}: ${value.trim()}`);
      }
    }
    return lines.join('\n');
  },
};

function mergeWithDefaultWorld(savedWorld) {
  const world = initialWorldState();
  if (!savedWorld || typeof savedWorld !== 'object' || Array.isArray(savedWorld)) return world;

  for (const [entityKey, defaultState] of Object.entries(world)) {
    const savedState = savedWorld[entityKey];
    if (!savedState || typeof savedState !== 'object' || Array.isArray(savedState)) continue;

    for (const stateName of Object.keys(defaultState)) {
      if (Object.hasOwn(savedState, stateName)) {
        defaultState[stateName] = savedState[stateName];
      }
    }
  }

  return world;
}
