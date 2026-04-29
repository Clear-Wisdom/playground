import './styles.css';
import { State } from './state.js';
import { initStage } from './stage.js';
import { initChat } from './chat.js';
import { initPersona } from './persona.js';
import { initQuestions } from './questions.js';
import { initBottomTabs } from './bottomTabs.js';

State.load();

// initStage returns the small visual controller that chat.js uses when Gemini
// chooses mode="simulation".
const stageController = initStage(document.getElementById('stage'));
initChat(document.getElementById('chat'), stageController);
initPersona(document.getElementById('personaPanel'));
initQuestions(document.getElementById('questionsPanel'));
initBottomTabs();
