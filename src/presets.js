// =============================================================================
// PRESETS — pre-defined persona dimensions and test cases.
// =============================================================================
// Edit this file to record your defaults in code. Then click "Load preset" in
// the Persona / Questions panels to load these into the editor.
//
// Loading a preset REPLACES the current editor state (with confirmation if
// non-empty), so it's safe to iterate: edit presets here, reload in the UI.
//
// PERSONA_PRESET item shape:
//   { dimension: string, value: string }
//
// QUESTIONS_PRESET item shape:
//   { type: 'situation' | 'question' | 'test',
//     text: string,
//     myPrediction: string,
//     friendActual: string }
// =============================================================================

export const PERSONA_PRESET = [
  { dimension: 'Gender', value: 'Male' },
  { dimension: 'Age', value: '23 years old' },
  { dimension: 'Nationality', value: 'Korean' },
  {
    dimension: 'Personality',
    value: 'His MBTI is INFP. He usually likes to drink water, except when he is ill or needs some refreshments. He likes a chill, calm mood, and he also likes to set his work environment to create this mood. He is very enthusiastic about his work, and he even has his own preferences for his work life. He needs calm music and fresh air when he needs to focus.',
  },
  {
    dimension: 'Talking habits',
    value: "He speaks very strictly and firmly when he has his own conviction about some issues. He thinks longer and says 'hmm…', 'I don't know…', or 'I think…' often when he is not sure about or confident in what he says. But he has his own convictions in most of what he says.",
  },
];

export const QUESTIONS_PRESET = [
  {
    type: 'question',
    text: 'Consider that you have to work at home. Set up your workspace and start working.',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'You realized you have to leave immediately for an important meeting. What would you do?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'You just woke up. How do you usually wake up and what do you do?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'What do you usually do before going to bed?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'What do you usually do when you are hungry at home?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'Get ready to go out. What do you do?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'You are totally free on Saturday night. What would you do at home?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'You feel sick, so you decided to rest. What would you do?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'You decided to do some digital detox. Without electronic devices, what would you do?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'You need to focus on your work. Is there any routine for that?',
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: "It's 2am, and you cannot fall asleep. What would you do?",
    myPrediction: '',
    friendActual: '',
  },
  {
    type: 'question',
    text: 'Your parents suddenly tell you that they are about to visit your home in 30 minutes. What would you do?',
    myPrediction: '',
    friendActual: '',
  },
];
