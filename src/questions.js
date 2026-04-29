import { QUESTIONS_PRESET } from './presets.js';

export function initQuestions(container) {
  container.replaceChildren();

  const intro = document.createElement('p');
  intro.className = 'note';
  intro.textContent = 'Use these preset questions. Copying a question also places it in the chat input.';
  container.appendChild(intro);

  const list = document.createElement('ol');
  list.className = 'question-list';
  QUESTIONS_PRESET.forEach((q, i) => {
    list.appendChild(renderQuestionItem(q, i));
  });
  container.appendChild(list);
}

function renderQuestionItem(q, i) {
  const item = document.createElement('li');
  item.className = 'question-item';

  const content = document.createElement('div');
  content.className = 'question-content';

  const number = document.createElement('span');
  number.className = 'question-num';
  number.textContent = String(i + 1).padStart(2, '0');

  const text = document.createElement('p');
  text.className = 'question-text';
  text.textContent = q.text;

  content.append(number, text);

  const actions = document.createElement('div');
  actions.className = 'question-actions';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'secondary small';
  copyBtn.textContent = 'Copy';
  copyBtn.setAttribute('aria-label', `Copy question ${i + 1} to chat`);

  const status = document.createElement('span');
  status.className = 'status question-copy-status';

  copyBtn.addEventListener('click', async () => {
    copyBtn.disabled = true;
    status.textContent = '';
    status.className = 'status question-copy-status';
    try {
      const result = await copyQuestionToChat(q.text);
      status.textContent = result.inserted
        ? (result.copied ? 'Copied to chat.' : 'Added to chat.')
        : 'Copied.';
      status.className = 'status success question-copy-status';
      setTimeout(() => { status.textContent = ''; }, 1800);
    } catch (e) {
      status.textContent = e.message;
      status.className = 'status error question-copy-status';
    } finally {
      copyBtn.disabled = false;
    }
  });

  actions.append(copyBtn, status);
  item.append(content, actions);
  return item;
}

async function copyQuestionToChat(text) {
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }

  const chatInput = document.getElementById('chatInput');
  const inserted = Boolean(chatInput && !chatInput.disabled);
  if (inserted) {
    chatInput.value = text;
    chatInput.dispatchEvent(new Event('input', { bubbles: true }));
    chatInput.focus();
  }

  if (!copied && !inserted) {
    throw new Error('Copy failed.');
  }

  return { copied, inserted };
}
