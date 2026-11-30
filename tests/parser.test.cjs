const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');

function makeContext() {
  const storage = new Map();
  const document = { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
  const context = {
    console,
    Intl,
    Date,
    Math,
    JSON,
    Number,
    String,
    Array,
    Set,
    Map,
    RegExp,
    Blob,
    URL,
    document,
    window: {},
    navigator: {},
    localStorage: {
      getItem(key) { return storage.get(key) || null; },
      setItem(key, value) { storage.set(key, value); }
    },
    setTimeout,
    clearTimeout
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return context;
}

test('recognises the core credit, payment and query intents', () => {
  const context = makeContext();
  assert.equal(vm.runInContext("detectIntent('Ramesh bhai ne 450 ka saaman udhaar diya')", context), 'credit');
  assert.equal(vm.runInContext("detectIntent('Sunita ben ne 200 wapas kiye')", context), 'payment');
  assert.equal(vm.runInContext("detectIntent('Aaj kitna udhaar baaki hai?')", context), 'daily');
  assert.equal(vm.runInContext("detectIntent('Ramesh ka kitna baaki hai?')", context), 'balance');
});

test('parses digits and common spoken amounts', () => {
  const context = makeContext();
  const amounts = [
    ["extractAmount('450 rupaye')", 450],
    ["extractAmount('saade teen sau')", 350],
    ["extractAmount('dedh sau')", 150],
    ["extractAmount('do hazaar')", 2000],
    ["extractAmount('chaar sau pachaas')", 450]
  ];
  for (const [expression, expected] of amounts) assert.equal(vm.runInContext(expression, context), expected);
});

test('recognises native-script Hindi and Gujarati amounts', () => {
  const context = makeContext();
  assert.equal(vm.runInContext("extractAmount('चार सौ पचास')", context), 450);
  assert.equal(vm.runInContext("extractAmount('दो सौ')", context), 200);
  assert.equal(vm.runInContext("extractAmount('ચારસો પચાસ')", context), 450);
});

test('asks for a choice when a first name matches two customers', () => {
  const context = makeContext();
  assert.equal(vm.runInContext("findCustomerCandidates('ramesh').length", context), 2);
  assert.equal(vm.runInContext("findCustomerCandidates('sunita').length", context), 1);
});

test('seeded balances are calculated from ledger entries', () => {
  const context = makeContext();
  assert.equal(vm.runInContext('data.customers.length', context), 8);
  assert.equal(vm.runInContext('balanceFor("c1")', context), 1250);
  assert.equal(vm.runInContext('balanceFor("c3")', context), 800);
});

test('preserves Indic vowel signs when normalising Gujarati and Hindi text', () => {
  const context = makeContext();
  assert.equal(vm.runInContext("normalize('કેટલું બાકી છે')", context), 'કેટલું બાકી છે');
  assert.equal(vm.runInContext("normalize('कितना बाकी है')", context), 'कितना बाकी है');
  assert.equal(vm.runInContext("detectIntent('આજે કેટલું ઉધાર બાકી છે?')", context), 'daily');
});

test('parses Gujarati and Devanagari digits as rupee amounts', () => {
  const context = makeContext();
  assert.equal(vm.runInContext("extractAmount('૪૫૦ રૂપિયા')", context), 450);
  assert.equal(vm.runInContext("extractAmount('४५० रुपये')", context), 450);
  assert.equal(vm.runInContext("extractAmount('ત્રણસો પચાસ રૂપિયા')", context), 350);
});

test('localises spoken confirmations and daily summaries', () => {
  const context = makeContext();
  const gujarati = vm.runInContext("localizedVoiceText('daily', {credit: 450, payment: 200, outstanding: 1250}, 'gu-IN')", context);
  const hindi = vm.runInContext("localizedVoiceText('confirmCredit', {customer: 'Ramesh Patel', amount: 450}, 'hi-IN')", context);
  assert.match(gujarati, /આજે/);
  assert.match(gujarati, /૧૨૫૦|1250/);
  assert.match(hindi, /रमेश|Ramesh/);
});

test('provides actionable recovery copy for browser speech service network errors', () => {
  const context = makeContext();
  const message = vm.runInContext("speechErrorMessage('network', 'en-IN')", context);
  assert.match(message[0], /could not connect/i);
  assert.match(message[1], /on-device/i);
});

test('distinguishes a named customer balance from the shop-wide daily summary', () => {
  const context = makeContext();
  assert.equal(vm.runInContext("detectIntent('आज रमेश का कितना बाकी है?')", context), 'balance');
  assert.equal(vm.runInContext("detectIntent('Aaj kitna udhaar baaki hai?')", context), 'daily');
  assert.equal(vm.runInContext("detectIntent('આજે કેટલું ઉધાર બાકી છે?')", context), 'daily');
  assert.equal(vm.runInContext("detectIntent('आजचा बाकी किती?')", context), 'daily');
  assert.equal(vm.runInContext("detectIntent('રમેશનું કેટલું બાકી છે?')", context), 'balance');
});

test('migrates older local data without an audit array and rejects invalid records', () => {
  const context = makeContext();
  vm.runInContext(`localStorage.setItem('vanikhata.prototype.v1', JSON.stringify({
    language: 'fr-FR',
    customers: [{ id: 'old-customer', name: 'Old Customer' }, null, { id: 'bad', name: '' }],
    transactions: [
      { id: 'valid', customerId: 'old-customer', type: 'credit', amount: 120, timestamp: 1000 },
      { id: 'invalid', customerId: 'missing', type: 'credit', amount: 120, timestamp: 1000 }
    ]
  }))`, context);
  const migrated = vm.runInContext('loadData()', context);
  assert.equal(migrated.language, 'hi-IN');
  assert.equal(migrated.audit.length, 0);
  assert.equal(migrated.customers.length, 1);
  assert.equal(migrated.customers[0].language, 'hi-IN');
  assert.equal(migrated.transactions.length, 1);
});

test('checks whether the browser exposes both on-device speech methods', () => {
  const context = makeContext();
  assert.equal(vm.runInContext('supportsOnDeviceSpeech({})', context), false);
  assert.equal(vm.runInContext('supportsOnDeviceSpeech({ available() {}, install() {} })', context), true);
});


test('shows speech recovery guidance in the selected regional language', () => {
  const context = makeContext();
  const gujarati = vm.runInContext("speechErrorMessage('network', 'gu-IN')", context);
  const marathi = vm.runInContext("speechErrorMessage('not-allowed', 'mr-IN')", context);
  assert.match(gujarati[0], /વોઇસ/);
  assert.match(gujarati[1], /બ્રાઉઝર/);
  assert.match(marathi[0], /मायक्रोफोन/);
});

test('validates Indian mobile numbers but keeps the phone field optional', () => {
  const context = makeContext();
  assert.equal(vm.runInContext("isValidIndianPhone('9876543210')", context), true);
  assert.equal(vm.runInContext("isValidIndianPhone('+91 9876543210')", context), true);
  assert.equal(vm.runInContext("isValidIndianPhone('')", context), true);
  assert.equal(vm.runInContext("isValidIndianPhone('12345')", context), false);
});

test('voice-first session is continuous and resumes after assistant speech', () => {
  assert.match(source, /recognition\.continuous\s*=\s*true/);
  assert.match(source, /utterance\.onend\s*=\s*resume/);
  assert.match(source, /function processVoicePhrase\(transcript, mode\)/);
  assert.match(source, /function handleSpokenConfirmation\(transcript\)/);
  assert.match(source, /scheduleVoiceListening\(resumeMode, 280\)/);
});

test('voice confirmation accepts yes/no phrases in the chosen Indian language', () => {
  const context = makeContext();
  vm.runInContext("document.querySelector = (selector) => selector === '#languageSelect' ? { value: 'hi-IN' } : null", context);
  assert.equal(vm.runInContext("parseYesNo('haan')", context), 'yes');
  assert.equal(vm.runInContext("parseYesNo('nahi')", context), 'no');
  vm.runInContext("document.querySelector = (selector) => selector === '#languageSelect' ? { value: 'gu-IN' } : null", context);
  assert.equal(vm.runInContext("parseYesNo('હા')", context), 'yes');
  assert.equal(vm.runInContext("parseYesNo('ના')", context), 'no');
  vm.runInContext("document.querySelector = (selector) => selector === '#languageSelect' ? { value: 'mr-IN' } : null", context);
  assert.equal(vm.runInContext("parseYesNo('हो')", context), 'yes');
  assert.equal(vm.runInContext("parseYesNo('नाही')", context), 'no');
});

test('voice session automatically resumes listening after the assistant finishes a prompt', async () => {
  const elements = new Map();
  const makeElement = () => ({
    textContent: '', innerHTML: '', hidden: false, disabled: false, value: 'hi-IN',
    dataset: {}, attributes: {},
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute(name, value) { this.attributes[name] = value; },
    focus() {}, addEventListener() {}
  });
  const document = {
    addEventListener() {},
    querySelector(selector) { if (!elements.has(selector)) elements.set(selector, makeElement()); return elements.get(selector); },
    querySelectorAll() { return []; }
  };
  const recognitions = [];
  class FakeRecognition {
    constructor() { recognitions.push(this); }
    start() { this.started = true; this.onstart?.(); }
    stop() { this.stopped = true; }
    abort() { this.aborted = true; }
  }
  class FakeUtterance { constructor(text) { this.text = text; } }
  const speechSynthesis = {
    speaking: false, pending: false,
    cancel() { this.speaking = false; this.pending = false; },
    getVoices() { return []; },
    speak(utterance) { this.speaking = true; setTimeout(() => { this.speaking = false; utterance.onend?.(); }, 0); }
  };
  const context = {
    console, Intl, Date, Math, JSON, Number, String, Array, Set, Map, RegExp, Blob, URL,
    document, window: { isSecureContext: true, SpeechRecognition: FakeRecognition, speechSynthesis },
    navigator: {}, SpeechSynthesisUtterance: FakeUtterance,
    localStorage: { getItem() { return null; }, setItem() {} }, setTimeout, clearTimeout
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  vm.runInContext("processVoicePhrase = (transcript, mode) => { voicePhase = 'confirmation'; speak('Should I save it?', 'en-IN'); }", context);
  vm.runInContext("startVoiceSession('command')", context);
  assert.equal(recognitions.length, 1);
  assert.equal(recognitions[0].continuous, true);
  recognitions[0].onresult({
    resultIndex: 0,
    results: Object.assign([[{ transcript: 'Ramesh bhai ne 450 udhaar diya' }]], { 0: Object.assign([{ transcript: 'Ramesh bhai ne 450 udhaar diya' }], { isFinal: true }) })
  });
  // Simulate the browser ending the current phrase after the shopkeeper pauses.
  recognitions[0].onend();
  await new Promise(resolve => setTimeout(resolve, 360));
  assert.equal(recognitions.length, 2);
  assert.equal(recognitions[1].continuous, true);
  assert.equal(vm.runInContext('voiceSessionActive', context), true);
  assert.equal(vm.runInContext('voicePhase', context), 'confirmation');
  vm.runInContext('stopVoiceSession()', context);
});
