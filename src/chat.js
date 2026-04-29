import { State } from './state.js';
import { generate } from './gemini.js';
import {
  applyActionToWorld,
  buildChatContentsForGemini,
  buildStructuredChatPrompt,
  CHAT_RESPONSE_SCHEMA,
  displayTextForReply,
  interactionLinesForReply,
  parseStructuredChatReply,
} from './simulation.js';

export function initChat(container, stageController) {
  container.replaceChildren();

  const header = document.createElement('h2');
  header.textContent = 'Chat';

  const messagesDiv = document.createElement('div');
  messagesDiv.className = 'chat-messages';

  const form = document.createElement('form');
  form.className = 'chat-form';

  const input = document.createElement('input');
  input.id = 'chatInput';
  input.type = 'text';
  input.placeholder = 'Talk to your twin...';
  input.autocomplete = 'off';

  const sendBtn = document.createElement('button');
  sendBtn.type = 'submit';
  sendBtn.textContent = 'Send';

  form.append(input, sendBtn);

  const resetRow = document.createElement('div');
  resetRow.className = 'chat-reset';
  const resetBtn = document.createElement('button');
  resetBtn.className = 'secondary small';
  resetBtn.textContent = 'Reset';
  resetRow.appendChild(resetBtn);

  container.append(header, messagesDiv, form, resetRow);

  let processing = false;

  function renderMessages() {
    messagesDiv.replaceChildren();
    if (State.chatHistory.length === 0 && !processing) {
      const hint = document.createElement('div');
      hint.className = 'empty-hint';
      hint.textContent = 'No messages yet.';
      messagesDiv.appendChild(hint);
      return;
    }
    State.chatHistory.forEach(msg => {
      const div = document.createElement('div');
      div.className = `chat-msg chat-${msg.role}`;
      const role = document.createElement('div');
      role.className = 'chat-role';
      role.textContent = msg.role === 'user' ? 'You' : 'Twin';
      const text = document.createElement('div');
      text.className = 'chat-text';
      renderMessageBody(text, msg);
      div.append(role, text);
      messagesDiv.appendChild(div);
    });
    if (processing) messagesDiv.appendChild(createProcessingMessage());
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
  }

  function renderMessageBody(textEl, msg) {
    const displayText = msg.displayText || msg.parts?.[0]?.text || '';
    const interactionLines = getInteractionLines(msg);
    if (msg.role !== 'model' || interactionLines.length === 0) {
      textEl.textContent = displayText;
      return;
    }

    const messageLines = displayText.split('\n').filter(line => line.trim());
    if (messageLines.length !== interactionLines.length) {
      textEl.textContent = displayText;
      const meta = document.createElement('div');
      meta.className = 'chat-interaction';
      meta.textContent = interactionLines.join(' ');
      textEl.appendChild(meta);
      return;
    }

    for (let i = 0; i < messageLines.length; i++) {
      const step = document.createElement('div');
      step.className = 'chat-step';

      const line = document.createElement('div');
      line.className = 'chat-step-text';
      line.textContent = messageLines[i];

      const meta = document.createElement('div');
      meta.className = 'chat-interaction';
      meta.textContent = interactionLines[i];

      step.append(line, meta);
      textEl.appendChild(step);
    }
  }

  function getInteractionLines(msg) {
    if (Array.isArray(msg.interactionLines)) return msg.interactionLines.filter(Boolean);
    return interactionLinesForReply(msg.structured);
  }

  function createProcessingMessage() {
    const div = document.createElement('div');
    div.className = 'chat-msg chat-model chat-processing';

    const role = document.createElement('div');
    role.className = 'chat-role';
    role.textContent = 'Twin';

    const text = document.createElement('div');
    text.className = 'chat-text';
    text.setAttribute('aria-live', 'polite');

    const label = document.createElement('span');
    label.className = 'processing-label';
    label.textContent = 'Processing';

    const dots = document.createElement('span');
    dots.className = 'processing-dots';
    dots.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement('span');
      dot.className = 'processing-dot';
      dot.textContent = '.';
      dots.appendChild(dot);
    }

    text.append(label, dots);
    div.append(role, text);
    return div;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    resetPendingSimulationWorld(stageController);

    State.chatHistory.push({ role: 'user', parts: [{ text }] });
    State.save();
    input.value = '';
    sendBtn.disabled = true;
    input.disabled = true;
    processing = true;
    renderMessages();
    try {
      // Ask Gemini for the same JSON envelope on every turn. The model decides
      // inside that envelope whether this is a plain text answer or a staged
      // simulation using the current entity list and world state.
      const rawReply = await generate(
        buildStructuredChatPrompt(State.generateSystemPrompt(), State.world),
        buildChatContentsForGemini(State.chatHistory),
        {
          responseMimeType: 'application/json',
          responseJsonSchema: CHAT_RESPONSE_SCHEMA,
          temperature: 0.35,
        },
      );
      const reply = parseStructuredChatReply(rawReply);
      const displayText = displayTextForReply(reply);

      // Store both forms of the model response:
      // - displayText is what humans read in the chat panel.
      // - rawJson is what future Gemini turns receive as model history.
      State.chatHistory.push({
        role: 'model',
        parts: [{ text: displayText }],
        displayText,
        interactionLines: interactionLinesForReply(reply),
        rawJson: reply.rawJson || rawReply,
        structured: reply,
      });
      processing = false;
      State.save();
      renderMessages();
      if (reply.mode === 'simulation') {
        await runSimulation(reply, stageController);
      }
    } catch (err) {
      processing = false;
      State.chatHistory.push({ role: 'model', parts: [{ text: '[Error: ' + err.message + ']' }] });
    } finally {
      processing = false;
      State.save();
      renderMessages();
      sendBtn.disabled = false;
      input.disabled = false;
      input.focus();
    }
  });

  resetBtn.addEventListener('click', () => {
    if (State.chatHistory.length === 0) return;
    if (confirm('Clear chat history?')) {
      State.chatHistory = [];
      State.save();
      renderMessages();
    }
  });

  renderMessages();
}

// Executes sanitized simulation steps after the chat message is saved. Movement
// and speech are visual concerns owned by stage.js; state mutation stays here so
// State.world remains the single source of truth for entity state.
async function runSimulation(reply, stageController) {
  if (!stageController) return;
  for (const step of reply.steps) {
    const focusEntity = step.focusEntity || step.actions?.[0]?.entity || '';
    if (focusEntity) await stageController.moveToEntity(focusEntity);

    const speech = stageController.say(step.say, focusEntity);
    for (const action of step.actions || []) {
      stageController.executeAction?.(action, focusEntity);
      applyActionToWorld(action, State.world);
    }
    State.save();
    await speech;
  }

  // Preserve the final simulated state until the user sends the next message.
  // On that next submit, resetPendingSimulationWorld() restores initial entity
  // state before Gemini receives the next prompt.
  State.simulationNeedsReset = true;
  State.save();
}

function resetPendingSimulationWorld(stageController) {
  if (!State.simulationNeedsReset) return;
  State.resetWorld();
  stageController?.resetCharacter?.();
  State.save();
}
