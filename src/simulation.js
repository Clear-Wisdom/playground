import { ACTION_TYPES, ENTITIES, initialState } from './entities.js';

// =============================================================================
// simulation.js - bridge between Gemini's structured JSON and the RPG world.
//
// End-to-end flow:
// 1. chat.js calls buildStructuredChatPrompt() so Gemini sees the current
//    persona, available entities, initial/current entity states, and allowed
//    actions.
// 2. Gemini returns one JSON object that matches CHAT_RESPONSE_SCHEMA.
// 3. parseStructuredChatReply() defensively normalizes that JSON before the UI
//    trusts it. Unknown entities/states are dropped, and invalid visual
//    instructions become "none" instead of being executed.
// 4. chat.js renders displayTextForReply() and applies valid actions to
//    State.world while stage.js animates movement and speech bubbles.
// =============================================================================

const RESPONSE_MODES = ['plain', 'simulation'];
const ACTION_TYPE_VALUES = Object.values(ACTION_TYPES);
const SIMULATION_INSTRUCTIONS = ['none', 'grab', 'drop'];

// Contract requested from Gemini for every chat turn.
// mode="plain" means the answer is normal text.
// mode="simulation" means steps contains ordered RPG actions for the stage.
export const CHAT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    mode: {
      type: 'string',
      enum: RESPONSE_MODES,
      description: 'plain for normal text answers, simulation when the RPG world should show actions.',
    },
    answer: {
      type: 'string',
      description: 'The natural-language answer for plain mode. For simulation mode, this may be a short summary.',
    },
    steps: {
      type: 'array',
      description: 'Ordered simulation steps. Empty for plain mode.',
      items: {
        type: 'object',
        properties: {
          say: {
            type: 'string',
            description: 'One short line to show in the character speech bubble.',
          },
          focusEntity: {
            type: 'string',
            description: 'Primary entity key the character should walk to before this step. Empty string if none.',
          },
          actions: {
            type: 'array',
            description: 'Entities used in this step and optional state changes.',
            items: {
              type: 'object',
              properties: {
                entity: {
                  type: 'string',
                  description: 'Entity key from the provided available entities list.',
                },
                type: {
                  type: 'string',
                  enum: ACTION_TYPE_VALUES,
                  description: 'One of move, take, change-state.',
                },
                verb: {
                  type: 'string',
                  description: 'Allowed action verb for this entity, or a concise verb when no exact verb exists.',
                },
                instruction: {
                  type: 'string',
                  enum: SIMULATION_INSTRUCTIONS,
                  description: 'Visual instruction for the stage. Use grab to attach the entity to the character, drop to detach it at the current focusEntity, none for state-only actions.',
                },
                state: {
                  type: 'string',
                  description: 'State property to change. Empty string when the action has no direct state update.',
                },
                to: {
                  type: 'string',
                  description: 'New state value. Empty string when the action has no direct state update.',
                },
              },
              required: ['entity', 'type', 'verb', 'instruction', 'state', 'to'],
              additionalProperties: false,
            },
          },
        },
        required: ['say', 'focusEntity', 'actions'],
        additionalProperties: false,
      },
    },
  },
  required: ['mode', 'answer', 'steps'],
  additionalProperties: false,
};

export function buildStructuredChatPrompt(basePrompt, world) {
  const availableEntities = buildAvailableEntityContext(world);
  return [
    basePrompt,
    '',
    'You are also controlling a small RPG-like room simulation.',
    'For every user chat, decide whether it should be answered as normal text or as simulated physical behavior using the available entities.',
    '',
    'Language rule:',
    '- Always write every user-facing string (answer and every step.say) in English, regardless of the language the user writes in.',
    '',
    'Decision rules:',
    '- Use mode "plain" for greetings, opinions, preferences, explanations, factual questions, or any chat that does not need visible object interaction.',
    '- Use mode "simulation" when the user asks what you do in a physical activity, daily routine, embodied situation, or when showing actions with room objects would answer better than text alone.',
    '- If the relevant object is not in the available entity list, use mode "plain" and explain naturally.',
    '',
    'Simulation rules:',
    '- Return exactly one JSON object. Do not use markdown fences.',
    '- Use only entity keys, states, state values, action types, and action verbs from the available entities JSON.',
    '- Do not use type "use". Non-movement behavior must be represented as a valid change-state action with state and to filled.',
    '- Each entity has initialState (factory default) and currentState (actual app state). Use currentState as the truth before the next action.',
    '- If the user describes a situation that requires a different starting condition, add an early valid change-state action to establish that condition before acting on it. Example: for waking up to an alarm, set alarm-clock.ringing to yes before turning it off.',
    '- Separate natural speech from simulation instructions. step.say is for the chat bubble; action.instruction is for the stage engine.',
    '- For any carry/move-related user intent such as move it, put it on the desk, carry it, take it with you, pack it, throw it away, or clean it up, use only action.instruction="grab" and action.instruction="drop" to control object motion.',
    '- For wearable or held entities such as clothes, watch, headphones, phone, water-bottle, mug, and bag, use action.instruction="grab" when the character wears, picks up, or keeps carrying the entity.',
    '- To move an object: step 1 focus on the object with instruction="grab"; step 2 focus on the destination with instruction="drop". If the object remains carried, omit the drop step.',
    '- Use instruction="none" for actions that only change state without moving an object.',
    '- Keep each step.say as one short first-person line in English.',
    '- For each step, set focusEntity to the main entity the character should move toward before speaking.',
    '- Put every referenced entity in actions. If an action changes state, fill state and to. For visual-only carrying or dropping, use empty strings for state and to unless a valid state update is available.',
    '- Prefer 1 to 5 steps. Do not invent unavailable objects.',
    '',
    'Available entities JSON:',
    JSON.stringify(availableEntities),
  ].join('\n');
}

// Keep prior model turns structured when sending chat history back to Gemini.
// Users see displayText, but the model sees rawJson so it can maintain the same
// response contract across multi-turn conversations.
export function buildChatContentsForGemini(history) {
  return history.map(msg => ({
    role: msg.role,
    parts: [{ text: msg.rawJson || msg.parts?.[0]?.text || '' }],
  }));
}

// Gemini is asked for JSON, but this parser still accepts fenced JSON or a raw
// text fallback so the chat does not break if the model/API returns imperfect
// output. The normalized result is the only object chat.js should execute.
export function parseStructuredChatReply(rawText) {
  const parsed = parseJsonObject(rawText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return plainReply(rawText || 'I could not read the model response.');
  }

  const mode = RESPONSE_MODES.includes(parsed.mode) ? parsed.mode : 'plain';
  if (mode === 'plain') {
    return {
      mode: 'plain',
      answer: cleanText(parsed.answer) || cleanText(rawText),
      steps: [],
      rawJson: stringifyForHistory(parsed),
    };
  }

  const steps = Array.isArray(parsed.steps)
    ? parsed.steps.map(normalizeStep).filter(Boolean).slice(0, 8)
    : [];

  if (steps.length === 0) {
    return {
      mode: 'plain',
      answer: cleanText(parsed.answer) || 'I would answer this directly rather than simulate it.',
      steps: [],
      rawJson: stringifyForHistory(parsed),
    };
  }

  return {
    mode: 'simulation',
    answer: cleanText(parsed.answer),
    steps,
    rawJson: stringifyForHistory({ ...parsed, mode: 'simulation', steps }),
  };
}

// The chat panel should stay readable: normal answers show answer, simulated
// answers show one line per step instead of dumping the full JSON object.
export function displayTextForReply(reply) {
  if (!reply || reply.mode === 'plain') return reply?.answer || '';
  return reply.steps.map(step => step.say).filter(Boolean).join('\n');
}

export function interactionLinesForReply(reply) {
  if (!reply || reply.mode !== 'simulation' || !Array.isArray(reply.steps)) return [];
  return reply.steps
    .map(step => (step.actions || []).map(interactionTextForAction).filter(Boolean).join('; '))
    .map(line => line ? `(${line})` : '')
    .filter(Boolean);
}

// Applies only valid state transitions. Visual grab/drop instructions are
// handled by stage.js; they do not mutate State.world unless state/to is valid.
export function applyActionToWorld(action, world) {
  if (!action?.entity || !ENTITIES[action.entity] || !world[action.entity]) return false;
  const entity = ENTITIES[action.entity];
  if (!action.state || !Object.hasOwn(entity.states, action.state)) return false;

  const stateDef = entity.states[action.state];
  if (!stateDef.values.includes(action.to)) return false;

  world[action.entity][action.state] = action.to;
  return true;
}

export function entityLabel(entityKey) {
  return ENTITIES[entityKey]?.label || entityKey;
}

function interactionTextForAction(action) {
  if (!action?.entity) return '';
  const entity = entityLabel(action.entity);
  const verb = action.verb || action.type || 'change';
  if (action.state && action.to) return `${entity}: ${verb} -> ${action.state}=${action.to}`;
  if (action.instruction && action.instruction !== 'none') return `${entity}: ${action.instruction}`;
  return `${entity}: ${verb}`;
}

function buildAvailableEntityContext(world) {
  return Object.entries(ENTITIES).map(([key, entity]) => ({
    key,
    label: entity.label,
    description: entity.description,
    initialState: initialState(key),
    currentState: world?.[key] || {},
    actions: entity.actions.map(action => ({
      type: action.type,
      verb: action.verb,
      state: action.state || '',
      to: action.to || '',
    })),
  }));
}

// Normalize each step into the smallest shape the stage needs:
// what to say, where to move, and which entity actions/instructions to execute.
function normalizeStep(step) {
  if (!step || typeof step !== 'object') return null;
  const actions = Array.isArray(step.actions)
    ? step.actions.map(normalizeAction).filter(Boolean).slice(0, 6)
    : [];

  const focusEntity = normalizeEntityKey(step.focusEntity)
    || normalizeEntityKey(step.entity)
    || actions[0]?.entity
    || '';
  const say = cleanText(step.say || step.line || step.text);
  if (!say && actions.length === 0) return null;

  return {
    say: say || fallbackLine(actions[0]),
    focusEntity,
    actions,
  };
}

// Reject hallucinated entities and invalid state values here. This keeps the
// simulation safe even if Gemini produces a plausible-looking but unsupported
// action.
function normalizeAction(action) {
  if (!action || typeof action !== 'object') return null;
  const entityKey = normalizeEntityKey(action.entity || action.entityKey || action.target);
  if (!entityKey) return null;

  const entity = ENTITIES[entityKey];
  const verb = cleanText(action.verb);
  const catalogAction = findCatalogAction(entity, action.type, verb);
  const type = ACTION_TYPE_VALUES.includes(action.type)
    ? action.type
    : catalogAction?.type || ACTION_TYPES.CHANGE_STATE;

  const state = cleanText(action.state) || catalogAction?.state || '';
  const to = cleanText(action.to) || catalogAction?.to || '';
  const validState = state && Object.hasOwn(entity.states, state);
  const validTo = validState && entity.states[state].values.includes(to);
  const instruction = normalizeInstruction(action.instruction);

  return {
    entity: entityKey,
    type,
    verb: verb || catalogAction?.verb || type,
    instruction,
    state: validState && validTo ? state : '',
    to: validState && validTo ? to : '',
  };
}

function normalizeInstruction(value) {
  const text = cleanText(value).toLowerCase();
  return SIMULATION_INSTRUCTIONS.includes(text) ? text : 'none';
}

function normalizeEntityKey(value) {
  const text = cleanText(value).toLowerCase();
  if (!text) return '';
  if (ENTITIES[text]) return text;
  const normalized = text.replaceAll(' ', '-').replaceAll('_', '-');
  if (ENTITIES[normalized]) return normalized;
  for (const [key, entity] of Object.entries(ENTITIES)) {
    if (entity.label.toLowerCase() === text) return key;
  }
  return '';
}

function findCatalogAction(entity, type, verb) {
  if (!entity) return null;
  if (verb) {
    const byVerb = entity.actions.find(action => action.verb === verb);
    if (byVerb) return byVerb;
  }
  if (ACTION_TYPE_VALUES.includes(type)) {
    return entity.actions.find(action => action.type === type) || null;
  }
  return null;
}

function fallbackLine(action) {
  if (!action) return 'I will do it here.';
  return `I change the ${entityLabel(action.entity)}.`;
}

function plainReply(answer) {
  return {
    mode: 'plain',
    answer: cleanText(answer),
    steps: [],
    rawJson: stringifyForHistory({ mode: 'plain', answer: cleanText(answer), steps: [] }),
  };
}

function parseJsonObject(rawText) {
  const cleaned = cleanText(rawText);
  if (!cleaned) return null;
  try {
    return JSON.parse(cleaned);
  } catch {
    const withoutFence = cleaned
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '');
    try {
      return JSON.parse(withoutFence);
    } catch {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start >= 0 && end > start) {
        try {
          return JSON.parse(cleaned.slice(start, end + 1));
        } catch {
          return null;
        }
      }
      return null;
    }
  }
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function stringifyForHistory(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}
