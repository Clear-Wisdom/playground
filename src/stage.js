import { ENTITIES, ENTITY_EMOJIS, ENTITY_POSITIONS } from './entities.js';
import { State } from './state.js';

const frameModules = import.meta.glob('../entities/character/*.png', { eager: true, query: '?url', import: 'default' });

const frameByNum = {};
for (const [path, url] of Object.entries(frameModules)) {
  const m = path.match(/(\d+)\.png$/);
  if (m) frameByNum[parseInt(m[1], 10)] = url;
}

const IDLE_FRAME = frameByNum[1];
const STOP_FRAME = frameByNum[15];
const WALK_FRAMES = [];
for (let i = 2; i <= 14; i++) {
  if (frameByNum[i]) WALK_FRAMES.push(frameByNum[i]);
}

const FRAME_INTERVAL_MS = 70;
const STOP_DURATION_MS = 130;
const ACTIVITY_HOLD_MS = 5000;
const WALK_SPEED_PX_PER_SEC = 220;
const INITIAL_CHARACTER_POSITION = { x: 50, y: 85 };
const CARRIED_OFFSET = { x: 4, y: 6 };

[IDLE_FRAME, STOP_FRAME, ...WALK_FRAMES].forEach(url => {
  if (!url) return;
  const img = new Image();
  img.src = url;
});

export function initStage(container) {
  container.replaceChildren();
  const entityEls = new Map();
  const entityPositions = {};
  const carriedEntities = new Map();

  const hint = document.createElement('div');
  hint.className = 'stage-hint';
  hint.textContent = 'Click to move. Hover entities to see their state.';
  container.appendChild(hint);

  // Render entities first so the character renders on top.
  for (const [key, entity] of Object.entries(ENTITIES)) {
    const pos = ENTITY_POSITIONS[key];
    if (!pos) continue;
    entityPositions[key] = { ...pos };
    const entityEl = createEntityEl(key, entity, pos);
    entityEls.set(key, entityEl);
    container.appendChild(entityEl);
  }

  const character = document.createElement('div');
  character.className = 'character';
  character.style.left = INITIAL_CHARACTER_POSITION.x + '%';
  character.style.top = INITIAL_CHARACTER_POSITION.y + '%';

  const speech = document.createElement('div');
  speech.className = 'speech-bubble';

  const sprite = document.createElement('img');
  sprite.className = 'character-sprite';
  sprite.src = IDLE_FRAME;
  sprite.draggable = false;
  sprite.alt = '';

  character.append(speech, sprite);
  container.appendChild(character);

  let walkInterval = null;
  let moveSeq = 0;
  let speechTimeout = null;

  function startWalkCycle() {
    if (walkInterval) clearInterval(walkInterval);
    let i = 0;
    walkInterval = setInterval(() => {
      sprite.src = WALK_FRAMES[i % WALK_FRAMES.length];
      i++;
    }, FRAME_INTERVAL_MS);
  }

  function stopWalkCycle() {
    if (walkInterval) {
      clearInterval(walkInterval);
      walkInterval = null;
    }
  }

  // Shared movement primitive. Both manual clicks and scripted Gemini actions
  // use this path, so animation timing/facing stays consistent.
  function moveToPercent(targetXPct, targetYPct) {
    const rect = container.getBoundingClientRect();
    const targetX = targetXPct / 100 * rect.width;
    const targetY = targetYPct / 100 * rect.height;

    const charRect = character.getBoundingClientRect();
    const fromX = charRect.left + charRect.width / 2 - rect.left;
    const fromY = charRect.top + charRect.height / 2 - rect.top;

    const dx = targetX - fromX;
    const dy = targetY - fromY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < 5) return Promise.resolve(true);

    const duration = Math.max(0.25, distance / WALK_SPEED_PX_PER_SEC);

    if (dx > 0) character.classList.add('facing-right');
    else if (dx < 0) character.classList.remove('facing-right');

    moveSeq++;
    const seq = moveSeq;

    startWalkCycle();
    character.style.transition = `left ${duration}s linear, top ${duration}s linear`;
    moveCarriedEntities(targetXPct, targetYPct, duration);
    character.style.left = targetXPct + '%';
    character.style.top = targetYPct + '%';

    return new Promise(resolve => {
      setTimeout(() => {
        if (seq !== moveSeq) {
          resolve(false);
          return;
        }
        stopWalkCycle();
        sprite.src = STOP_FRAME;
        setTimeout(() => {
          if (seq === moveSeq) sprite.src = IDLE_FRAME;
          resolve(seq === moveSeq);
        }, STOP_DURATION_MS);
      }, duration * 1000);
    });
  }

  // Public method used by chat.js simulation steps. Entity coordinates live in
  // ENTITY_POSITIONS, so the model only needs to name an entity key.
  function moveToEntity(entityKey) {
    const pos = entityPositions[entityKey] || ENTITY_POSITIONS[entityKey];
    if (!pos) return Promise.resolve(false);
    return moveToPercent(pos.x, pos.y);
  }

  // Public method used by chat.js to show each step.say as an in-world speech
  // bubble. The optional entity key highlights the object being referenced.
  function say(text, entityKey = '') {
    if (speechTimeout) clearTimeout(speechTimeout);
    speech.textContent = text;
    // Flip the bubble below the character when near the top of the stage,
    // otherwise it gets clipped above the viewport.
    speech.classList.toggle('speech-below', getCharacterPosition().y < 20);
    speech.classList.add('visible');
    flashEntity(entityKey, ACTIVITY_HOLD_MS);

    return new Promise(resolve => {
      speechTimeout = setTimeout(() => {
        speech.classList.remove('visible');
        resolve();
      }, ACTIVITY_HOLD_MS);
    });
  }

  // Lightweight visual acknowledgement for actions that use or mutate an
  // entity. State changes are not performed here; chat.js owns State.world.
  function flashEntity(entityKey, duration = 900) {
    if (!entityKey) return;
    const el = container.querySelector(`[data-entity="${CSS.escape(entityKey)}"]`);
    if (!el) return;
    el.classList.add('entity-active');
    setTimeout(() => el.classList.remove('entity-active'), duration);
  }

  // Public method used by chat.js for entity motion. The model gives semantic
  // action details for state/history, but the visual engine only obeys the
  // explicit instruction field: grab, drop, or none.
  function executeAction(action, focusEntity = '') {
    if (!action?.entity || !entityEls.has(action.entity)) return;

    if (action.instruction === 'grab') {
      attachEntityToCharacter(action.entity);
    } else if (action.instruction === 'drop') {
      releaseEntity(action.entity, focusEntity);
    }

    flashEntity(action.entity, ACTIVITY_HOLD_MS);
  }

  function attachEntityToCharacter(entityKey) {
    const el = entityEls.get(entityKey);
    if (!el) return;

    const index = carriedEntities.size;
    const offset = {
      x: CARRIED_OFFSET.x + index * 2.2,
      y: CARRIED_OFFSET.y + index * 1.8,
    };
    carriedEntities.set(entityKey, offset);
    el.classList.add('entity-carried');

    const charPos = getCharacterPosition();
    setEntityPosition(entityKey, {
      x: charPos.x + offset.x,
      y: charPos.y + offset.y,
    });
  }

  function releaseEntity(entityKey, targetEntity = '') {
    carriedEntities.delete(entityKey);
    const el = entityEls.get(entityKey);
    if (!el) return;
    el.classList.remove('entity-carried');

    const target = targetEntity && targetEntity !== entityKey
      ? entityPositions[targetEntity] || ENTITY_POSITIONS[targetEntity]
      : null;
    const charPos = getCharacterPosition();
    setEntityPosition(entityKey, target || { x: charPos.x, y: charPos.y + 4 });
  }

  function moveCarriedEntities(targetXPct, targetYPct, duration) {
    for (const [entityKey, offset] of carriedEntities.entries()) {
      setEntityPosition(entityKey, {
        x: targetXPct + offset.x,
        y: targetYPct + offset.y,
      }, duration);
    }
  }

  function setEntityPosition(entityKey, pos, duration = 0) {
    const el = entityEls.get(entityKey);
    if (!el) return;

    entityPositions[entityKey] = { x: pos.x, y: pos.y };
    if (duration > 0) {
      el.style.transition = `left ${duration}s linear, top ${duration}s linear`;
    } else {
      el.style.transition = 'none';
    }
    el.style.left = pos.x + '%';
    el.style.top = pos.y + '%';

    if (duration <= 0) {
      requestAnimationFrame(() => {
        el.style.transition = '';
      });
    }
  }

  function getCharacterPosition() {
    return {
      x: parseFloat(character.style.left) || INITIAL_CHARACTER_POSITION.x,
      y: parseFloat(character.style.top) || INITIAL_CHARACTER_POSITION.y,
    };
  }

  // Resets the visual starting point between independent simulations. This does
  // not touch State.world; chat.js decides when entity state should reset.
  function resetCharacter() {
    moveSeq++;
    stopWalkCycle();
    carriedEntities.clear();
    if (speechTimeout) clearTimeout(speechTimeout);
    speech.classList.remove('visible');
    speech.textContent = '';
    sprite.src = IDLE_FRAME;
    character.classList.remove('facing-right');
    character.style.transition = 'none';
    character.style.left = INITIAL_CHARACTER_POSITION.x + '%';
    character.style.top = INITIAL_CHARACTER_POSITION.y + '%';
    requestAnimationFrame(() => {
      character.style.transition = '';
    });

    for (const [entityKey, pos] of Object.entries(ENTITY_POSITIONS)) {
      const el = entityEls.get(entityKey);
      if (!el) continue;
      el.classList.remove('entity-carried', 'entity-active');
      setEntityPosition(entityKey, pos);
    }
  }

  container.addEventListener('click', e => {
    const rect = container.getBoundingClientRect();
    const targetXPct = (e.clientX - rect.left) / rect.width * 100;
    const targetYPct = (e.clientY - rect.top) / rect.height * 100;
    moveToPercent(targetXPct, targetYPct);
  });

  // Controller returned to main.js, then passed into chat.js. Keep this small:
  // stage.js should expose visuals, not Gemini parsing or world-state logic.
  return {
    moveToEntity,
    say,
    flashEntity,
    executeAction,
    resetCharacter,
  };
}

function createEntityEl(key, entity, pos) {
  const el = document.createElement('div');
  el.className = 'entity';
  if (pos.y < 30) el.classList.add('entity-top');
  el.style.left = pos.x + '%';
  el.style.top = pos.y + '%';
  el.dataset.entity = key;

  const icon = document.createElement('div');
  icon.className = 'entity-icon';
  icon.textContent = ENTITY_EMOJIS[key] || '?';
  el.appendChild(icon);

  const tooltip = document.createElement('div');
  tooltip.className = 'entity-tooltip';
  el.appendChild(tooltip);

  el.addEventListener('mouseenter', () => {
    tooltip.replaceChildren();

    const title = document.createElement('strong');
    title.textContent = entity.label;
    tooltip.appendChild(title);

    const stateInfo = State.world[key];
    if (stateInfo && Object.keys(stateInfo).length > 0) {
      for (const [stateName, value] of Object.entries(stateInfo)) {
        const row = document.createElement('div');
        row.className = 'tooltip-state';
        row.textContent = `${stateName}: ${value}`;
        tooltip.appendChild(row);
      }
    } else {
      const row = document.createElement('div');
      row.className = 'tooltip-no-state';
      row.textContent = '(no state)';
      tooltip.appendChild(row);
    }
  });

  return el;
}
