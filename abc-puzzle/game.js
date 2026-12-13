/* =========================================================
   ABC Puzzle — a letter game for toddlers (Orbit Games)

   How it works:
   1. A grown-up picks 3–5 letters and a puzzle size.
   2. The child picks a dino buddy.
   3. Each round shows a letter and a picture. The child taps
      the matching letter (the buddy hops onto it) and presses
      Submit. Each right answer = one puzzle piece.
   4. When every piece is found, the puzzle (a different dino)
      is complete.
   ========================================================= */

/* ---------- Settings: change these to tune the game ---------- */
const SETTINGS = {
  version: 'v2026-12-13c',
  minLetters: 3,
  maxLetters: 5,
  optionsPerRound: 4,          // letter buttons to choose from
  defaultPuzzleSize: 4,
  puzzleSizes: {               // pieces: grid shape
    4: { cols: 2, rows: 2 },
    6: { cols: 3, rows: 2 },
    9: { cols: 3, rows: 3 },
  },
  carryMs: 900,                // how long the buddy takes to carry a piece
  nextRoundDelayMs: 600,       // pause after a right answer
  speechRate: 0.85,            // read-aloud speed (1 = normal)
  speechPitch: 1.1,            // slightly brighter voice (1 = normal)
  storageKey: 'orbit-abc-puzzle',
};

/* ---------- The six dinos (buddies and puzzle pictures) ---------- */
const DINOS = [
  { id: 'toffee', name: 'Toffee', img: 'images/toffee.webp' },
  { id: 'minty',  name: 'Minty',  img: 'images/minty.webp' },
  { id: 'tealy',  name: 'Tealy',  img: 'images/tealy.webp' },
  { id: 'spots',  name: 'Spots',  img: 'images/spots.webp' },
  { id: 'rexy',   name: 'Rexy',   img: 'images/rexy.webp' },
  { id: 'sunny',  name: 'Sunny',  img: 'images/sunny.webp' },
];

/* ---------- Simple words and pictures for each letter ----------
   Each letter has 2–3 examples. If a letter comes up more than
   once in a game, it uses a different example each time.        */
const WORDS = {
  A: [['Ant', '🐜'], ['Apple', '🍎'], ['Airplane', '✈️']],
  B: [['Ball', '⚽'], ['Banana', '🍌'], ['Bear', '🐻']],
  C: [['Cat', '🐱'], ['Car', '🚗'], ['Cake', '🎂']],
  D: [['Dog', '🐶'], ['Duck', '🦆'], ['Drum', '🥁']],
  E: [['Egg', '🥚'], ['Elephant', '🐘'], ['Eagle', '🦅']],
  F: [['Fish', '🐟'], ['Frog', '🐸'], ['Flower', '🌸']],
  G: [['Grapes', '🍇'], ['Giraffe', '🦒'], ['Gift', '🎁']],
  H: [['Hat', '🎩'], ['Horse', '🐴'], ['House', '🏠']],
  I: [['Ice cream', '🍦'], ['Ice', '🧊'], ['Island', '🏝️']],
  J: [['Juice', '🧃'], ['Jeans', '👖'], ['Jacket', '🧥']],
  K: [['Kite', '🪁'], ['Koala', '🐨'], ['Key', '🔑']],
  L: [['Lion', '🦁'], ['Lemon', '🍋'], ['Leaf', '🍃']],
  M: [['Moon', '🌙'], ['Monkey', '🐵'], ['Milk', '🥛']],
  N: [['Nose', '👃'], ['Nut', '🥜'], ['Noodles', '🍜']],
  O: [['Orange', '🍊'], ['Owl', '🦉'], ['Octopus', '🐙']],
  P: [['Pig', '🐷'], ['Penguin', '🐧'], ['Pizza', '🍕']],
  Q: [['Queen', '👸'], ['Question', '❓'], ['Quiet', '🤫']],
  R: [['Rabbit', '🐰'], ['Rainbow', '🌈'], ['Rocket', '🚀']],
  S: [['Sun', '☀️'], ['Star', '⭐'], ['Snake', '🐍']],
  T: [['Tree', '🌳'], ['Tiger', '🐯'], ['Train', '🚂']],
  U: [['Umbrella', '☂️'], ['Unicorn', '🦄'], ['Up', '⬆️']],
  V: [['Violin', '🎻'], ['Van', '🚐'], ['Volcano', '🌋']],
  W: [['Whale', '🐳'], ['Watch', '⌚'], ['Watermelon', '🍉']],
  X: [['X-ray', '🩻'], ['Xmas tree', '🎄']],
  Y: [['Yo-yo', '🪀'], ['Yarn', '🧶'], ['Yawn', '🥱']],
  Z: [['Zebra', '🦓'], ['Zero', '0️⃣']],
};

const ALPHABET = Object.keys(WORDS);

/* ---------- Saved settings (kept on this device) ---------- */
const saved = loadSaved();

function loadSaved() {
  const defaults = { letters: [], size: SETTINGS.defaultPuzzleSize, buddy: null, lastPuzzle: null, puzzlesDone: 0, voice: null };
  try {
    return Object.assign(defaults, JSON.parse(localStorage.getItem(SETTINGS.storageKey)) || {});
  } catch (e) {
    return defaults;
  }
}

function save() {
  try { localStorage.setItem(SETTINGS.storageKey, JSON.stringify(saved)); } catch (e) { /* storage off: fine */ }
}

/* ---------- Small helpers ---------- */
const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function plural(n, word) {
  return n + ' ' + word + (n === 1 ? '' : 's');
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('is-active', s.id === id));
  window.scrollTo(0, 0);
}

/* ---------- Voice: reads words aloud with the device's built-in voices ----------
   The grown-up can pick a voice on the setup screen. If they haven't,
   we pick the most natural-sounding female English voice we can find. */
const PREFERRED_VOICES = [
  'Ava', 'Samantha', 'Karen', 'Moira', 'Tessa', 'Serena', 'Allison', 'Susan', 'Zoe',
  'Kate', 'Fiona', 'Victoria', 'Google UK English Female', 'Google US English',
  'Aria', 'Jenny', 'Libby', 'Sonia', 'Natasha', 'Zira',
];
// Joke voices on Apple devices: never pick these by default
const NOVELTY_VOICES = ['Albert', 'Bad News', 'Bahh', 'Bells', 'Boing', 'Bubbles', 'Cellos', 'Good News',
  'Jester', 'Organ', 'Superstar', 'Trinoids', 'Whisper', 'Wobble', 'Zarvox', 'Junior', 'Ralph', 'Fred'];

let englishVoices = [];
let voice = null;

function scoreVoice(v) {
  let score = 0;
  const i = PREFERRED_VOICES.findIndex((name) => v.name.includes(name));
  if (i >= 0) score += 100 - i;                              // a known female voice
  if (/premium|enhanced|natural|neural/i.test(v.name)) score += 50;  // better-quality versions
  if (NOVELTY_VOICES.some((name) => v.name.includes(name))) score -= 200;
  return score;
}

function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  englishVoices = speechSynthesis.getVoices()
    .filter((v) => v.lang && v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => scoreVoice(b) - scoreVoice(a));
  voice = englishVoices.find((v) => v.name === saved.voice) || englishVoices[0] || null;
  fillVoiceList();
}

function fillVoiceList() {
  const list = $('voice-list');
  if (!list) return;
  list.innerHTML = '';
  englishVoices.forEach((v) => {
    const option = document.createElement('option');
    option.value = v.name;
    option.textContent = v.name.replace(/\s*\(.*\)\s*$/, '') + ' · ' + v.lang;
    option.selected = voice && v.name === voice.name;
    list.appendChild(option);
  });
  $('voice-card').hidden = englishVoices.length === 0;
}

function say(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const talk = new SpeechSynthesisUtterance(text);
  if (voice) {
    talk.voice = voice;
    talk.lang = voice.lang;
  }
  talk.rate = SETTINGS.speechRate;
  talk.pitch = SETTINGS.speechPitch;
  speechSynthesis.speak(talk);
}

// Icons used in the status line (Lucide "check" and "rotate-ccw")
const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';
const ICON_RETRY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
const ICON_TICK_SMALL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';

/* =========================================================
   1. SETUP SCREEN
   ========================================================= */
let chosenLetters = saved.letters.filter((l) => ALPHABET.includes(l)).slice(0, SETTINGS.maxLetters);
let puzzleSize = SETTINGS.puzzleSizes[saved.size] ? Number(saved.size) : SETTINGS.defaultPuzzleSize;

function buildSetup() {
  // A–Z toggle buttons
  const grid = $('letter-grid');
  ALPHABET.forEach((letter) => {
    const btn = document.createElement('button');
    btn.className = 'toggle';
    btn.textContent = letter;
    btn.dataset.letter = letter;
    btn.addEventListener('click', () => toggleLetter(letter));
    grid.appendChild(btn);
  });

  // Puzzle size choices
  const sizes = $('size-grid');
  Object.keys(SETTINGS.puzzleSizes).forEach((size) => {
    const btn = document.createElement('button');
    btn.className = 'toggle';
    btn.setAttribute('role', 'radio');
    btn.dataset.size = size;
    btn.textContent = size + ' pieces';
    btn.addEventListener('click', () => {
      puzzleSize = Number(size);
      updateSetup();
    });
    sizes.appendChild(btn);
  });

  // Voice choice and test button
  $('voice-list').addEventListener('change', (e) => {
    voice = englishVoices.find((v) => v.name === e.target.value) || voice;
    saved.voice = voice ? voice.name : null;
    save();
    say('Kite');
  });
  $('btn-voice-test').addEventListener('click', () => say('K is for Kite!'));

  $('btn-start').addEventListener('click', goToBuddy);
  updateSetup();
}

function toggleLetter(letter) {
  const note = $('letter-count');
  if (chosenLetters.includes(letter)) {
    chosenLetters = chosenLetters.filter((l) => l !== letter);
  } else if (chosenLetters.length < SETTINGS.maxLetters) {
    chosenLetters.push(letter);
  } else {
    // Already at the maximum: say so, change nothing
    note.textContent = SETTINGS.maxLetters + ' letters max';
    note.classList.add('warn');
    return;
  }
  updateSetup();
}

function updateSetup() {
  document.querySelectorAll('#letter-grid .toggle').forEach((btn) => {
    btn.setAttribute('aria-pressed', chosenLetters.includes(btn.dataset.letter) ? 'true' : 'false');
  });
  document.querySelectorAll('#size-grid .toggle').forEach((btn) => {
    btn.setAttribute('aria-checked', Number(btn.dataset.size) === puzzleSize ? 'true' : 'false');
  });

  const note = $('letter-count');
  note.classList.remove('warn');
  note.textContent = chosenLetters.length + ' of ' + SETTINGS.maxLetters + ' picked';
  $('size-note').textContent = puzzleSize + ' right answers to finish';
  $('finished-count').textContent = plural(saved.puzzlesDone, 'puzzle') + ' finished';

  const ready = chosenLetters.length >= SETTINGS.minLetters;
  const start = $('btn-start');
  start.disabled = !ready;
  start.textContent = ready ? 'Start the game' : 'Pick at least ' + SETTINGS.minLetters + ' letters';
}

function goToBuddy() {
  saved.letters = chosenLetters;
  saved.size = puzzleSize;
  save();
  $('buddy-letters').textContent = 'Letters: ' + chosenLetters.join(' · ');
  updateBuddyButton();
  showScreen('screen-buddy');
}

/* =========================================================
   2. BUDDY SCREEN
   ========================================================= */
let buddy = DINOS.find((d) => d.id === saved.buddy) || null;

function buildBuddyPicker() {
  const grid = $('dino-grid');
  DINOS.forEach((dino) => {
    const card = document.createElement('button');
    card.className = 'dino-card';
    card.dataset.id = dino.id;
    card.innerHTML =
      '<img src="' + dino.img + '" alt="">' +
      '<span>' + dino.name + '</span>' +
      '<span class="tick">' + ICON_TICK_SMALL + '</span>';
    card.addEventListener('click', () => {
      buddy = dino;
      say(dino.name + '!');
      updateBuddyButton();
    });
    grid.appendChild(card);
  });

  $('btn-buddy-back').addEventListener('click', () => showScreen('screen-setup'));
  $('btn-buddy-hear').addEventListener('click', () => say('Pick your dino buddy!'));
  $('btn-go').addEventListener('click', () => {
    saved.buddy = buddy.id;
    save();
    startGame();
  });
}

function updateBuddyButton() {
  document.querySelectorAll('.dino-card').forEach((card) => {
    card.setAttribute('aria-pressed', buddy && card.dataset.id === buddy.id ? 'true' : 'false');
  });
  const go = $('btn-go');
  go.disabled = !buddy;
  go.textContent = buddy ? "Let's go with " + buddy.name + '!' : 'Pick a dino';
}

/* =========================================================
   3. PLAY SCREEN
   ========================================================= */
const game = {
  puzzle: null,     // the dino being uncovered
  cols: 2,
  rows: 2,
  total: 4,         // pieces = right answers needed
  found: 0,
  pieceOrder: [],   // which slot each new piece goes into
  rounds: [],       // each round's letter, word and picture
  letter: null,     // this round's letter
  word: '',         // this round's word, e.g. "Kite"
  picked: null,     // the letter the child tapped
  busy: false,      // true while the buddy is carrying a piece
};

function startGame() {
  // Puzzle = a different dino from the buddy (and from last time, if possible)
  const others = DINOS.filter((d) => d !== buddy);
  const fresh = others.filter((d) => d.id !== saved.lastPuzzle);
  game.puzzle = pickRandom(fresh.length ? fresh : others);
  saved.lastPuzzle = game.puzzle.id;
  save();

  const shape = SETTINGS.puzzleSizes[puzzleSize];
  game.cols = shape.cols;
  game.rows = shape.rows;
  game.total = puzzleSize;
  game.found = 0;
  game.pieceOrder = shuffle([...Array(game.total).keys()]);
  game.rounds = makeRounds(chosenLetters, game.total);
  game.busy = false;

  $('buddy-img').src = buddy.img;
  buildBoard();
  updateProgress();
  showScreen('screen-play');
  nextRound();
}

// Every chosen letter comes up, in random order, with no letter twice in a row.
// If a letter comes up again, it gets a different word (Kite, then Koala).
function makeRounds(letters, count) {
  const order = [];
  while (order.length < count) {
    const batch = shuffle(letters);
    if (order.length && batch[0] === order[order.length - 1] && batch.length > 1) {
      [batch[0], batch[1]] = [batch[1], batch[0]];
    }
    order.push(...batch);
  }

  const wordsLeft = {};   // each letter's examples, in random order
  return order.slice(0, count).map((letter) => {
    if (!wordsLeft[letter] || !wordsLeft[letter].length) wordsLeft[letter] = shuffle(WORDS[letter]);
    const [word, picture] = wordsLeft[letter].shift();
    return { letter, word, picture };
  });
}

/* ---------- The puzzle board ---------- */
function buildBoard() {
  const board = $('board');
  board.innerHTML = '';
  board.style.gridTemplateColumns = 'repeat(' + game.cols + ', minmax(0, 1fr))';
  board.style.gridTemplateRows = 'repeat(' + game.rows + ', minmax(0, 1fr))';
  board.setAttribute('aria-label', 'Puzzle: ' + game.total + ' pieces');

  for (let i = 0; i < game.total; i++) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.dataset.index = i;
    board.appendChild(slot);
  }
  markNextSlot();
}

// Show part of the puzzle picture inside an element, like a jigsaw piece
function paintPiece(el, index) {
  const col = index % game.cols;
  const row = Math.floor(index / game.cols);
  el.style.backgroundImage = 'url("' + game.puzzle.img + '")';
  el.style.backgroundSize = (game.cols * 100) + '% ' + (game.rows * 100) + '%';
  el.style.backgroundPosition =
    (game.cols > 1 ? (col / (game.cols - 1)) * 100 : 0) + '% ' +
    (game.rows > 1 ? (row / (game.rows - 1)) * 100 : 0) + '%';
}

function markNextSlot() {
  const nextIndex = game.pieceOrder[game.found];
  document.querySelectorAll('.slot').forEach((slot) => {
    slot.classList.toggle('is-next', Number(slot.dataset.index) === nextIndex);
  });
}

function updateProgress() {
  $('progress').textContent = game.found + ' / ' + game.total;
  $('board-label').textContent = plural(game.found, 'piece') + ' found';
}

/* ---------- One round ---------- */
function nextRound() {
  const round = game.rounds[game.found];
  game.letter = round.letter;
  game.word = round.word;
  game.picked = null;
  game.busy = false;

  // The prompt: a picture and its word (the letter itself is not shown)
  $('prompt-picture').textContent = round.picture;
  $('prompt-picture').setAttribute('aria-label', round.word);
  $('prompt-word').innerHTML = '<span class="first">' + round.word[0] + '</span>' + round.word.slice(1);

  setStatus('ask');
  buildOptions();
  hideBuddy(true);
  $('btn-submit').disabled = true;
}

// The right letter plus wrong ones: first from the chosen letters, then any others
function buildOptions() {
  const wrongFromChosen = shuffle(chosenLetters.filter((l) => l !== game.letter));
  const wrongOthers = shuffle(ALPHABET.filter((l) => !chosenLetters.includes(l)));
  const wrong = wrongFromChosen.concat(wrongOthers).slice(0, SETTINGS.optionsPerRound - 1);
  const letters = shuffle([game.letter].concat(wrong));

  const box = $('options');
  box.querySelectorAll('.option').forEach((b) => b.remove());
  letters.forEach((letter) => {
    const btn = document.createElement('button');
    btn.className = 'option';
    btn.textContent = letter;
    btn.dataset.letter = letter;
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => pickLetter(btn));
    box.insertBefore(btn, $('buddy'));
  });
}

function pickLetter(btn) {
  if (game.busy || btn.classList.contains('is-wrong')) return;
  game.picked = btn.dataset.letter;
  document.querySelectorAll('.option').forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
  moveBuddyTo(btn);
  setStatus('ask');
  $('btn-submit').disabled = false;
}

/* ---------- The buddy on the letters ---------- */
function moveBuddyTo(btn) {
  const el = $('buddy');
  const firstTime = !el.classList.contains('is-shown');
  // Sit on the top edge of the button, a little right of centre
  const x = btn.offsetLeft + btn.offsetWidth / 2 - 8;
  const y = btn.offsetTop - 28;
  el.classList.toggle('no-slide', firstTime || reducedMotion);
  el.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
  el.classList.add('is-shown');
}

function hideBuddy(instant) {
  const el = $('buddy');
  el.classList.toggle('no-slide', !!instant);
  el.classList.remove('is-shown');
}

/* ---------- Submit ---------- */
function submitAnswer() {
  if (game.busy || !game.picked) return;
  const btn = document.querySelector('.option[aria-pressed="true"]');

  if (game.picked === game.letter) {
    // Right: lock the round and carry a piece to the puzzle
    game.busy = true;
    $('btn-submit').disabled = true;
    btn.classList.add('is-right');
    document.querySelectorAll('.option').forEach((b) => { if (b !== btn) b.classList.add('is-dim'); });
    setStatus('right');
    say('Yes! ' + game.letter + ' is for ' + game.word);
    carryPiece().then(afterPiece);
  } else {
    // Wrong: fade that letter and let the child try again
    btn.classList.add('is-wrong');
    btn.setAttribute('aria-pressed', 'false');
    game.picked = null;
    hideBuddy(false);
    $('btn-submit').disabled = true;
    setStatus('wrong');
    say('Try again!');
  }
}

function afterPiece() {
  game.found++;
  updateProgress();
  if (game.found >= game.total) {
    setTimeout(finishGame, SETTINGS.nextRoundDelayMs);
  } else {
    markNextSlot();
    setTimeout(nextRound, SETTINGS.nextRoundDelayMs);
  }
}

/* ---------- The buddy carries a piece to its slot ---------- */
function carryPiece() {
  const pieceIndex = game.pieceOrder[game.found];
  const slot = document.querySelector('.slot[data-index="' + pieceIndex + '"]');
  const from = $('buddy').getBoundingClientRect();
  const to = slot.getBoundingClientRect();

  const placePiece = () => {
    slot.classList.remove('is-next');
    slot.classList.add('is-filled');
    paintPiece(slot, pieceIndex);
  };

  if (reducedMotion || !document.body.animate) {
    hideBuddy(true);
    placePiece();
    return Promise.resolve();
  }

  // A moving copy of the buddy, holding the piece
  const carrier = document.createElement('div');
  carrier.className = 'carrier';
  carrier.innerHTML = '<div class="piece"></div><div class="buddy-face"><img src="' + buddy.img + '" alt=""></div>';
  const piece = carrier.querySelector('.piece');
  piece.style.width = to.width + 'px';
  piece.style.height = to.height + 'px';
  paintPiece(piece, pieceIndex);
  document.body.appendChild(carrier);
  hideBuddy(true);

  // Fly from the buddy's spot to just above the slot
  const startX = from.left;
  const startY = from.top;
  const endX = to.left + to.width / 2 - 36;
  const endY = to.top + to.height / 2 - 52 - to.height / 2;
  const midX = (startX + endX) / 2;
  const midY = Math.min(startY, endY) - 40;

  const flight = carrier.animate([
    { transform: 'translate(' + startX + 'px,' + startY + 'px)' },
    { transform: 'translate(' + midX + 'px,' + midY + 'px)', offset: 0.5 },
    { transform: 'translate(' + endX + 'px,' + endY + 'px)' },
  ], { duration: SETTINGS.carryMs, easing: 'ease-in-out', fill: 'forwards' });

  return flight.finished.then(() => {
    placePiece();
    return carrier.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished;
  }).then(() => carrier.remove());
}

/* ---------- Status line under the stage ---------- */
function setStatus(kind) {
  const el = $('status');
  el.className = 'status';
  if (kind === 'right') {
    el.classList.add('good');
    el.innerHTML = ICON_CHECK + '<span>Yes! ' + game.letter + ' is for ' + game.word + '</span>';
  } else if (kind === 'wrong') {
    el.classList.add('oops');
    el.innerHTML = ICON_RETRY + '<span>Try again!</span>';
  } else {
    el.innerHTML = '<span>Which letter does <strong>' + game.word + '</strong> start with?</span>';
  }
}

/* ---------- Leaving mid-game (asks first) ---------- */
function askToLeave() {
  $('leave-box').classList.add('is-open');
  $('btn-leave-no').focus();
}

function closeLeaveBox() {
  $('leave-box').classList.remove('is-open');
}

/* =========================================================
   4. DONE SCREEN
   ========================================================= */
function finishGame() {
  saved.puzzlesDone++;
  save();

  $('done-img').src = game.puzzle.img;
  $('done-img').alt = 'Finished puzzle: ' + game.puzzle.name;
  $('done-buddy-img').src = buddy.img;
  $('done-buddy-img').alt = buddy.name;
  $('done-message').textContent = buddy.name + ' helped you find ' + game.puzzle.name + '!';
  $('done-pieces').textContent = game.total;
  $('done-total').textContent = saved.puzzlesDone;
  showScreen('screen-done');
  say('You did it! ' + buddy.name + ' helped you find ' + game.puzzle.name + '!');
}

/* =========================================================
   Buttons, keyboard and start-up
   ========================================================= */
function wireButtons() {
  $('btn-submit').addEventListener('click', submitAnswer);
  $('btn-hear').addEventListener('click', () => {
    // Just the word, e.g. "Kite"
    say(game.word);
  });
  $('btn-home').addEventListener('click', askToLeave);
  $('btn-leave-no').addEventListener('click', closeLeaveBox);
  $('btn-leave-yes').addEventListener('click', () => {
    closeLeaveBox();
    speechSynthesis && speechSynthesis.cancel();
    updateSetup();
    showScreen('screen-setup');
  });
  $('btn-again').addEventListener('click', startGame);
  $('btn-change').addEventListener('click', () => {
    updateSetup();
    showScreen('screen-setup');
  });

  // Keyboard: type a letter to pick it, Enter to submit, Escape to close the box
  document.addEventListener('keydown', (e) => {
    if ($('leave-box').classList.contains('is-open')) {
      if (e.key === 'Escape') closeLeaveBox();
      return;
    }
    if (!$('screen-play').classList.contains('is-active')) return;
    const key = e.key.toUpperCase();
    const btn = document.querySelector('.option[data-letter="' + key + '"]');
    if (btn && key.length === 1) {
      pickLetter(btn);
    } else if (e.key === 'Enter' && !$('btn-submit').disabled && document.activeElement.tagName !== 'BUTTON') {
      submitAnswer();
    }
  });

  // Stop talking when the app is hidden (nothing else to pause: there is no timer)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && 'speechSynthesis' in window) speechSynthesis.cancel();
  });

  // Keep the buddy on its letter if the screen is rotated or resized
  window.addEventListener('resize', () => {
    const btn = document.querySelector('.option[aria-pressed="true"]');
    if (btn && !game.busy) moveBuddyTo(btn);
  });
}

document.querySelectorAll('.version').forEach((el) => { el.textContent = SETTINGS.version; });
buildSetup();
buildBuddyPicker();
wireButtons();

// Voices load a moment after the page on some browsers, so listen for them
loadVoices();
if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', loadVoices);
