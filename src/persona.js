import { State } from './state.js';
import { PERSONA_PRESET } from './presets.js';

export function initPersona(container) {
  container.replaceChildren();

  const intro = document.createElement('p');
  intro.className = 'note';
  intro.textContent = "Define your friend's persona as (dimension, value) pairs. Saved automatically. Click \"Load preset\" to load defaults from src/presets.js.";
  container.appendChild(intro);

  const table = document.createElement('table');
  table.className = 'persona-table';
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  ['Dimension', 'Value', ''].forEach(label => {
    const th = document.createElement('th');
    th.textContent = label;
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  table.appendChild(tbody);
  container.appendChild(table);

  const buttonRow = document.createElement('div');
  buttonRow.className = 'row';

  const addBtn = document.createElement('button');
  addBtn.textContent = '+ Add row';

  const presetBtn = document.createElement('button');
  presetBtn.className = 'secondary';
  presetBtn.textContent = 'Load preset';

  buttonRow.append(addBtn, presetBtn);
  container.appendChild(buttonRow);

  function renderRows() {
    tbody.replaceChildren();
    State.persona.forEach((row, i) => {
      const tr = document.createElement('tr');

      const tdDim = document.createElement('td');
      const dim = document.createElement('input');
      dim.type = 'text';
      dim.placeholder = 'e.g. age, MBTI';
      dim.value = row.dimension || '';
      dim.addEventListener('input', () => {
        State.persona[i].dimension = dim.value;
        State.save();
      });
      tdDim.appendChild(dim);

      const tdVal = document.createElement('td');
      const val = document.createElement('textarea');
      val.rows = 1;
      val.placeholder = 'e.g. 24, INFP';
      val.value = row.value || '';
      val.addEventListener('input', () => {
        State.persona[i].value = val.value;
        State.save();
      });
      tdVal.appendChild(val);

      const tdDel = document.createElement('td');
      const del = document.createElement('button');
      del.className = 'del-btn';
      del.textContent = '×';
      del.addEventListener('click', () => {
        State.persona.splice(i, 1);
        State.save();
        renderRows();
      });
      tdDel.appendChild(del);

      tr.append(tdDim, tdVal, tdDel);
      tbody.appendChild(tr);
    });
  }

  addBtn.addEventListener('click', () => {
    State.persona.push({ dimension: '', value: '' });
    State.save();
    renderRows();
  });

  presetBtn.addEventListener('click', () => {
    if (PERSONA_PRESET.length === 0) {
      alert('No preset defined yet. Edit src/presets.js → PERSONA_PRESET to add yours.');
      return;
    }
    if (State.persona.length > 0 && !confirm('Replace current persona with preset?')) return;
    State.persona = PERSONA_PRESET.map(p => ({ ...p }));
    State.save();
    renderRows();
  });

  renderRows();
}
