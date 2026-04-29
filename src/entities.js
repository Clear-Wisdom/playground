// =============================================================================
// entities.js — single source of truth for the 20 world entities.
// =============================================================================
// Each entity has:
//   - label:        human-readable name
//   - description:  one-line description for LLM prompts
//   - container:    (optional) true if it can hold other entities/items inside
//   - states:       { stateName: { values: [...], default: '...' } }
//                   describes observable / changeable properties
//   - actions:      [{ type, verb, [state, to], description }]
//                   each action's `type` is one of the three ACTION_TYPES values
//
// ACTION TYPES (per the assignment PDF):
//   move          carry the object to another location (object stays visible)
//   take          put into agent's possession (pocket, body, stomach)
//   change-state  toggle a state property on the object
//
// USAGE
//   import { ENTITIES, ACTION_TYPES } from './entities.js';
//
// To extend later: add new entries to ENTITIES with the same shape. Code that
// builds LLM prompts, validates actions, or initializes the world should read
// from this file rather than hard-coding entity names.
// =============================================================================

export const ACTION_TYPES = Object.freeze({
  MOVE: 'move',
  TAKE: 'take',
  CHANGE_STATE: 'change-state',
});

export const ENTITIES = {
  bed: {
    label: 'Bed',
    description: 'A single bed against the wall.',
    states: {
      tidiness: { values: ['made', 'unmade'], default: 'unmade' },
      occupant: { values: ['empty', 'occupied'], default: 'empty' },
    },
    actions: [
      { type: 'change-state', verb: 'sit', state: 'occupant', to: 'occupied' },
      { type: 'change-state', verb: 'lie', state: 'occupant', to: 'occupied' },
      { type: 'change-state', verb: 'make', state: 'tidiness', to: 'made' },
      { type: 'change-state', verb: 'unmake', state: 'tidiness', to: 'unmade' },
      { type: 'change-state', verb: 'get-off', state: 'occupant', to: 'empty' },
    ],
  },

  phone: {
    label: 'Phone',
    description: 'Smartphone, primary personal device.',
    states: {
      charging: { values: ['yes', 'no'], default: 'no' },
      activity: { values: ['idle', 'scrolling'], default: 'idle' },
    },
    actions: [
      { type: 'change-state', verb: 'scroll', state: 'activity', to: 'scrolling' },
      { type: 'change-state', verb: 'plug-in', state: 'charging', to: 'yes' },
      { type: 'move', verb: 'carry' },
    ],
  },

  desk: {
    label: 'Desk',
    description: 'Work desk with a drawer; surface holds the laptop, lamp, and other small items.',
    container: true,
    states: {
      drawer: { values: ['open', 'closed'], default: 'closed' },
      tidiness: { values: ['clean', 'cluttered'], default: 'cluttered' },
    },
    actions: [
      { type: 'change-state', verb: 'open-drawer', state: 'drawer', to: 'open' },
      { type: 'change-state', verb: 'close-drawer', state: 'drawer', to: 'closed' },
      { type: 'change-state', verb: 'tidy-surface', state: 'tidiness', to: 'clean', description: 'Clear and tidy the desk surface.' },
      { type: 'change-state', verb: 'mess-up', state: 'tidiness', to: 'cluttered' },
      { type: 'take', verb: 'take-from-drawer', description: 'Take an item out of the drawer (drawer must be open).' },
      { type: 'move', verb: 'put-into-drawer', description: 'Put an item into the drawer.' },
    ],
  },

  chair: {
    label: 'Chair',
    description: 'Desk chair.',
    states: {
      occupant: { values: ['empty', 'occupied'], default: 'empty' },
    },
    actions: [
      { type: 'change-state', verb: 'sit', state: 'occupant', to: 'occupied' },
      { type: 'change-state', verb: 'get-up', state: 'occupant', to: 'empty' },
    ],
  },

  laptop: {
    label: 'Laptop',
    description: 'Personal laptop, used for work and watching videos.',
    states: {
      power: { values: ['on', 'off'], default: 'off' },
      lid: { values: ['open', 'closed'], default: 'closed' },
      activity: { values: ['idle', 'working', 'watching'], default: 'idle' },
    },
    actions: [
      { type: 'change-state', verb: 'work', state: 'activity', to: 'working' },
      { type: 'change-state', verb: 'watch', state: 'activity', to: 'watching' },
      { type: 'change-state', verb: 'open-lid', state: 'lid', to: 'open' },
      { type: 'change-state', verb: 'close-lid', state: 'lid', to: 'closed' },
      { type: 'change-state', verb: 'turn-on', state: 'power', to: 'on' },
      { type: 'change-state', verb: 'turn-off', state: 'power', to: 'off' },
    ],
  },

  closet: {
    label: 'Closet',
    description: 'Wardrobe holding clothes.',
    container: true,
    states: {
      door: { values: ['open', 'closed'], default: 'closed' },
    },
    actions: [
      { type: 'change-state', verb: 'open', state: 'door', to: 'open' },
      { type: 'change-state', verb: 'close', state: 'door', to: 'closed' },
      { type: 'take', verb: 'take-clothes', description: 'Take an item of clothing out of the closet.' },
      { type: 'move', verb: 'put-clothes-in', description: 'Put clothes into the closet.' },
    ],
  },

  clothes: {
    label: 'Clothes',
    description: 'Clothes for gym, going out, or keeping warm.',
    states: {
      worn: { values: ['yes', 'no'], default: 'yes' },
      outfit: { values: ['home', 'gym', 'outside', 'thick'], default: 'home' },
    },
    actions: [
      { type: 'change-state', verb: 'wear', state: 'worn', to: 'yes' },
      { type: 'change-state', verb: 'change-into-gym', state: 'outfit', to: 'gym' },
      { type: 'change-state', verb: 'change-into-outside', state: 'outfit', to: 'outside' },
      { type: 'change-state', verb: 'wear-thick-clothes', state: 'outfit', to: 'thick' },
    ],
  },

  nightstand: {
    label: 'Nightstand',
    description: 'Small table with a drawer next to the bed; holds the alarm clock and phone on top.',
    container: true,
    states: {
      drawer: { values: ['open', 'closed'], default: 'closed' },
    },
    actions: [
      { type: 'change-state', verb: 'open-drawer', state: 'drawer', to: 'open' },
      { type: 'change-state', verb: 'close-drawer', state: 'drawer', to: 'closed' },
      { type: 'take', verb: 'take-from-drawer', description: 'Take an item out of the drawer (drawer must be open).' },
      { type: 'move', verb: 'put-into-drawer', description: 'Put an item into the drawer.' },
    ],
  },

  fridge: {
    label: 'Fridge',
    description: 'Mini-fridge holding food and drinks.',
    container: true,
    states: {
      door: { values: ['open', 'closed'], default: 'closed' },
    },
    actions: [
      { type: 'change-state', verb: 'open', state: 'door', to: 'open' },
      { type: 'change-state', verb: 'close', state: 'door', to: 'closed' },
      { type: 'take', verb: 'take-food', description: 'Take food out of the fridge.' },
      { type: 'take', verb: 'take-drink', description: 'Take a drink out of the fridge.' },
      { type: 'move', verb: 'put-in', description: 'Put an item into the fridge.' },
    ],
  },

  'desk-lamp': {
    label: 'Desk lamp',
    description: 'Adjustable lamp on the desk.',
    states: {
      power: { values: ['on', 'off'], default: 'off' },
    },
    actions: [
      { type: 'change-state', verb: 'turn-on', state: 'power', to: 'on' },
      { type: 'change-state', verb: 'turn-off', state: 'power', to: 'off' },
    ],
  },

  'alarm-clock': {
    label: 'Alarm clock',
    description: 'Digital alarm clock on the nightstand.',
    states: {
      ringing: { values: ['yes', 'no'], default: 'no' },
      'alarm-set': { values: ['yes', 'no'], default: 'yes' },
    },
    actions: [
      { type: 'change-state', verb: 'set-time', state: 'alarm-set', to: 'yes' },
      { type: 'change-state', verb: 'start-ring', state: 'ringing', to: 'yes' },
      { type: 'change-state', verb: 'turn-off-ring', state: 'ringing', to: 'no' },
      { type: 'change-state', verb: 'enable-alarm', state: 'alarm-set', to: 'yes' },
      { type: 'change-state', verb: 'disable-alarm', state: 'alarm-set', to: 'no' },
    ],
  },

  'water-bottle': {
    label: 'Water bottle',
    description: 'Refillable water bottle.',
    states: {
      contents: { values: ['empty', 'water'], default: 'water' },
    },
    actions: [
      { type: 'change-state', verb: 'drink', state: 'contents', to: 'empty' },
      { type: 'change-state', verb: 'refill', state: 'contents', to: 'water' },
      { type: 'move', verb: 'carry' },
    ],
  },

  headphones: {
    label: 'Headphones',
    description: 'Over-ear wireless headphones.',
    states: {
      worn: { values: ['yes', 'no'], default: 'no' },
      activity: { values: ['idle', 'listening'], default: 'idle' },
    },
    actions: [
      { type: 'change-state', verb: 'wear', state: 'worn', to: 'yes' },
      { type: 'change-state', verb: 'listen', state: 'activity', to: 'listening' },
    ],
  },

  watch: {
    label: 'Watch',
    description: 'Wristwatch usually kept on the desk.',
    states: {
      worn: { values: ['yes', 'no'], default: 'no' },
    },
    actions: [
      { type: 'change-state', verb: 'wear', state: 'worn', to: 'yes' },
      { type: 'move', verb: 'carry' },
    ],
  },

  'ceiling-light': {
    label: 'Ceiling light',
    description: 'Overhead room light, controlled from a wall switch.',
    states: {
      power: { values: ['on', 'off'], default: 'off' },
    },
    actions: [
      { type: 'change-state', verb: 'turn-on', state: 'power', to: 'on' },
      { type: 'change-state', verb: 'turn-off', state: 'power', to: 'off' },
    ],
  },

  speaker: {
    label: 'Speaker',
    description: 'Bluetooth speaker for music.',
    states: {
      power: { values: ['off', 'playing'], default: 'off' },
    },
    actions: [
      { type: 'change-state', verb: 'turn-on', state: 'power', to: 'playing' },
      { type: 'change-state', verb: 'play-music', state: 'power', to: 'playing' },
      { type: 'change-state', verb: 'turn-off', state: 'power', to: 'off' },
    ],
  },

  window: {
    label: 'Window',
    description: 'Window with curtains.',
    states: {
      window: { values: ['open', 'closed'], default: 'closed' },
      curtain: { values: ['open', 'closed'], default: 'closed' },
    },
    actions: [
      { type: 'change-state', verb: 'open-window', state: 'window', to: 'open' },
      { type: 'change-state', verb: 'close-window', state: 'window', to: 'closed' },
      { type: 'change-state', verb: 'open-curtain', state: 'curtain', to: 'open' },
      { type: 'change-state', verb: 'close-curtain', state: 'curtain', to: 'closed' },
    ],
  },

  shoes: {
    label: 'Shoes',
    description: 'Pair of shoes near the entrance. Required to go outside.',
    states: {
      worn: { values: ['yes', 'no'], default: 'no' },
      laces: { values: ['untied', 'tied'], default: 'untied' },
    },
    actions: [
      { type: 'move', verb: 'carry', description: 'Pick up the shoes and carry them.' },
      { type: 'change-state', verb: 'put-on', state: 'worn', to: 'yes' },
      { type: 'change-state', verb: 'take-off', state: 'worn', to: 'no' },
      { type: 'change-state', verb: 'tie-laces', state: 'laces', to: 'tied' },
    ],
  },

  mug: {
    label: 'Mug',
    description: 'Ceramic mug used for warm drinks like tea, coffee, or warm water.',
    states: {
      contents: { values: ['empty', 'water', 'tea', 'coffee'], default: 'empty' },
    },
    actions: [
      { type: 'change-state', verb: 'fill-with-water', state: 'contents', to: 'water', description: 'Fill with warm water.' },
      { type: 'change-state', verb: 'fill-with-tea', state: 'contents', to: 'tea' },
      { type: 'change-state', verb: 'fill-with-coffee', state: 'contents', to: 'coffee' },
      { type: 'change-state', verb: 'sip', state: 'contents', to: 'empty' },
    ],
  },

  'trash-can': {
    label: 'Trash can',
    description: 'Small bin under the desk.',
    container: true,
    states: {
      fullness: { values: ['empty', 'has-trash', 'full'], default: 'empty' },
    },
    actions: [
      { type: 'change-state', verb: 'throw-in', state: 'fullness', to: 'has-trash', description: 'Throw an item into the trash; fullness increases.' },
      { type: 'change-state', verb: 'empty', state: 'fullness', to: 'empty' },
    ],
  },

  bag: {
    label: 'Bag / backpack',
    description: 'Backpack used to carry the laptop and other items outside.',
    container: true,
    states: {
      held: { values: ['yes', 'no'], default: 'no' },
    },
    actions: [
      { type: 'take', verb: 'pick-up', state: 'held', to: 'yes', description: 'Pick up and hold the bag.' },
      { type: 'change-state', verb: 'put-down', state: 'held', to: 'no', description: 'Put the bag down.' },
      { type: 'take', verb: 'take-item-out', description: 'Take a specific item out of the bag.' },
      { type: 'move', verb: 'put-item-in', description: 'Put a specific item into the bag.' },
    ],
  },

  microwave: {
    label: 'Microwave',
    description: 'Countertop microwave near the fridge.',
    container: true,
    states: {
      power: { values: ['off', 'cooking'], default: 'off' },
    },
    actions: [
      { type: 'change-state', verb: 'start', state: 'power', to: 'cooking' },
      { type: 'change-state', verb: 'stop', state: 'power', to: 'off' },
    ],
  },
};

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/** Get a fresh state object for an entity, populated with default values. */
export function initialState(entityKey) {
  const entity = ENTITIES[entityKey];
  if (!entity) throw new Error(`Unknown entity: ${entityKey}`);
  const state = {};
  for (const [name, def] of Object.entries(entity.states)) {
    state[name] = def.default;
  }
  return state;
}

/** Initialize the entire world state: { entityKey: { stateName: value, ... } }. */
export function initialWorldState() {
  const world = {};
  for (const key of Object.keys(ENTITIES)) {
    world[key] = initialState(key);
  }
  return world;
}

// -----------------------------------------------------------------------------
// Presentation: emoji icons + initial stage positions (% of stage width/height)
// -----------------------------------------------------------------------------

export const ENTITY_EMOJIS = {
  bed: '🛏️',
  phone: '📱',
  desk: '🗄️',
  chair: '🪑',
  laptop: '💻',
  closet: '🚪',
  nightstand: '🗃️',
  fridge: '🧊',
  'desk-lamp': '💡',
  'alarm-clock': '⏰',
  'water-bottle': '🧴',
  headphones: '🎧',
  watch: '⌚',
  'ceiling-light': '🔆',
  speaker: '🔊',
  window: '🪟',
  shoes: '👟',
  mug: '☕',
  'trash-can': '🗑️',
  bag: '🎒',
  microwave: '🍱',
  clothes: '👕',
};

export const ENTITY_POSITIONS = {
  window: { x: 50, y: 10 },
  'ceiling-light': { x: 35, y: 6 },
  fridge: { x: 78, y: 15 },
  microwave: { x: 92, y: 18 },
  mug: { x: 72, y: 22 },
  'desk-lamp': { x: 50, y: 32 },
  laptop: { x: 45, y: 38 },
  desk: { x: 45, y: 44 },
  'water-bottle': { x: 55, y: 38 },
  headphones: { x: 38, y: 38 },
  watch: { x: 58, y: 44 },
  closet: { x: 8, y: 50 },
  clothes: { x: 14, y: 50 },
  speaker: { x: 70, y: 45 },
  chair: { x: 45, y: 58 },
  'alarm-clock': { x: 92, y: 58 },
  phone: { x: 88, y: 60 },
  bed: { x: 78, y: 70 },
  nightstand: { x: 92, y: 67 },
  bag: { x: 18, y: 82 },
  shoes: { x: 10, y: 92 },
  'trash-can': { x: 28, y: 90 },
};

/** List every action verb across all entities, grouped by type. Useful for prompts. */
export function actionsByType() {
  const grouped = Object.fromEntries(Object.values(ACTION_TYPES).map(type => [type, []]));
  for (const [key, entity] of Object.entries(ENTITIES)) {
    for (const action of entity.actions) {
      grouped[action.type].push({ entity: key, ...action });
    }
  }
  return grouped;
}
