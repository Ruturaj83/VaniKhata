/*
 * VaniKhata prototype
 * A deliberately key-free, browser-first voice ledger for small Indian shops.
 * Speech recognition is progressive enhancement; the local ledger works on its own.
 */
'use strict';

const STORAGE_KEY = 'vanikhata.prototype.v1';
const LANGUAGES = {
  'hi-IN': { label: 'Hindi', hello: 'नमस्ते', yes: ['haan', 'ha', 'han', 'हाँ', 'हां', 'जी', 'हो', 'હા'], no: ['nahi', 'nahin', 'ना', 'नहीं', 'નહીં', 'ના', 'नको'] },
  'gu-IN': { label: 'Gujarati', hello: 'નમસ્તે', yes: ['haan', 'ha', 'હા', 'હોય'], no: ['nahi', 'ના', 'નહીં'] },
  'mr-IN': { label: 'Marathi', hello: 'नमस्कार', yes: ['haan', 'ho', 'हो', 'होय'], no: ['nahi', 'नाही', 'नको'] },
  'en-IN': { label: 'English', hello: 'Hello', yes: ['yes', 'yeah', 'yep', 'confirm', 'haan'], no: ['no', 'nope', 'cancel', 'nahi'] }
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const dateFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const dateTimeFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

function money(value) { return currency.format(Number(value || 0)); }
function safeText(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
function isValidIndianPhone(value) {
  const phone = String(value || '').replace(/[\s()\-]/g, '');
  return !phone || /^(?:\+?91)?[6-9]\d{9}$/.test(phone);
}
function localDay(date = new Date()) { const d = new Date(date); d.setHours(0, 0, 0, 0); return d.getTime(); }
function isToday(timestamp) { return localDay(timestamp) === localDay(); }
function daysAgo(days, hour = 12, minute = 0) { const d = new Date(); d.setDate(d.getDate() - days); d.setHours(hour, minute, 0, 0); return d.getTime(); }
function initials(name) { return String(name || '?').trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase(); }
function niceDate(timestamp) { const date = new Date(timestamp); return isToday(timestamp) ? `Today, ${date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : dateFormat.format(date); }
function fullDate(timestamp) { return dateTimeFormat.format(new Date(timestamp)); }
function randomId() { return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`; }

function makeSeedData() {
  const customers = [
    { id: 'c1', name: 'Ramesh Patel', aliases: ['ramesh', 'રમેશ', 'रमेश'], phone: '9876501201', language: 'hi-IN', createdAt: daysAgo(70) },
    { id: 'c2', name: 'Ramesh Shah', aliases: ['ramesh', 'રમેશ', 'रमेश'], phone: '9876501202', language: 'gu-IN', createdAt: daysAgo(62) },
    { id: 'c3', name: 'Sunita Shah', aliases: ['sunita', 'સુનિતા', 'सुनीता'], phone: '9876501203', language: 'hi-IN', createdAt: daysAgo(58) },
    { id: 'c4', name: 'Mahesh Prajapati', aliases: ['mahesh', 'મહેશ', 'महेश'], phone: '9876501204', language: 'gu-IN', createdAt: daysAgo(51) },
    { id: 'c5', name: 'Asha Parmar', aliases: ['asha', 'આશા', 'आशा'], phone: '9876501205', language: 'hi-IN', createdAt: daysAgo(45) },
    { id: 'c6', name: 'Imran Sheikh', aliases: ['imran', 'ઇમરાન', 'इमरान'], phone: '9876501206', language: 'hi-IN', createdAt: daysAgo(38) },
    { id: 'c7', name: 'Kiran Desai', aliases: ['kiran', 'કિરણ', 'किरण'], phone: '9876501207', language: 'gu-IN', createdAt: daysAgo(29) },
    { id: 'c8', name: 'Pooja Joshi', aliases: ['pooja', 'પૂજા', 'पूजा'], phone: '9876501208', language: 'mr-IN', createdAt: daysAgo(24) }
  ];
  const transactions = [
    ['c1', 'credit', 1000, 12, 'Ramesh ne 1000 ka saaman udhaar liya'],
    ['c1', 'payment', 500, 9, 'Ramesh ne 500 rupaye wapas kiye'],
    ['c1', 'credit', 700, 5, 'Ramesh ko 700 ka samaan diya'],
    ['c1', 'payment', 400, 2, 'Ramesh ka 400 jama hua'],
    ['c1', 'credit', 450, 0, 'Ramesh bhai ne 450 ka saaman udhaar diya'],
    ['c2', 'credit', 1000, 15, 'Ramesh Shah 1000 udhaar'],
    ['c2', 'payment', 300, 7, 'Ramesh Shah 300 jama'],
    ['c3', 'credit', 800, 18, 'Sunita ne 800 ka saaman liya'],
    ['c3', 'credit', 500, 6, 'Sunita ko 500 udhaar diya'],
    ['c3', 'payment', 300, 3, 'Sunita ne 300 wapas kiye'],
    ['c3', 'payment', 200, 0, 'Sunita ben ne 200 wapas kiye'],
    ['c4', 'credit', 2300, 10, 'Mahesh 2300 udhaar'],
    ['c4', 'payment', 500, 1, 'Mahesh ne 500 jama kiye'],
    ['c5', 'credit', 1450, 13, 'Asha 1450 udhaar'],
    ['c6', 'credit', 1300, 20, 'Imran 1300 udhaar'],
    ['c6', 'payment', 320, 4, 'Imran ne 320 wapas kiye'],
    ['c7', 'credit', 650, 8, 'Kiran 650 udhaar'],
    ['c8', 'credit', 750, 11, 'Pooja 750 udhaar'],
    ['c8', 'payment', 300, 0, 'Pooja ne 300 jama kiye']
  ].map((row, index) => ({
    id: `seed_${index + 1}`, customerId: row[0], type: row[1], amount: row[2],
    timestamp: daysAgo(row[3], 10 + (index % 8), (index * 7) % 60), transcript: row[4], undone: false
  }));
  return { version: 1, language: 'hi-IN', customers, transactions, audit: [], createdAt: Date.now() };
}

function loadData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed && Array.isArray(parsed.customers) && Array.isArray(parsed.transactions)) {
        const customers = parsed.customers
          .filter(customer => customer && customer.id && String(customer.name || '').trim())
          .map(customer => ({
            ...customer,
            id: String(customer.id),
            name: String(customer.name).trim(),
            aliases: Array.isArray(customer.aliases) ? customer.aliases.map(String) : [],
            phone: String(customer.phone || ''),
            language: LANGUAGES[customer.language] ? customer.language : 'hi-IN'
          }));
        const customerIds = new Set(customers.map(customer => customer.id));
        const transactions = parsed.transactions
          .filter(tx => tx && tx.id && customerIds.has(String(tx.customerId)) && ['credit', 'payment'].includes(tx.type)
            && Number.isSafeInteger(Number(tx.amount)) && Number(tx.amount) > 0 && Number.isFinite(Number(tx.timestamp)))
          .map(tx => ({ ...tx, customerId: String(tx.customerId), amount: Number(tx.amount), timestamp: Number(tx.timestamp), undone: Boolean(tx.undone) }));
        return {
          version: 1,
          language: LANGUAGES[parsed.language] ? parsed.language : 'hi-IN',
          customers,
          transactions,
          audit: Array.isArray(parsed.audit) ? parsed.audit : [],
          createdAt: Number(parsed.createdAt) || Date.now()
        };
      }
    }
  } catch (error) {
    console.warn('Could not read local ledger; starting with sample data.', error);
  }
  const seeded = makeSeedData();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded)); } catch (error) { console.warn('Local storage is unavailable.', error); }
  return seeded;
}

let data = loadData();
let activePage = 'home';
let pendingTransaction = null;
let selectedCustomerId = null;
let speechRecognition = null;
let listeningMode = 'command';
let transactionFilter = 'all';
let customerFilter = 'all';
let toastTimer = null;
// A voice session is explicitly started by the shopkeeper and stays active
// across command -> clarification -> confirmation -> next command.
let voiceSessionActive = false;
let voicePhase = 'command';
let voiceRestartTimer = null;
let voiceSessionError = false;
let recognitionStopReason = '';
let voiceClarificationContext = null;
let voiceLastTranscript = '';
let speechUtteranceId = 0;

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    showToast('Could not save. Device storage may be full.');
    console.error(error);
    return false;
  }
}

function allActiveTransactions() { return data.transactions.filter(tx => !tx.undone); }
function customerById(id) { return data.customers.find(customer => customer.id === id); }
function balanceFor(customerId) {
  return allActiveTransactions().filter(tx => tx.customerId === customerId)
    .reduce((balance, tx) => balance + (tx.type === 'credit' ? Number(tx.amount) : -Number(tx.amount)), 0);
}
function totalOutstanding() { return data.customers.reduce((sum, customer) => sum + Math.max(0, balanceFor(customer.id)), 0); }
function todayTotals() {
  const today = allActiveTransactions().filter(tx => isToday(tx.timestamp));
  return {
    credit: today.filter(tx => tx.type === 'credit').reduce((sum, tx) => sum + tx.amount, 0),
    payment: today.filter(tx => tx.type === 'payment').reduce((sum, tx) => sum + tx.amount, 0),
    count: today.length
  };
}
function latestTransaction(customerId) {
  return allActiveTransactions().filter(tx => !customerId || tx.customerId === customerId).sort((a, b) => b.timestamp - a.timestamp)[0];
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

function updateVoiceSessionUI() {
  const indicator = $('#voiceSessionIndicator');
  const button = $('#micButton');
  if (indicator) {
    indicator.hidden = !voiceSessionActive;
    const typingOpen = Boolean($('#typedForm') && !$('#typedForm').hidden);
    indicator.dataset.state = speechRecognition ? 'listening' : typingOpen ? 'typing' : voiceSessionActive ? 'speaking' : 'off';
    const label = $('#voiceSessionLabel');
    if (label) label.textContent = speechRecognition ? 'Voice session · Listening' : typingOpen ? 'Voice paused · Typing' : voiceSessionActive ? 'Voice session · Assistant speaking' : 'Voice session off';
  }
  if (button) {
    button.classList.toggle('session-active', voiceSessionActive);
    button.setAttribute('aria-label', voiceSessionActive ? 'Stop voice session' : 'Start voice session');
    button.setAttribute('aria-pressed', String(voiceSessionActive));
  }
}

function clearVoiceTimers() {
  if (voiceRestartTimer) clearTimeout(voiceRestartTimer);
  voiceRestartTimer = null;
}

function scheduleVoiceListening(mode = voicePhase, delay = 220) {
  if (!voiceSessionActive || voiceSessionError) return;
  clearVoiceTimers();
  voiceRestartTimer = setTimeout(() => {
    voiceRestartTimer = null;
    if (voiceSessionActive && !speechRecognition) startRecognitionCycle(mode);
  }, delay);
}

function stopRecognition(reason = 'assistant-speech') {
  recognitionStopReason = reason;
  if (speechRecognition) {
    try { speechRecognition.stop(); }
    catch (_) { try { speechRecognition.abort(); } catch (__) { /* already stopped */ } }
  }
}

function startVoiceSession(mode = 'command', forceOnline = false) {
  if (voiceSessionActive) return;
  voiceSessionActive = true;
  voiceSessionError = false;
  voicePhase = mode;
  recognitionStopReason = '';
  updateVoiceSessionUI();
  startRecognitionCycle(mode, forceOnline);
}

function stopVoiceSession() {
  voiceSessionActive = false;
  voiceSessionError = false;
  if (pendingTransaction) voicePhase = 'confirmation';
  clearVoiceTimers();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  stopRecognition('user-stop');
  setMicState(false, 'Voice session stopped');
  $('#micHint').textContent = 'Tap the microphone to start a voice session.';
  updateVoiceSessionUI();
  setVoiceRecovery('Voice session is off', 'Tap the microphone once to start. VaniKhata will listen again after every spoken reply until you stop the session.', 'neutral');
}

function speak(text, language = $('#languageSelect').value, options = {}) {
  if (!text) return;
  const shouldResume = voiceSessionActive && options.resume !== false;
  const resumeMode = options.resumeMode || voicePhase || 'command';
  // Stop recognition while the assistant speaks so its own TTS is not
  // interpreted as a shopkeeper command. It resumes automatically afterward.
  if (voiceSessionActive) stopRecognition('assistant-speech');
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    if (shouldResume) scheduleVoiceListening(resumeMode, 250);
    return;
  }
  try {
    const utteranceId = ++speechUtteranceId;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language || 'hi-IN';
    utterance.rate = 0.94;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const prefix = utterance.lang.split('-')[0].toLowerCase();
    const matchingVoice = voices.find(voice => voice.lang.toLowerCase().startsWith(prefix));
    if (matchingVoice) utterance.voice = matchingVoice;
    const resume = () => { if (utteranceId === speechUtteranceId && shouldResume && voiceSessionActive) scheduleVoiceListening(resumeMode, 280); };
    utterance.onend = resume;
    utterance.onerror = resume;
    updateVoiceSessionUI();
    window.speechSynthesis.speak(utterance);
  } catch (error) {
    console.warn('Speech synthesis unavailable.', error);
    if (shouldResume) scheduleVoiceListening(resumeMode, 250);
  }
}

function localizedVoiceText(key, values = {}, lang = $('#languageSelect')?.value || 'hi-IN') {
  const t = {
    'hi-IN': {
      confirmCredit: `${values.customer} के खाते में ${values.amount} रुपये उधार जोड़ दूँ?`,
      confirmPayment: `${values.customer} का ${values.amount} रुपये भुगतान जमा कर दूँ?`,
      daily: `आज ${values.credit} रुपये का उधार दिया, ${values.payment} रुपये मिले। कुल बाकी ${values.outstanding} रुपये हैं।`,
      balance: values.balance > 0 ? `${values.customer} का ${values.balance} रुपये बाकी है।` : `${values.customer} का कोई उधार बाकी नहीं है।`,
      successCredit: `${values.amount} रुपये उधार में जोड़ दिए। ${values.customer} का अब कुल बाकी ${values.balance} रुपये है।`,
      successPayment: `${values.amount} रुपये का भुगतान दर्ज हो गया। ${values.customer} का अब कुल बाकी ${values.balance} रुपये है।`
    },
    'gu-IN': {
      confirmCredit: `${values.customer} ના ખાતામાં ${values.amount} રૂપિયા ઉધાર ઉમેરું?`,
      confirmPayment: `${values.customer} ના ${values.amount} રૂપિયા જમા કરું?`,
      daily: `આજે ${values.credit} રૂપિયાનું ઉધાર આપ્યું અને ${values.payment} રૂપિયા મળ્યા. કુલ બાકી ${values.outstanding} રૂપિયા છે.`,
      balance: values.balance > 0 ? `${values.customer} ના ${values.balance} રૂપિયા બાકી છે.` : `${values.customer} નું કોઈ ઉધાર બાકી નથી.`,
      successCredit: `${values.amount} રૂપિયા ઉધારમાં ઉમેર્યા. ${values.customer} ના હવે કુલ ${values.balance} રૂપિયા બાકી છે.`,
      successPayment: `${values.amount} રૂપિયાની ચુકવણી નોંધાઈ. ${values.customer} ના હવે કુલ ${values.balance} રૂપિયા બાકી છે.`
    },
    'mr-IN': {
      confirmCredit: `${values.customer} यांच्या खात्यात ${values.amount} रुपये उधार जोडू का?`,
      confirmPayment: `${values.customer} यांचे ${values.amount} रुपये जमा करू का?`,
      daily: `आज ${values.credit} रुपये उधार दिले आणि ${values.payment} रुपये मिळाले. एकूण बाकी ${values.outstanding} रुपये आहेत.`,
      balance: values.balance > 0 ? `${values.customer} यांचे ${values.balance} रुपये बाकी आहेत.` : `${values.customer} यांचे कोणतेही उधार बाकी नाही.`,
      successCredit: `${values.amount} रुपये उधार जोडले. ${values.customer} यांचे आता एकूण ${values.balance} रुपये बाकी आहेत.`,
      successPayment: `${values.amount} रुपयांचे पेमेंट नोंदवले. ${values.customer} यांचे आता एकूण ${values.balance} रुपये बाकी आहेत.`
    },
    'en-IN': {
      confirmCredit: `Add ${values.amount} rupees as credit for ${values.customer}?`,
      confirmPayment: `Record ${values.amount} rupees as payment from ${values.customer}?`,
      daily: `Today, ${values.credit} rupees of credit was given and ${values.payment} rupees was collected. Total outstanding is ${values.outstanding} rupees.`,
      balance: values.balance > 0 ? `${values.customer} has ${values.balance} rupees outstanding.` : `${values.customer} has no outstanding balance.`,
      successCredit: `${values.amount} rupees added as credit. ${values.customer}'s new balance is ${values.balance} rupees.`,
      successPayment: `Payment of ${values.amount} rupees recorded. ${values.customer}'s new balance is ${values.balance} rupees.`
    }
  };
  return (t[lang] || t['hi-IN'])[key] || '';
}

function localizedText(key) {
  const language = $('#languageSelect')?.value || 'hi-IN';
  const messages = {
    choiceAgain: {
      'hi-IN': 'कृपया ग्राहक का नाम या पहला, दूसरा, तीसरा बोलें।',
      'gu-IN': 'કૃપા કરીને ગ્રાહકનું નામ અથવા પહેલો, બીજો, ત્રીજો બોલો.',
      'mr-IN': 'कृपया ग्राहकाचे नाव किंवा पहिला, दुसरा, तिसरा असे सांगा.',
      'en-IN': 'Please say the customer name or first, second, or third.'
    },
    amountAgain: {
      'hi-IN': 'रकम साफ़ नहीं सुनाई दी। कृपया सिर्फ रकम बोलें, जैसे चार सौ पचास।',
      'gu-IN': 'રકમ સ્પષ્ટ સંભળાઈ નથી. કૃપા કરીને ફક્ત રકમ બોલો, જેમ કે ચારસો પચાસ.',
      'mr-IN': 'रक्कम स्पष्ट ऐकू आली नाही. कृपया फक्त रक्कम सांगा, जसे चारशे पन्नास.',
      'en-IN': 'I did not catch the amount. Please say only the amount, such as four hundred fifty.'
    },
    yesNoAgain: {
      'hi-IN': 'कृपया हाँ या नहीं बोलें।', 'gu-IN': 'કૃપા કરીને હા અથવા ના બોલો.',
      'mr-IN': 'कृपया हो किंवा नाही सांगा.', 'en-IN': 'Please say yes or no.'
    },
    cancelledNewCustomer: {
      'hi-IN': 'ठीक है, नया ग्राहक नहीं जोड़ा। अगला हिसाब बोलिए।',
      'gu-IN': 'બરાબર, નવો ગ્રાહક ઉમેર્યો નથી. હવે આગળનો હિસાબ બોલો.',
      'mr-IN': 'ठीक आहे, नवीन ग्राहक जोडला नाही. पुढचा व्यवहार सांगा.',
      'en-IN': 'Okay, I did not add the customer. Tell me the next transaction.'
    },
    customerAgain: {
      'hi-IN': 'ग्राहक का नाम फिर से बोलिए।', 'gu-IN': 'ગ્રાહકનું નામ ફરીથી બોલો.',
      'mr-IN': 'ग्राहकाचे नाव पुन्हा सांगा.', 'en-IN': 'Please say the customer name again.'
    }
  };
  return messages[key]?.[language] || messages[key]?.['hi-IN'] || '';
}

function getRecognitionConstructor() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
function speechSupported() { return Boolean(getRecognitionConstructor()); }
function supportsOnDeviceSpeech(Recognition = getRecognitionConstructor()) {
  return Boolean(Recognition && typeof Recognition.available === 'function' && typeof Recognition.install === 'function');
}

let localSpeechReady = false;
let localPackCanInstall = false;
let speechErrorCode = '';
let lastSpeechMode = 'command';
let speechCapabilityRequest = 0;

function setVoiceRecovery(title, message, tone = 'neutral', actions = {}) {
  const panel = $('#speechRecovery');
  if (!panel) return;
  panel.dataset.tone = tone;
  $('#voiceRecoveryTitle').textContent = title;
  $('#voiceRecoveryMessage').textContent = message;
  $('#recoveryIcon').textContent = tone === 'error' ? '!' : tone === 'success' ? '✓' : tone === 'warning' ? 'i' : '◉';
  $('#installSpeechPack').hidden = !actions.install;
  $('#retrySpeech').hidden = !actions.retry;
  $('#tryOnlineSpeech').hidden = !actions.online;
  $('#settingsInstallSpeechPack').hidden = !actions.install;
}

async function refreshSpeechCapability() {
  const requestId = ++speechCapabilityRequest;
  const Recognition = getRecognitionConstructor();
  const capability = $('#speechCapability');
  const status = $('#speechStatus');
  const note = $('#browserNote');
  const finishCheck = () => {
    if (requestId !== speechCapabilityRequest) return;
    $('#micButton').disabled = false;
    $('#installSpeechPack').disabled = false;
    $('#settingsInstallSpeechPack').disabled = false;
  };
  $('#typingToggle').hidden = false;
  if (!Recognition) {
    localSpeechReady = false;
    if (capability) capability.textContent = 'This browser does not provide speech recognition. You can still use the full ledger and type commands.';
    if (status) { status.textContent = 'Typing fallback available'; status.dataset.state = 'warning'; }
    if (note) note.textContent = 'Voice input needs Chrome or Edge. The keyboard fallback and sample commands are always available.';
    setVoiceRecovery('Voice recognition is not available', 'Open VaniKhata in a current version of Chrome or Edge, or use Type instead. Your ledger will still work.', 'warning');
    finishCheck();
    return;
  }

  let localState = 'unsupported';
  if (supportsOnDeviceSpeech(Recognition)) {
    try {
      localState = await Recognition.available({ langs: [$('#languageSelect').value], processLocally: true, quality: 'dictation' });
      if (requestId !== speechCapabilityRequest) return;
      localSpeechReady = localState === 'available';
      localPackCanInstall = localState !== 'unavailable';
    } catch (error) {
      console.info('On-device speech availability check was not allowed:', error);
      if (requestId !== speechCapabilityRequest) return;
      localSpeechReady = false;
      localPackCanInstall = false;
    }
  } else {
    localSpeechReady = false;
    localPackCanInstall = false;
  }

  if (capability) capability.textContent = localSpeechReady
    ? 'On-device speech is ready for the selected language. Audio can be processed on this device.'
    : 'Browser speech recognition is available. It may require an internet connection unless an on-device language pack is installed.';
  if ($('#speechPrivacyNote')) $('#speechPrivacyNote').textContent = localSpeechReady
    ? 'This language is recognised on your device. Audio is not sent to a remote speech service by this recognition session.'
    : 'The browser may send audio to its speech service. An on-device pack can improve privacy and reliability when supported.';
  if (status) {
    status.textContent = localSpeechReady ? 'On-device voice ready' : 'Browser voice available';
    status.dataset.state = localSpeechReady ? 'success' : 'neutral';
  }
  if (note) note.textContent = localSpeechReady
    ? 'Offline voice recognition is ready for this language.'
    : 'If the browser speech service cannot connect, set up an on-device language pack where your browser supports it.';

  if (localSpeechReady) {
    setVoiceRecovery('Voice session is ready', 'Tap the microphone once. VaniKhata will keep listening through clarifications and transaction confirmation.', 'success');
  } else if (supportsOnDeviceSpeech(Recognition) && localState === 'unavailable') {
    setVoiceRecovery('Online voice only for this language', `This browser does not offer an offline speech pack for ${LANGUAGES[$('#languageSelect').value]?.label || $('#languageSelect').value}. Online recognition may need internet access.`, 'warning');
  } else if (supportsOnDeviceSpeech(Recognition)) {
    setVoiceRecovery('Voice is available', 'The selected language can use an on-device pack. Set it up to make voice recognition more reliable when offline.', 'neutral', { install: true });
  } else {
    setVoiceRecovery('Voice session is ready', 'Tap the microphone once to start. It stays active while you speak, answer questions and confirm transactions.', 'neutral');
  }
  finishCheck();
}

function updateSpeechStatus() {
  localSpeechReady = false;
  localPackCanInstall = false;
  $('#micButton').disabled = true;
  $('#micStatus').textContent = 'Checking voice support…';
  $('#installSpeechPack').disabled = true;
  $('#settingsInstallSpeechPack').disabled = true;
  refreshSpeechCapability().catch(error => {
    console.warn('Could not refresh speech capability.', error);
    $('#micButton').disabled = false;
    $('#installSpeechPack').disabled = false;
    $('#settingsInstallSpeechPack').disabled = false;
  });
}

async function installOfflineSpeechPack() {
  const Recognition = getRecognitionConstructor();
  const lang = $('#languageSelect').value;
  if (!supportsOnDeviceSpeech(Recognition)) {
    showToast('This browser does not support on-device speech packs.');
    return;
  }
  const buttons = [$('#installSpeechPack'), $('#settingsInstallSpeechPack')].filter(Boolean);
  buttons.forEach(button => { button.disabled = true; button.textContent = 'Preparing…'; });
  setVoiceRecovery('Checking offline voice support', `Checking whether ${LANGUAGES[lang]?.label || lang} can be installed on this device…`, 'neutral');
  try {
    const state = await Recognition.available({ langs: [lang], processLocally: true, quality: 'dictation' });
    if (state === 'available') {
      localSpeechReady = true;
      localPackCanInstall = true;
      setVoiceRecovery('Offline voice is ready', `${LANGUAGES[lang]?.label || lang} speech can now be recognised on this device.`, 'success');
      showToast('Offline voice is already installed.');
      return;
    }
    if (state === 'unavailable') {
      localSpeechReady = false;
      localPackCanInstall = false;
      setVoiceRecovery('Online voice only for this language', `This browser does not offer an on-device speech pack for ${LANGUAGES[lang]?.label || lang}. You can still use online voice recognition or Type instead.`, 'warning');
      showToast('This language is not available for offline speech in this browser.');
      return;
    }
    setVoiceRecovery('Installing language pack', 'Keep this page open. The browser is preparing its on-device speech pack.', 'neutral');
    const installed = await Recognition.install({ langs: [lang], processLocally: true, quality: 'dictation' });
    if (installed) {
      localSpeechReady = true;
      localPackCanInstall = true;
      setVoiceRecovery('Offline voice is ready', `${LANGUAGES[lang]?.label || lang} speech is installed. Try the microphone again.`, 'success');
      showToast('Offline voice setup complete.');
    } else {
      localSpeechReady = false;
      localPackCanInstall = true;
      setVoiceRecovery('Could not install this language', 'The browser could not install this language pack. Check your connection, or continue with online voice and typing.', 'warning', { install: true });
    }
  } catch (error) {
    localSpeechReady = false;
    localPackCanInstall = true;
    console.warn('Offline language pack installation failed:', error);
    setVoiceRecovery('Offline voice setup failed', error?.name === 'NotAllowedError'
      ? 'The browser blocked the language-pack download. Press Set up offline voice again directly from this page.'
      : 'The browser could not download the language pack. Check the connection and try again, or use Type instead.', 'error', { install: true, retry: true });
  } finally {
    buttons.forEach(button => { button.disabled = false; button.textContent = 'Set up offline voice'; });
    if (localSpeechReady) {
      $('#speechCapability').textContent = 'On-device speech is ready for the selected language. Audio can be processed on this device.';
      $('#speechStatus').textContent = 'On-device voice ready';
      $('#speechStatus').dataset.state = 'success';
      $('#browserNote').textContent = 'Offline voice recognition is ready for this language.';
      $('#speechPrivacyNote').textContent = 'This language is recognised on your device. Audio is not sent to a remote speech service by this recognition session.';
    }
  }
}

function setMicState(listening, statusText) {
  const button = $('#micButton');
  if (button) {
    button.classList.toggle('listening', listening);
    button.classList.toggle('session-active', voiceSessionActive);
    button.setAttribute('aria-label', voiceSessionActive ? 'Stop voice session' : 'Start voice session');
    button.setAttribute('aria-pressed', String(voiceSessionActive));
  }
  if ($('#micStatus')) $('#micStatus').textContent = statusText || (listening ? voicePhaseStatus(voicePhase) : $('#typedForm') && !$('#typedForm').hidden ? 'Voice paused while you type' : voiceSessionActive ? 'Voice session active — reconnecting…' : 'Tap once to start voice session');
  if ($('#micHint')) $('#micHint').textContent = voiceSessionActive
    ? 'Speak naturally. I pause only while replying, then listen again automatically.'
    : 'Tap once to start. Say a transaction, answer my questions, and confirm by voice.';
  updateVoiceSessionUI();
}

function speechErrorMessage(code, lang) {
  const messages = {
    'hi-IN': {
      'not-allowed': ['माइक्रोफ़ोन की अनुमति बंद है', 'ब्राउज़र की साइट सेटिंग में माइक्रोफ़ोन की अनुमति दें, फिर दोबारा कोशिश करें।'],
      'service-not-allowed': ['आवाज़ सेवा उपलब्ध नहीं है', 'ब्राउज़र ने आवाज़ सेवा रोक दी। उपलब्ध हो तो ऑफलाइन आवाज़ सेट करें, या नीचे टाइप करें।'],
      'audio-capture': ['माइक्रोफ़ोन नहीं मिला', 'माइक्रोफ़ोन जोड़ें या चालू करें। चाहें तो नीचे टाइप करें।'],
      'network': ['आवाज़ सेवा से संपर्क नहीं हो पाया', 'ब्राउज़र ऑनलाइन आवाज़ सेवा तक नहीं पहुँच पाया। यह ऐप के बाहर की सेवा है। ब्राउज़र में ऑफलाइन भाषा पैक उपलब्ध हो तो उसे सेट करें, वरना टाइप करके जारी रखें।'],
      'no-speech': ['आवाज़ सुनाई नहीं दी', 'माइक्रोफ़ोन के पास बोलें, आसपास का शोर कम करें और फिर कोशिश करें।'],
      'language-not-supported': ['यह भाषा उपलब्ध नहीं है', 'इस ब्राउज़र में चुनी गई भाषा की पहचान उपलब्ध नहीं है। दूसरी भाषा चुनें या टाइप करें।'],
      'aborted': ['सुनना बंद हो गया', 'तैयार होने पर माइक्रोफ़ोन दबाकर फिर कोशिश करें।'],
      'bad-grammar': ['बात समझ नहीं आई', 'छोटा वाक्य बोलें, जैसे “Ramesh ne 450 udhaar diya”.']
    },
    'gu-IN': {
      'not-allowed': ['માઇક્રોફોનની પરવાનગી બંધ છે', 'બ્રાઉઝરની સાઇટ સેટિંગમાં માઇક્રોફોનની પરવાનગી આપો અને ફરી પ્રયાસ કરો.'],
      'service-not-allowed': ['વોઇસ સેવા ઉપલબ્ધ નથી', 'બ્રાઉઝરે વોઇસ સેવા રોકી છે. ઉપલબ્ધ હોય તો ઓફલાઇન વોઇસ સેટ કરો અથવા નીચે લખો.'],
      'audio-capture': ['માઇક્રોફોન મળ્યો નથી', 'માઇક્રોફોન જોડો અથવા ચાલુ કરો. તમે નીચે લખીને પણ આગળ વધી શકો છો.'],
      'network': ['વોઇસ સેવા સાથે જોડાણ થઈ શક્યું નથી', 'બ્રાઉઝર ઓનલાઇન વોઇસ સેવા સુધી પહોંચી શક્યું નથી. આ એપની બહારની સેવા છે. બ્રાઉઝરમાં ઓફલાઇન ભાષા પેક ઉપલબ્ધ હોય તો સેટ કરો, નહિતર લખીને આગળ વધો.'],
      'no-speech': ['અવાજ સંભળાયો નથી', 'માઇક્રોફોનની નજીક બોલો, આસપાસનો અવાજ ઓછો કરો અને ફરી પ્રયાસ કરો.'],
      'language-not-supported': ['આ ભાષા ઉપલબ્ધ નથી', 'આ બ્રાઉઝરમાં પસંદ કરેલી ભાષાની ઓળખ ઉપલબ્ધ નથી. બીજી ભાષા પસંદ કરો અથવા લખો.'],
      'aborted': ['સાંભળવાનું બંધ થયું', 'ફરી પ્રયાસ કરવા માઇક્રોફોન દબાવો.'],
      'bad-grammar': ['વાત સમજાઈ નથી', 'ટૂંકું વાક્ય બોલો, જેમ કે “Ramesh ne 450 udhaar diya”.']
    },
    'mr-IN': {
      'not-allowed': ['मायक्रोफोनची परवानगी बंद आहे', 'ब्राउझरच्या साइट सेटिंगमध्ये मायक्रोफोनची परवानगी द्या आणि पुन्हा प्रयत्न करा.'],
      'service-not-allowed': ['आवाज सेवा उपलब्ध नाही', 'ब्राउझरने आवाज सेवा थांबवली. उपलब्ध असल्यास ऑफलाइन आवाज सेट करा किंवा खाली टाइप करा.'],
      'audio-capture': ['मायक्रोफोन सापडला नाही', 'मायक्रोफोन जोडा किंवा सुरू करा. तुम्ही खाली टाइपही करू शकता.'],
      'network': ['आवाज सेवेशी संपर्क झाला नाही', 'ब्राउझर ऑनलाइन आवाज सेवेशी जोडू शकला नाही. ही सेवा अॅपच्या बाहेर आहे. ब्राउझरमध्ये ऑफलाइन भाषा पॅक उपलब्ध असल्यास सेट करा, अन्यथा टाइप करून पुढे जा.'],
      'no-speech': ['आवाज ऐकू आला नाही', 'मायक्रोफोनजवळ बोला, आजूबाजूचा आवाज कमी करा आणि पुन्हा प्रयत्न करा.'],
      'language-not-supported': ['ही भाषा उपलब्ध नाही', 'या ब्राउझरमध्ये निवडलेल्या भाषेची ओळख उपलब्ध नाही. दुसरी भाषा निवडा किंवा टाइप करा.'],
      'aborted': ['ऐकणे थांबले', 'पुन्हा प्रयत्न करण्यासाठी मायक्रोफोन दाबा.'],
      'bad-grammar': ['वाक्य समजले नाही', 'लहान वाक्य बोला, उदाहरणार्थ “Ramesh ne 450 udhaar diya”.']
    },
    'en-IN': {
      'not-allowed': ['Microphone access is blocked', 'Allow microphone access for this site in your browser settings, then try again.'],
      'service-not-allowed': ['Speech service is unavailable', 'Your browser blocked its speech service. Set up offline voice if supported, or type below.'],
      'audio-capture': ['No microphone was found', 'Connect or enable a microphone, or use the typing fallback below.'],
      'network': ['Browser speech service could not connect', 'The browser could not reach its online speech service. This is outside the ledger app. Set up an on-device language pack if supported, or type below.'],
      'no-speech': ['No speech detected', 'Move closer to the microphone, reduce background noise and try again.'],
      'language-not-supported': ['Language is not supported', 'This browser cannot recognise the selected language. Choose another language or type instead.'],
      'aborted': ['Listening was stopped', 'Tap the microphone when you are ready to try again.'],
      'bad-grammar': ['Could not understand that phrase', 'Try a shorter sentence, such as “Ramesh ne 450 udhaar diya”.']
    }
  };
  const languageMessages = messages[lang] || messages['hi-IN'];
  return languageMessages[code] || [
    lang === 'gu-IN' ? 'વોઇસ ઇનપુટ શરૂ થઈ શક્યું નથી' : lang === 'mr-IN' ? 'आवाज सुरू होऊ शकला नाही' : lang === 'en-IN' ? 'Voice input could not start' : 'आवाज़ शुरू नहीं हो पाई',
    lang === 'gu-IN' ? 'માઇક્રોફોન અને બ્રાઉઝરની પરવાનગી તપાસો અથવા નીચે લખીને આગળ વધો.' : lang === 'mr-IN' ? 'मायक्रोफोन आणि ब्राउझरची परवानगी तपासा किंवा खाली टाइप करून पुढे जा.' : lang === 'en-IN' ? 'Check your microphone and browser permissions, then try again or type below.' : 'माइक्रोफ़ोन और ब्राउज़र की अनुमति जाँचें या नीचे टाइप करके आगे बढ़ें।'
  ];
}

function startListening(mode = 'command', forceOnline = false) {
  // Backward-compatible entry point used by retry and online-fallback buttons.
  startVoiceSession(mode, forceOnline);
}

function startRecognitionCycle(mode = voicePhase, forceOnline = false) {
  const Recognition = getRecognitionConstructor();
  if (!voiceSessionActive) return;
  if (!window.isSecureContext) {
    voiceSessionError = true;
    voiceSessionActive = false;
    $('#typedForm').hidden = false;
    updateTypingToggle();
    setVoiceRecovery('Secure connection required', 'Microphone access requires HTTPS, or localhost during development. Open the deployed app using its HTTPS address.', 'error');
    setMicState(false, 'Microphone needs HTTPS');
    updateVoiceSessionUI();
    return;
  }
  if (!Recognition) {
    voiceSessionError = true;
    voiceSessionActive = false;
    $('#typedForm').hidden = false;
    updateTypingToggle();
    $('#typedInput').focus();
    setVoiceRecovery('Voice recognition is not supported', 'Open this app in a current version of Chrome or Edge, or use Type instead. Your ledger will still work.', 'warning');
    setMicState(false, 'Voice not supported');
    updateVoiceSessionUI();
    return;
  }
  if (speechRecognition) return;

  voicePhase = mode || 'command';
  lastSpeechMode = voicePhase;
  speechErrorCode = '';
  recognitionStopReason = '';
  const recognition = new Recognition();
  speechRecognition = recognition;
  recognition.lang = $('#languageSelect').value;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  const useLocalSpeech = localSpeechReady && !forceOnline;
  if (useLocalSpeech) {
    try { recognition.processLocally = true; }
    catch (error) { console.warn('Could not enable on-device recognition; using the browser default.', error); }
  }

  let finalTranscript = '';
  let finalTimer = null;
  let processed = false;
  let interimTranscript = '';
  const phraseDelay = voicePhase === 'confirmation' ? 700 : 1250;
  $('#transcriptRow').hidden = false;
  $('#liveTranscript').textContent = '';
  setMicState(true, voicePhaseStatus(voicePhase));
  setVoiceRecovery(useLocalSpeech ? 'Listening on this device' : 'Voice session is active', useLocalSpeech
    ? 'VaniKhata is listening continuously. Audio is processed on this device.'
    : 'VaniKhata stays ready for your next words. The browser may use its online speech provider.', 'success');
  updateVoiceSessionUI();

  recognition.onstart = () => {
    if (speechRecognition !== recognition) return;
    setMicState(true, voicePhaseStatus(voicePhase));
    updateVoiceSessionUI();
  };
  recognition.onresult = event => {
    if (speechRecognition !== recognition || !voiceSessionActive) return;
    let hasNewFinal = false;
    interimTranscript = '';
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      const spoken = result?.[0]?.transcript || '';
      if (result.isFinal && spoken.trim()) {
        finalTranscript += `${spoken.trim()} `;
        hasNewFinal = true;
      } else if (spoken.trim()) {
        interimTranscript += `${spoken.trim()} `;
      }
    }
    const visibleTranscript = `${finalTranscript} ${interimTranscript}`.trim();
    $('#liveTranscript').textContent = visibleTranscript;
    if (hasNewFinal) {
      clearTimeout(finalTimer);
      finalTimer = setTimeout(() => {
        if (speechRecognition !== recognition || processed) return;
        recognitionStopReason = 'phrase-ready';
        try { recognition.stop(); } catch (_) { /* onend will recover */ }
      }, phraseDelay);
    }
  };
  recognition.onerror = event => {
    if (speechRecognition !== recognition) return;
    speechErrorCode = event.error || 'unknown';
    if (speechErrorCode === 'aborted' && ['assistant-speech', 'user-stop', 'phrase-ready'].includes(recognitionStopReason)) return;
    const [title, message] = speechErrorMessage(speechErrorCode, recognition.lang);
    const canInstall = supportsOnDeviceSpeech(Recognition) && localPackCanInstall && !localSpeechReady;
    const canTryOnline = useLocalSpeech && ['service-not-allowed', 'language-not-supported'].includes(speechErrorCode);
    setVoiceRecovery(title, canTryOnline ? `${message} You can try online recognition; your browser may send audio to its speech provider.` : message,
      ['network', 'not-allowed', 'service-not-allowed', 'audio-capture'].includes(speechErrorCode) ? 'error' : 'warning',
      { install: canInstall, retry: true, online: canTryOnline });
    if (['not-allowed', 'audio-capture', 'network', 'service-not-allowed', 'language-not-supported'].includes(speechErrorCode)) {
      $('#typedForm').hidden = false;
      $('#typingToggle').hidden = false;
      updateTypingToggle();
    }
  };
  recognition.onnomatch = () => {
    if (speechRecognition !== recognition) return;
    setVoiceRecovery('Could not match that speech', 'Try one short sentence at a time. VaniKhata will keep listening for another attempt.', 'warning');
  };
  recognition.onend = () => {
    if (speechRecognition === recognition) speechRecognition = null;
    if (finalTimer) clearTimeout(finalTimer);
    const reason = recognitionStopReason;
    const transcript = finalTranscript.trim();
    setMicState(false, voiceSessionActive ? 'Preparing to listen again…' : 'Voice session stopped');
    updateVoiceSessionUI();

    if (reason === 'assistant-speech' || reason === 'user-stop' || reason === 'typing') {
      // SpeechSynthesis normally owns restart timing. If recognition's onend is
      // delayed until after TTS finished, this guarded check closes that race.
      if (reason === 'assistant-speech' && voiceSessionActive && !window.speechSynthesis?.speaking && !window.speechSynthesis?.pending) {
        scheduleVoiceListening(voicePhase, 160);
      }
      if (reason === 'user-stop' && voiceSessionActive) scheduleVoiceListening(voicePhase, 120);
      if (reason === 'typing' && voiceSessionActive && $('#typedForm').hidden) scheduleVoiceListening(voicePhase, 120);
      return;
    }
    if (transcript && !processed) {
      processed = true;
      voiceLastTranscript = transcript;
      $('#liveTranscript').textContent = transcript;
      processVoicePhrase(transcript, mode);
      return;
    }
    if (!voiceSessionActive) return;
    if (speechErrorCode && ['network', 'not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(speechErrorCode)) {
      voiceSessionError = true;
      voiceSessionActive = false;
      setMicState(false, speechErrorMessage(speechErrorCode, recognition.lang)[0]);
      updateVoiceSessionUI();
      showToast(speechErrorMessage(speechErrorCode, recognition.lang)[0]);
      return;
    }
    if (speechErrorCode === 'no-speech') {
      setMicState(false, 'Still here — listening again');
      scheduleVoiceListening(voicePhase, 500);
      return;
    }
    // Some browser engines close a continuous session after a short silence.
    // Re-open it automatically while the shopkeeper's session is active.
    scheduleVoiceListening(voicePhase, 350);
  };

  try {
    recognition.start();
  } catch (error) {
    if (speechRecognition === recognition) speechRecognition = null;
    const [title, message] = speechErrorMessage(error?.name === 'NotAllowedError' ? 'not-allowed' : 'unknown', recognition.lang);
    setVoiceRecovery(title, message, 'error', { install: supportsOnDeviceSpeech(Recognition) && localPackCanInstall && !localSpeechReady, retry: true, online: useLocalSpeech });
    voiceSessionError = true;
    voiceSessionActive = false;
    setMicState(false, 'Could not start microphone');
    updateVoiceSessionUI();
    showToast(title);
  }
}

function voicePhaseStatus(phase) {
  const text = {
    command: 'Listening for your transaction or question…',
    confirmation: 'Listening for “haan” or “nahi”…',
    'customer-choice': 'Listening for the customer name or number…',
    amount: 'Listening for the amount…',
    'new-customer': 'Listening for yes or no…',
    'customer-name': 'Listening for the customer name…'
  };
  return text[phase] || text.command;
}

function processVoicePhrase(transcript, mode) {
  const phase = mode || voicePhase || 'command';
  if (phase === 'confirmation') return handleSpokenConfirmation(transcript);
  if (phase === 'customer-choice') return handleSpokenCustomerChoice(transcript);
  if (phase === 'amount') return handleSpokenAmount(transcript);
  if (phase === 'new-customer') return handleSpokenNewCustomerConfirmation(transcript);
  if (phase === 'customer-name') return handleSpokenCustomerName(transcript);
  handleTranscript(transcript);
}

function requestVoicePhase(phase) {
  voicePhase = phase;
  setMicState(Boolean(speechRecognition), voicePhaseStatus(phase));
}

function handleSpokenCustomerChoice(transcript) {
  const context = voiceClarificationContext || window.__customerChoiceContext;
  if (parseYesNo(transcript) === 'no') {
    voiceClarificationContext = null; window.__customerChoiceContext = null;
    requestVoicePhase('command');
    closeModal();
    speak($('#languageSelect').value === 'gu-IN' ? 'બરાબર, પસંદગી રદ કરી. આગળનો વ્યવહાર બોલો.' : $('#languageSelect').value === 'mr-IN' ? 'ठीक आहे, निवड रद्द केली. पुढचा व्यवहार सांगा.' : $('#languageSelect').value === 'en-IN' ? 'Okay, cancelled. Tell me the next transaction.' : 'ठीक है, चयन रद्द किया। अगला लेन-देन बोलिए।');
    return;
  }
  if (!context?.candidates?.length) { requestVoicePhase('command'); speak('Please say the transaction again.'); return; }
  const normalized = normalize(transcript);
  const tokens = normalized.split(' ');
  const indexWords = {
    '1': 0, one: 0, first: 0, pehla: 0, पहला: 0, पहली: 0, एक: 0, 'એક': 0, પહેલો: 0, પ્રથમ: 0, पहिला: 0, पहिली: 0, '१': 0,
    '2': 1, two: 1, second: 1, doosra: 1, दूसरा: 1, दुसरा: 1, दुसरी: 1, બીજો: 1, બીજી: 1, 'બે': 1, '२': 1,
    '3': 2, three: 2, third: 2, teesra: 2, तीसरा: 2, तिसरा: 2, ત્રીજો: 2, 'ત્રણ': 2, '३': 2,
    '4': 3, four: 3, fourth: 3, chautha: 3, चौथा: 3, चौथी: 3, ચોથો: 3, 'ચાર': 3, '४': 3
  };
  let selected = null;
  const indexToken = tokens.find(token => Object.prototype.hasOwnProperty.call(indexWords, token));
  if (indexToken !== undefined) selected = context.candidates[indexWords[indexToken]];
  if (!selected) {
    const ranked = context.candidates.map(item => ({ item, score: normalize(item.customer.name).split(' ').filter(part => part.length > 1 && normalized.includes(part)).length }))
      .sort((a, b) => b.score - a.score);
    if (ranked[0]?.score > 0 && ranked[0].score > (ranked[1]?.score || 0)) selected = ranked[0].item;
  }
  if (!selected) {
    speak(localizedText('choiceAgain'));
    requestVoicePhase('customer-choice');
    return;
  }
  voiceClarificationContext = null;
  window.__customerChoiceContext = null;
  if (context.intent === 'balance') {
    requestVoicePhase('command');
    answerCustomerBalance(selected.customer);
  } else {
    showTransactionConfirmation({ type: context.intent, customerId: selected.customer.id, amount: context.amount, transcript: context.transcript });
  }
}

function handleSpokenAmount(transcript) {
  const context = window.__missingTransaction;
  const amount = extractAmount(transcript);
  if (!context || !amount || amount <= 0) {
    speak(localizedText('amountAgain'));
    requestVoicePhase('amount');
    return;
  }
  window.__missingTransaction = null;
  if (context.candidates?.length === 1) showTransactionConfirmation({ type: context.intent, customerId: context.candidates[0].customer.id, amount, transcript: `${context.transcript} ${transcript}` });
  else if (context.candidates?.length > 1) askCustomerChoice(context.candidates, { ...context, amount });
  else askCreateCustomer(extractNamePhrase(context.transcript), { type: context.intent, amount, transcript: `${context.transcript} ${transcript}` });
}

function handleSpokenNewCustomerConfirmation(transcript) {
  const context = window.__newCustomerContext;
  const decision = parseYesNo(transcript);
  if (decision === 'yes' && context) {
    showTransactionConfirmation({ ...context, newCustomerName: titleCase(extractNamePhrase(context.transcript)), customerName: titleCase(extractNamePhrase(context.transcript)) });
  } else if (decision === 'no') {
    window.__newCustomerContext = null;
    requestVoicePhase('command');
    speak(localizedText('cancelledNewCustomer'));
  } else {
    speak(localizedText('yesNoAgain'));
    requestVoicePhase('new-customer');
  }
}

function handleSpokenCustomerName(transcript) {
  const candidates = findCustomerCandidates(extractNamePhrase(transcript), transcript);
  if (window.__newCustomerContext) {
    const name = titleCase(extractNamePhrase(transcript));
    if (!name) { speak(localizedText('customerAgain')); requestVoicePhase('customer-name'); return; }
    const context = window.__newCustomerContext;
    window.__newCustomerContext = null;
    if (candidates.length > 1) return askCustomerChoice(candidates.slice(0, 4), { ...context, intent: context.type });
    if (candidates.length === 1) return showTransactionConfirmation({ type: context.type, customerId: candidates[0].customer.id, amount: context.amount, transcript: `${context.transcript} ${transcript}` });
    return askCreateCustomer(name, { ...context, customerName: name, transcript: `${context.transcript} ${transcript}` });
  }
  if (candidates.length > 1) return askCustomerChoice(candidates.slice(0, 4), { intent: 'balance', transcript });
  if (candidates.length === 1) {
    requestVoicePhase('command');
    return answerCustomerBalance(candidates[0].customer);
  }
  speak(localizedText('customerAgain'));
  requestVoicePhase('customer-name');
}

function parseYesNo(transcript) {
  const normalized = normalize(transcript);
  const lang = LANGUAGES[$('#languageSelect').value] || LANGUAGES['hi-IN'];
  const tokens = normalized.split(' ');
  const no = lang.no.some(word => /[a-z]/i.test(word) ? tokens.includes(normalize(word)) : normalized.includes(normalize(word)))
    || /\b(no|nahi|nahin|cancel|nope)\b/.test(normalized);
  const yes = lang.yes.some(word => /[a-z]/i.test(word) ? tokens.includes(normalize(word)) : normalized.includes(normalize(word)))
    || /\b(haan|han|ha|yes|yeah|confirm|okay|ok)\b/.test(normalized);
  if (no && !yes) return 'no';
  if (yes && !no) return 'yes';
  return null;
}

function normalize(value) {
  // NFC preserves Gujarati/Devanagari vowel signs; stripping combining marks corrupts Indic words.
  return String(value || '').normalize('NFC').toLowerCase()
    .replace(/[.,!?;:'"()₹]/g, ' ').replace(/[\u200b\u200c\u200d]/g, '')
    .replace(/\s+/g, ' ').trim();
}

function normalizeIndicDigits(value) {
  const digitSets = ['०१२३४५६७८९', '૦૧૨૩૪૫૬૭૮૯'];
  let result = String(value || '');
  for (const digits of digitSets) {
    [...digits].forEach((digit, index) => { result = result.replaceAll(digit, String(index)); });
  }
  return result;
}

const NUMBER_WORDS = {
  ek: 1, aik: 1, eka: 1, one: 1, be: 2, do: 2, don: 2, two: 2, tran: 3, teen: 3, tin: 3, three: 3,
  char: 4, chaar: 4, four: 4, panch: 5, paanch: 5, paach: 5, five: 5, che: 6, chhe: 6, chha: 6, saha: 6, six: 6,
  saat: 7, sat: 7, seven: 7, aath: 8, ath: 8, eight: 8, nau: 9, nav: 9, nine: 9, das: 10, daha: 10, ten: 10,
  gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19,
  bees: 20, vis: 20, twenty: 20, tees: 30, tris: 30, thirty: 30, chalis: 40, forty: 40, pachas: 50, pachaas: 50, pannas: 50, fifty: 50,
  saath: 60, sixty: 60, sattar: 70, seventy: 70, assi: 80, eighty: 80, nabbe: 90, ninety: 90,
  sau: 100, so: 100, shambhar: 100, hundred: 100, hazaar: 1000, hazar: 1000, hajar: 1000, thousand: 1000,
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10,
  'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'पन्द्रह': 15, 'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19,
  'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50, 'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90, 'सौ': 100, 'शंभर': 100, 'हजार': 1000, 'हज़ार': 1000,
  'એક': 1, 'બે': 2, 'ત્રણ': 3, 'ચાર': 4, 'પાંચ': 5, 'છ': 6, 'સાત': 7, 'આઠ': 8, 'નવ': 9, 'દસ': 10,
  'અગિયાર': 11, 'બાર': 12, 'તેર': 13, 'ચૌદ': 14, 'પંદર': 15, 'સોળ': 16, 'સત્તર': 17, 'અઢાર': 18, 'ઓગણીસ': 19,
  'વીસ': 20, 'ત્રીસ': 30, 'ચાલીસ': 40, 'પચાસ': 50, 'સાઠ': 60, 'સિત્તેર': 70, 'એંસી': 80, 'નેવું': 90, 'સો': 100, 'હજાર': 1000,
  'दोन': 2, 'पाच': 5, 'सहा': 6, 'दहा': 10, 'शंभर': 100,
  charso: 400, panchso: 500, teen_sau: 300, 'एकसौ': 100, 'दो सौ': 200, 'तीनसौ': 300, 'चारसौ': 400, 'पांचसौ': 500, 'पाँचसौ': 500,
  'एकशे': 100, 'दोनशे': 200, 'तीनशे': 300, 'चारशे': 400, 'पाचशे': 500, 'सहाशे': 600,
  'એકસો': 100, 'બસો': 200, 'ત્રણસો': 300, 'ચારસો': 400, 'પાંચસો': 500, 'છસો': 600, 'સાતસો': 700, 'આઠસો': 800, 'નવસો': 900
};
const NUMBER_FILLER = new Set(['rupaye', 'rupya', 'rupees', 'rupee', 'rs', 'ka', 'ke', 'ki']);

function extractAmount(transcript) {
  const text = normalize(normalizeIndicDigits(transcript));
  const special = [
    [/saade teen sau|sade teen sau|saade teen so|sade teen so/, 350], [/dedh sau|dedha sau|derh sau/, 150],
    [/sava sau|sawa sau/, 125], [/paune do sau/, 175],
    [/साढ़े तीन सौ/, 350], [/डेढ़ सौ/, 150], [/दीडशे/, 150], [/साडेतीनशे/, 350],
    [/સાડા ત્રણસો/, 350], [/દોઢસો/, 150], [/અઢીસો/, 250], [/अडीचशे/, 250], [/ढाई सौ/, 250], [/साडे तीनशे/, 350], [/साडेतीनशे/, 350]
  ];
  for (const [pattern, amount] of special) if (pattern.test(text)) return amount;
  const digits = text.match(/(?:₹\s*)?\b\d+(?:,\d{3})*(?:\.\d+)?\b/);
  if (digits) return Math.round(Number(digits[0].replace(/,/g, '')));
  const tokens = text.split(' ').filter(token => token && !NUMBER_FILLER.has(token));
  let total = 0;
  let current = 0;
  let found = false;
  for (const token of tokens) {
    if (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, token)) {
      const value = NUMBER_WORDS[token];
      found = true;
      if (value === 100 || value === 1000) {
        if (current === 0) current = 1;
        current *= value;
        if (value === 1000) { total += current; current = 0; }
      } else if (value >= 20) {
        current += value;
      } else {
        current += value;
      }
    }
  }
  const result = total + current;
  return found && result > 0 ? result : null;
}

const STOP_WORDS = new Set([
  'उधार', 'उधारी', 'दिया', 'दिए', 'दिले', 'जमा', 'वापस', 'किया', 'किए', 'की', 'का', 'के', 'को', 'ने', 'में', 'है', 'हैं', 'बाकी', 'कितना', 'कितनी', 'कितने', 'किती', 'शिल्लक', 'आज', 'आजचा', 'आजचे', 'आजची', 'किती', 'आहे', 'सांग', 'सांगा', 'हिशेब', 'माझा', 'माझे', 'माझी', 'चा', 'ची', 'चे', 'रुपये', 'रुपया', 'सौ', 'हजार', 'चार', 'तीन', 'दो', 'एक', 'पचास', 'पंद्रह', 'नमस्कार', 'जी',
  'ઉધાર', 'આપ્યા', 'આપ્યું', 'દિયા', 'જમા', 'પાછા', 'કર્યા', 'કર્યું', 'ને', 'ના', 'ની', 'નું', 'ના', 'નું', 'માં', 'છે', 'બાકી', 'કેટલું', 'કેટલા', 'કેટલી', 'આજે', 'કોણ', 'મારા', 'મારી', 'કહો', 'બતાવો', 'હિસાબ', 'રૂપિયા', 'સો', 'હજાર', 'ચાર', 'ત્રણ', 'બે', 'એક',

  'bhai', 'bhaiya', 'ben', 'behn', 'ji', 'saade', 'sade', 'dedh', 'dedha', 'derh', 'sava', 'sawa', 'paune', 'डेढ़', 'साढ़े', 'બેન', 'સાડા', 'દોઢ', 'ne', 'ko', 'ka', 'ke', 'ki', 'ko', 'se', 'me', 'mein', 'par', 'aaj', 'aj', 'today',
  'kitna', 'kitne', 'kitni', 'ketlu', 'ketla', 'ketli', 'baaki', 'baki', 'bacha', 'hai', 'he', 'che', 'chhe', 'kya', 'mera', 'mere', 'kaisa',
  'udhaar', 'udhar', 'credit', 'jama', 'jamaa', 'wapas', 'kiye', 'kiya', 'kiye', 'diya', 'diye', 'di', 'do', 'dedo', 'de', 'aapya', 'aapi', 'mal',
  'samaan', 'saaman', 'saman', 'maal', 'rupee', 'rupaye', 'rupya', 'rs', 'paise', 'paisa', 'balance', 'hisab', 'hisaab', 'kitne', 'ka',
  'received', 'payment', 'paid', 'collect', 'mila', 'mile', 'hue', 'hua', 'gaya', 'gaye', 'kar', 'karo', 'likh', 'lo', 'account', 'khata', 'khaate',
  'aajka', 'total', 'outstanding', 'batao', 'bolo', 'bataiye', 'please', 'today', 'pending', 'due', 'hai', 'he'
]);

function extractNamePhrase(transcript) {
  const tokens = normalize(normalizeIndicDigits(transcript)).split(' ').filter(Boolean);
  const kept = tokens.filter(token => {
    if (STOP_WORDS.has(token)) return false;
    if (Object.prototype.hasOwnProperty.call(NUMBER_WORDS, token)) return false;
    if (/^\p{N}+$/u.test(token)) return false;
    return true;
  });
  return kept.slice(0, 3).join(' ').trim();
}

function levenshtein(a, b) {
  const matrix = Array.from({ length: b.length + 1 }, (_, row) => [row]);
  for (let col = 0; col <= a.length; col += 1) matrix[0][col] = col;
  for (let row = 1; row <= b.length; row += 1) {
    for (let col = 1; col <= a.length; col += 1) {
      matrix[row][col] = Math.min(matrix[row - 1][col] + 1, matrix[row][col - 1] + 1, matrix[row - 1][col - 1] + (a[col - 1] === b[row - 1] ? 0 : 1));
    }
  }
  return matrix[b.length][a.length];
}

function findCustomerCandidates(namePhrase, transcript = '') {
  const query = normalize(namePhrase || transcript);
  const wholeUtterance = normalize(transcript);
  if (!query) return [];
  const queryTokens = query.split(' ').filter(token => token.length > 1);
  return data.customers.map(customer => {
    const name = normalize(customer.name);
    const nameTokens = name.split(' ');
    const aliases = [customer.name, ...(customer.aliases || [])].map(normalize);
    const spokenAlias = aliases.some(alias => alias && wholeUtterance.includes(alias));
    let score = 0;
    if (name === query) score = 1;
    else if (spokenAlias) score = 0.93;
    else if (name.includes(query) || query.includes(name)) score = 0.93;
    else {
      const matched = nameTokens.filter(token => queryTokens.some(q => q === token || (Math.min(q.length, token.length) >= 4 && levenshtein(q, token) <= 1)));
      score = matched.length / Math.max(nameTokens.length, Math.min(queryTokens.length, 2));
      if (queryTokens.length === 1 && nameTokens[0] === queryTokens[0]) score = 0.92;
    }
    return { customer, score };
  }).filter(item => item.score >= 0.49).sort((a, b) => b.score - a.score);
}

function isDailyQuery(text) {
  const normalized = normalize(text);
  const hasDay = /(aaj|aj|today|daily|आज|आजचा|आजचे|आजची|આજે)/.test(normalized);
  const hasDueCue = /(baaki|baki|udhar|udhaar|total|pending|hisaab|balance|बाकी|बकाया|उधार|हिसाब|हिशेब|शिल्लक|બાકી|ઉધાર|કુલ)/.test(normalized);
  if (!hasDay || !hasDueCue) return false;
  // A named-customer question such as "Aaj Ramesh ka kitna baaki hai?"
  // is still a customer balance query, not the shop-wide daily summary.
  const possibleName = extractNamePhrase(normalized);
  const hasKnownCustomer = possibleName && findCustomerCandidates(possibleName, normalized).length > 0;
  const explicitTotal = /(total|kul|sabhi|sab ka|overall|कुल|सभी|एकूण|सर्व|કુલ|તમામ)/.test(normalized);
  return !hasKnownCustomer || explicitTotal;
}
function isBalanceQuery(text) {
  const normalized = normalize(text);
  return /(kitna|kitne|kitni|ketla|ketlu|balance|baaki|baki|outstanding|due|hisaab|कितना|कितने|कितनी|बाकी|किती|शिल्लक|કેટલું|કેટલા|બાકી).*(hai|he|che|chhe|bacha|pending|है|हैं|છે|आहे)?/.test(normalized)
    && !/(udhar diya|udhaar diya|jama kiya|wapas kiya|paid|payment mila|उधार दिया|જમા કર્યા|પાછા આપ્યા)/.test(normalized);
}
function detectIntent(text) {
  const normalized = normalize(text);
  if (isDailyQuery(normalized)) return 'daily';
  const paymentWords = ['wapas', 'jama', 'jamaa', 'paid', 'payment', 'received', 'mila', 'pachha', 'parat', 'deposit', 'bhar diya', 'bhar diye', 'वापस', 'जमा', 'मिले', 'चुकाया', 'परत', 'भरले', 'पावले', 'પાછા', 'જમા', 'મળ્યા', 'ભર્યા'];
  const creditWords = ['udhaar', 'udhar', 'credit', 'likh lo', 'saaman diya', 'samaan diya', 'maal diya', 'udhar aapo', 'udhaar aap', 'उधार', 'ઉધાર', 'આપ્યા', 'દેવું લખો', 'दिया', 'दिए', 'उधारी दिली'];
  if (paymentWords.some(word => normalized.includes(word))) return 'payment';
  if (creditWords.some(word => normalized.includes(word))) return 'credit';
  if (isBalanceQuery(normalized)) return 'balance';
  if (/(diya|diye|de diya|aapya|aapi didha)/.test(normalized)) return 'credit';
  return 'unknown';
}

function dailyAnswer() {
  const totals = todayTotals();
  const outstanding = totalOutstanding();
  const values = { credit: totals.credit, payment: totals.payment, outstanding };
  const spoken = localizedVoiceText('daily', values);
  showAnswerModal($('#languageSelect').value === 'en-IN' ? 'Today’s summary' : $('#languageSelect').value === 'gu-IN' ? 'આજનો હિસાબ' : $('#languageSelect').value === 'mr-IN' ? 'आजचा हिशेब' : 'आज का हिसाब', spoken, [
    ['Udhaar diya', money(totals.credit)], ['Paise mile', money(totals.payment)], ['Total baaki', money(outstanding)]
  ]);
  speak(spoken);
}

function showAnswerModal(title, message, rows = []) {
  const rowHtml = rows.map(([label, value]) => `<div class="summary-line"><span>${safeText(label)}</span><strong>${safeText(value)}</strong></div>`).join('');
  openModal(`<span class="modal-kicker">VANIKHATA ANSWER</span><h2 id="modalTitle">${safeText(title)}</h2><p class="modal-description">${safeText(message)}</p><div>${rowHtml}</div><div class="modal-actions"><button class="confirm-save" data-action="close-modal">Done</button></div>`);
}

function handleTranscript(transcript) {
  $('#transcriptRow').hidden = false;
  $('#liveTranscript').textContent = transcript;
  const intent = detectIntent(transcript);
  if (intent === 'daily') { dailyAnswer(); return; }
  const namePhrase = extractNamePhrase(transcript);
  const candidates = findCustomerCandidates(namePhrase, transcript);
  if (intent === 'balance') {
    if (candidates.length > 1 && candidates[0].score < 0.99) return askCustomerChoice(candidates.slice(0, 4), { intent, transcript });
    if (candidates.length) return answerCustomerBalance(candidates[0].customer);
    return askForCustomerName('Whose balance should I check?', transcript);
  }
  if (intent !== 'credit' && intent !== 'payment') {
    showToast('Samajh nahi aaya. Try a credit, payment or balance command.');
    speak('Samajh nahi aaya, phir se boliye.');
    return;
  }
  const amount = extractAmount(transcript);
  if (!amount || amount <= 0) {
    window.__missingTransaction = { intent, transcript, candidates };
    requestVoicePhase('amount');
    openModal(`<span class="modal-kicker">AMOUNT NEEDED</span><h2 id="modalTitle">How much was it?</h2><p class="modal-description">I heard the customer and transaction type, but not the amount. Say the amount now, or use the optional field below.</p><div class="voice-prompt-badge">🎙 Listening for the amount</div><input class="modal-input" id="missingAmount" type="number" min="1" placeholder="Optional: amount in rupees" /><div class="modal-actions"><button class="confirm-redo" data-action="close-modal">Cancel</button><button class="confirm-save" data-action="continue-amount">Use typed amount</button></div>`);
    speak(localizedText('amountAgain'));
    return;
  }
  if (candidates.length > 1 && candidates[0].score < 0.99) {
    return askCustomerChoice(candidates.slice(0, 4), { intent, transcript, amount });
  }
  if (candidates.length) {
    return showTransactionConfirmation({ type: intent, customerId: candidates[0].customer.id, amount, transcript });
  }
  const newName = namePhrase ? titleCase(namePhrase) : '';
  if (!newName) {
    window.__newCustomerContext = { type: intent, amount, transcript };
    requestVoicePhase('customer-name');
    openModal(`<span class="modal-kicker">CUSTOMER NAME NEEDED</span><h2 id="modalTitle">Whose khata is this?</h2><p class="modal-description">Say the customer's name. I will check whether they already exist.</p><div class="voice-prompt-badge">🎙 Listening for customer name</div><input class="modal-input" id="newCustomerName" placeholder="Optional: customer name" /><button class="confirm-redo" data-action="close-modal">Cancel</button>`);
    speak($('#languageSelect').value === 'gu-IN' ? 'આ કોનો હિસાબ છે? ગ્રાહકનું નામ બોલો.' : $('#languageSelect').value === 'mr-IN' ? 'हा व्यवहार कोणाचा आहे? ग्राहकाचे नाव सांगा.' : $('#languageSelect').value === 'en-IN' ? 'Whose transaction is this? Please say the customer name.' : 'यह किस ग्राहक का हिसाब है? ग्राहक का नाम बोलिए।');
    return;
  }
  askCreateCustomer(newName, { type: intent, amount, transcript });
}

function titleCase(value) { return String(value || '').replace(/\b\p{L}/gu, letter => letter.toUpperCase()).trim(); }

function askCustomerChoice(candidates, context) {
  const safeCandidates = candidates.slice(0, 4);
  const list = safeCandidates.map(({ customer }, index) => `<button class="match-option" data-customer-choice="${safeText(customer.id)}"><span class="customer-avatar">${index + 1}</span><span><strong>${safeText(customer.name)}</strong><br><small>${money(balanceFor(customer.id))} pending</small></span></button>`).join('');
  openModal(`<span class="modal-kicker">PLEASE CONFIRM CUSTOMER</span><h2 id="modalTitle">Which customer did you mean?</h2><p class="modal-description">I found similar names. You can say the full name or the option number.</p>${list}<button class="confirm-voice" data-action="close-modal">Cancel voice session</button>`);
  window.__customerChoiceContext = { ...context, candidates: safeCandidates };
  voiceClarificationContext = window.__customerChoiceContext;
  requestVoicePhase('customer-choice');
  const names = safeCandidates.map((item, index) => `${index + 1}, ${item.customer.name}`).join('; ');
  const prompts = { 'hi-IN': `एक से अधिक ग्राहक मिले हैं। ${names}। सही ग्राहक का नाम या नंबर बोलिए।`, 'gu-IN': `એકથી વધુ ગ્રાહકો મળ્યા છે. ${names}. યોગ્ય ગ્રાહકનું નામ અથવા નંબર બોલો.`, 'mr-IN': `एकापेक्षा जास्त ग्राहक सापडले. ${names}. योग्य ग्राहकाचे नाव किंवा क्रमांक सांगा.`, 'en-IN': `I found more than one customer: ${names}. Say the correct name or option number.` };
  speak(prompts[$('#languageSelect').value] || prompts['hi-IN']);
}

function askCreateCustomer(name, transactionContext) {
  const displayName = name || '';
  openModal(`<span class="modal-kicker">NEW CUSTOMER</span><h2 id="modalTitle">Add a customer?</h2><p class="modal-description">I could not find this name in your ledger. Check the name before saving.</p><input class="modal-input" id="newCustomerName" value="${safeText(displayName)}" placeholder="Customer name" /><input class="modal-input" id="newCustomerPhone" inputmode="numeric" placeholder="Phone number (optional)" /><div class="modal-actions"><button class="confirm-redo" data-action="close-modal">Cancel</button><button class="confirm-save" data-action="create-customer-continue">Continue</button></div>`);
  window.__newCustomerContext = transactionContext;
  requestVoicePhase('new-customer');
  if (displayName) {
    const prompts = { 'hi-IN': `${displayName} आपके ग्राहक सूची में नहीं हैं। क्या इन्हें जोड़ना है?`, 'gu-IN': `${displayName} તમારા ગ્રાહક યાદીમાં નથી. શું તેમને ઉમેરવા છે?`, 'mr-IN': `${displayName} तुमच्या ग्राहक यादीत नाहीत. त्यांना जोडायचे आहे का?`, 'en-IN': `${displayName} is not in your customer list. Would you like to add this customer?` };
    speak(prompts[$('#languageSelect').value] || prompts['hi-IN']);
  }
}

function askForCustomerName(question, transcript) {
  openModal(`<span class="modal-kicker">CUSTOMER NOT IDENTIFIED</span><h2 id="modalTitle">Which customer?</h2><p class="modal-description">I heard: “${safeText(transcript)}”. Say the customer's name, or type it below.</p><div class="voice-prompt-badge">🎙 Listening for customer name</div><input class="modal-input" id="queryCustomerName" placeholder="Optional: customer name" /><div class="modal-actions"><button class="confirm-redo" data-action="close-modal">Cancel</button><button class="confirm-save" data-action="query-customer">Use typed name</button></div>`);
  requestVoicePhase('customer-name');
  speak(question || 'Which customer would you like to check?');
}

function showTransactionConfirmation(transaction) {
  requestVoicePhase('confirmation');
  pendingTransaction = { ...transaction, customerName: transaction.customerName || customerById(transaction.customerId)?.name || '' };
  const customerName = pendingTransaction.customerName;
  const voiceText = localizedVoiceText(transaction.type === 'credit' ? 'confirmCredit' : 'confirmPayment', {
    customer: customerName, amount: transaction.amount
  });
  pendingTransaction.voiceText = voiceText;
  const currentBalance = transaction.customerId ? balanceFor(transaction.customerId) : 0;
  const resultingBalance = currentBalance + (transaction.type === 'credit' ? transaction.amount : -transaction.amount);
  const overpaymentWarning = transaction.type === 'payment' && transaction.customerId && transaction.amount > currentBalance
    ? `<p class="overpayment-warning">This payment is higher than the current outstanding balance (${money(currentBalance)}). The account will show a credit of ${money(Math.abs(resultingBalance))} after saving.</p>` : '';
  openModal(`<span class="modal-kicker">CHECK BEFORE SAVING</span><h2 id="modalTitle">Is this correct?</h2><p class="modal-description">I understood your voice entry as follows. Nothing has been saved yet.</p><div class="confirm-amount"><span>${transaction.type === 'credit' ? 'CREDIT GIVEN' : 'PAYMENT RECEIVED'}</span><strong>${money(transaction.amount)}</strong></div><p class="confirm-detail"><strong>${safeText(customerName)}</strong><br>${transaction.type === 'credit' ? 'This amount will be added to the customer’s dues.' : 'This amount will be recorded as a payment.'}<br><span class="balance-preview">Current balance: ${money(currentBalance)} · After saving: ${money(resultingBalance)}</span></p>${overpaymentWarning}<div class="modal-actions"><button class="confirm-redo" data-action="redo-transaction">✕ Redo</button><button class="confirm-save" data-action="save-transaction">✓ Confirm & save</button></div><p class="confirm-voice listening-confirm-note">🎙 The microphone will turn back on automatically. Say “Haan” to save or “Nahi” to redo.</p>`);
  speak(voiceText);
}

function handleSpokenConfirmation(transcript) {
  if (!pendingTransaction) { requestVoicePhase('command'); return; }
  const decision = parseYesNo(transcript);
  if (decision === 'yes') {
    voicePhase = 'command';
    savePendingTransaction();
  } else if (decision === 'no') {
    pendingTransaction = null;
    closeModal();
    voicePhase = 'command';
    showToast('Entry cancelled. Nothing was saved.');
    const cancelText = { 'hi-IN': 'ठीक है, एंट्री रद्द कर दी। फिर से बोलिए।', 'gu-IN': 'બરાબર, એન્ટ્રી રદ કરી. ફરીથી બોલો.', 'mr-IN': 'ठीक आहे, नोंद रद्द केली. पुन्हा सांगा.', 'en-IN': 'Okay, the entry was cancelled. Tell me again.' };
    speak(cancelText[$('#languageSelect').value] || cancelText['hi-IN']);
  } else {
    speak(localizedText('yesNoAgain'));
    requestVoicePhase('confirmation');
  }
}

function savePendingTransaction() {
  if (!pendingTransaction || pendingTransaction.saving) return;
  const amount = Number(pendingTransaction.amount);
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 10000000) {
    showToast('Enter a valid amount between ₹1 and ₹1 crore.');
    return;
  }
  pendingTransaction.saving = true;
  const previousData = JSON.stringify(data);
  let customer = customerById(pendingTransaction.customerId);
  if (!customer && pendingTransaction.newCustomerName) {
    customer = {
      id: `c_${Date.now()}`, name: pendingTransaction.newCustomerName,
      phone: pendingTransaction.phone || '', language: pendingTransaction.customerLanguage || $('#languageSelect').value,
      createdAt: Date.now()
    };
    data.customers.push(customer);
  }
  if (!customer) { pendingTransaction.saving = false; showToast('Customer is missing. Please try again.'); return; }
  const transaction = {
    id: randomId(), customerId: customer.id, type: pendingTransaction.type,
    amount, timestamp: Date.now(),
    transcript: pendingTransaction.transcript || 'Manual entry', undone: false
  };
  data.transactions.push(transaction);
  if (!Array.isArray(data.audit)) data.audit = [];
  data.audit.push({ action: 'created', transactionId: transaction.id, timestamp: Date.now() });
  if (!saveData()) {
    data = JSON.parse(previousData);
    pendingTransaction = null;
    closeModal();
    renderAll();
    setVoiceRecovery('Entry was not saved', 'Device storage is unavailable or full. Free up space or export a backup before trying again.', 'error');
    return;
  }
  const newBalance = balanceFor(customer.id);
  const successText = localizedVoiceText(transaction.type === 'credit' ? 'successCredit' : 'successPayment', {
    amount: transaction.amount, customer: customer.name, balance: newBalance
  }, customer.language || $('#languageSelect').value);
  pendingTransaction = null;
  closeModal();
  voicePhase = 'command';
  renderAll();
  showToast(`${money(transaction.amount)} saved for ${customer.name}`);
  speak(successText);
}

function answerCustomerBalance(customer) {
  const balance = balanceFor(customer.id);
  const message = localizedVoiceText('balance', { customer: customer.name, balance }, customer.language || $('#languageSelect').value);
  showAnswerModal(`${customer.name} ka balance`, message, [['Outstanding balance', money(balance)], ['Last activity', latestTransaction(customer.id) ? niceDate(latestTransaction(customer.id).timestamp) : 'No activity']]);
  speak(message);
}

function renderAll() {
  renderDashboard();
  renderCustomers();
  renderActivity();
  renderReports();
  $('#customerCount').textContent = data.customers.length;
  $('#languageSelect').value = data.language || $('#languageSelect').value;
  $('#settingsLanguage').value = $('#languageSelect').value;
}

function renderDashboard() {
  const totals = todayTotals();
  const outstanding = totalOutstanding();
  const pendingCount = data.customers.filter(customer => balanceFor(customer.id) > 0).length;
  $('#totalOutstanding').textContent = money(outstanding);
  $('#creditToday').textContent = money(totals.credit);
  $('#paymentsToday').textContent = money(totals.payment);
  $('#pendingCustomerCount').textContent = `${pendingCount} customers`;
  $('#summaryDueCount').textContent = pendingCount;
  $('#transactionsToday').textContent = totals.count;
  $('#averageDue').textContent = money(pendingCount ? Math.round(outstanding / pendingCount) : 0);
  const recent = allActiveTransactions().sort((a, b) => b.timestamp - a.timestamp).slice(0, 3);
  $('#recentTransactions').innerHTML = tableMarkup(recent, false);
  const now = new Date();
  const hour = now.getHours();
  const greetingKey = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const greetings = {
    'hi-IN': { morning: 'सुप्रभात', afternoon: 'नमस्कार', evening: 'शुभ संध्या' },
    'gu-IN': { morning: 'સુપ્રભાત', afternoon: 'નમસ્તે', evening: 'શુભ સાંજ' },
    'mr-IN': { morning: 'शुभ सकाळ', afternoon: 'नमस्कार', evening: 'शुभ संध्याकाळ' },
    'en-IN': { morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening' }
  };
  const greeting = (greetings[$('#languageSelect').value] || greetings['hi-IN'])[greetingKey];
  $('.welcome-row h1').innerHTML = `${greeting}, Mohanbhai <span class="wave">✳</span>`;
  $('#todayLabel').textContent = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  $('#fullDate').textContent = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  $('.welcome-row .eyebrow').textContent = now.toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase();
}

function tableMarkup(transactions, showTranscript = false) {
  if (!transactions.length) return '<div class="empty-state"><strong>No transactions yet</strong>Use the microphone to record the first entry.</div>';
  const heading = `<div class="table-head"><span>Customer</span><span>Type</span>${showTranscript ? '<span>Original voice entry</span>' : '<span>Date</span>'}<span>Amount</span>${showTranscript ? '<span>Status</span>' : ''}</div>`;
  const rows = transactions.map(tx => {
    const customer = customerById(tx.customerId) || { name: 'Unknown customer' };
    const color = ['green', 'amber', 'blue', 'rose'][Math.abs(customer.name.length) % 4];
    const isCredit = tx.type === 'credit';
    return `<div class="transaction-row">
      <div class="customer-cell"><span class="customer-avatar ${color}">${safeText(initials(customer.name))}</span><span><strong>${safeText(customer.name)}</strong><small>${tx.undone ? 'Reversed entry' : 'Customer ledger'}</small></span></div>
      <span class="transaction-type ${isCredit ? '' : 'payment'}"><i class="type-dot"></i>${isCredit ? 'Credit given' : 'Payment received'}</span>
      <span class="${showTranscript ? 'transaction-date' : 'transaction-date'}">${showTranscript ? safeText(tx.transcript || 'Manual entry') : safeText(niceDate(tx.timestamp))}</span>
      <strong class="${isCredit ? 'amount-credit' : 'amount-payment'}">${isCredit ? '+' : '−'}${money(tx.amount)}</strong>
      ${showTranscript ? `<span>${tx.undone ? '<b class="reversed-label">Reversed</b>' : '<span class="key-status">Saved</span>'}</span>` : ''}
    </div>`;
  }).join('');
  return heading + rows;
}

function renderCustomers() {
  const query = normalize($('#customerSearch')?.value || '');
  const queryDigits = query.replace(/\D/g, '');
  const filtered = data.customers.filter(customer => {
    const matchesSearch = !query || normalize(customer.name).includes(query)
      || (queryDigits.length > 0 && String(customer.phone || '').replace(/\D/g, '').includes(queryDigits));
    const balance = balanceFor(customer.id);
    const matchesFilter = customerFilter === 'all' || (customerFilter === 'due' && balance > 0) || (customerFilter === 'clear' && balance <= 0);
    return matchesSearch && matchesFilter;
  }).sort((a, b) => balanceFor(b.id) - balanceFor(a.id));
  $('#customerGrid').innerHTML = filtered.length ? filtered.map(customer => {
    const balance = balanceFor(customer.id);
    const last = latestTransaction(customer.id);
    const color = ['green', 'amber', 'blue', 'rose'][Math.abs(customer.name.length) % 4];
    return `<button class="customer-card" data-open-customer="${safeText(customer.id)}"><div class="customer-card-top"><span class="customer-avatar ${color}">${safeText(initials(customer.name))}</span>${balance > 0 ? '<span class="due-tag">PENDING DUE</span>' : '<span class="due-tag">CLEAR</span>'}</div><h3>${safeText(customer.name)}</h3><p>${safeText(last ? `Last activity ${niceDate(last.timestamp)}` : 'No transactions yet')}</p><div class="customer-card-bottom"><span>Outstanding</span><strong>${money(balance)}</strong></div></button>`;
  }).join('') : '<div class="empty-state"><strong>No customers found</strong>Try a different name or add this customer.</div>';
  if (selectedCustomerId && !$('#customerDetail').hidden) renderCustomerDetail(selectedCustomerId);
}

function renderCustomerDetail(customerId) {
  const customer = customerById(customerId);
  if (!customer) return;
  const transactions = data.transactions.filter(tx => tx.customerId === customerId).sort((a, b) => b.timestamp - a.timestamp);
  const detail = $('#customerDetail');
  detail.hidden = false;
  detail.innerHTML = `<div class="detail-head"><span class="customer-avatar">${safeText(initials(customer.name))}</span><div><h3>${safeText(customer.name)}</h3><p>${safeText(customer.phone || 'No phone number added')} · ${safeText(LANGUAGES[customer.language]?.label || 'Hindi')}</p></div><div class="detail-balance"><span>Outstanding balance</span><strong>${money(balanceFor(customerId))}</strong></div></div><div class="detail-actions"><button class="primary-button" data-remind-customer="${safeText(customerId)}">◉ Remind on WhatsApp</button><button class="secondary-button" data-action="quick-credit" data-customer="${safeText(customerId)}">＋ Add udhaar</button><button class="secondary-button" data-action="quick-payment" data-customer="${safeText(customerId)}">↓ Record payment</button><button class="secondary-button" data-action="edit-customer" data-customer="${safeText(customerId)}">✎ Edit details</button><button class="secondary-button" data-action="speak-balance" data-customer="${safeText(customerId)}">🔊 Hear balance</button><button class="secondary-button" data-action="close-detail">Close ledger</button></div><p class="detail-ledger-title">Transaction history</p>${transactions.length ? transactions.map(tx => `<div class="detail-entry ${tx.undone ? 'reversed-entry' : ''}"><span>${safeText(niceDate(tx.timestamp))} · ${tx.type === 'credit' ? 'Credit given' : 'Payment received'}${tx.undone ? ' · Reversed' : ''}</span><strong class="${tx.type === 'credit' ? 'amount-credit' : 'amount-payment'}">${tx.type === 'credit' ? '+' : '−'}${money(tx.amount)}</strong></div>`).join('') : '<div class="empty-state">No transactions recorded.</div>'}`;
}

function renderActivity() {
  const query = normalize($('#activitySearch')?.value || '');
  const transactions = data.transactions.slice().sort((a, b) => b.timestamp - a.timestamp).filter(tx => {
    const customer = customerById(tx.customerId);
    const matchesQuery = !query || normalize(customer?.name).includes(query) || normalize(tx.transcript).includes(query);
    const matchesFilter = transactionFilter === 'all' || tx.type === transactionFilter;
    return matchesQuery && matchesFilter;
  });
  $('#allTransactions').innerHTML = tableMarkup(transactions, true);
  const lastUndoable = data.transactions.filter(tx => !tx.undone).sort((a, b) => b.timestamp - a.timestamp)[0];
  $('#undoButton').disabled = !lastUndoable;
  $('#undoButton').style.opacity = lastUndoable ? '1' : '.45';
}

function renderReports() {
  const totals = todayTotals();
  const outstanding = totalOutstanding();
  const count = data.customers.filter(customer => balanceFor(customer.id) > 0).length;
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const monthTx = allActiveTransactions().filter(tx => tx.timestamp >= monthStart.getTime());
  const monthCredit = monthTx.filter(tx => tx.type === 'credit').reduce((sum, tx) => sum + tx.amount, 0);
  const monthPayment = monthTx.filter(tx => tx.type === 'payment').reduce((sum, tx) => sum + tx.amount, 0);
  $('#reportStats').innerHTML = [
    ['Total outstanding', money(outstanding)], ['Customers with dues', count], ['Udhaar this month', money(monthCredit)], ['Collected this month', money(monthPayment)]
  ].map(([label, value]) => `<div class="report-stat"><span>${safeText(label)}</span><strong>${safeText(value)}</strong></div>`).join('');
  const top = data.customers.map(customer => ({ customer, balance: balanceFor(customer.id) })).filter(item => item.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 7);
  const max = Math.max(1, ...top.map(item => item.balance));
  $('#dueBars').innerHTML = top.length ? top.map(item => `<div class="due-bar-row"><span>${safeText(item.customer.name.split(' ')[0])}</span><div class="due-bar-track"><div class="due-bar-fill" style="width:${Math.max(3, item.balance / max * 100)}%"></div></div><strong>${money(item.balance)}</strong></div>`).join('') : '<div class="empty-state">No outstanding balances.</div>';
}

function switchPage(page) {
  activePage = page;
  $$('.page').forEach(section => section.classList.toggle('active', section.id === `page-${page}`));
  $$('.nav-item[data-page], .mobile-nav button[data-page]').forEach(button => button.classList.toggle('active', button.dataset.page === page));
  const titles = { home: 'Overview', customers: 'Customers', activity: 'Transactions', reports: 'Reports', settings: 'Settings & backup' };
  $('#breadcrumbTitle').textContent = titles[page] || 'Overview';
  if (page === 'customers') renderCustomers();
  if (page === 'activity') renderActivity();
  if (page === 'reports') renderReports();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelCurrentDialog() {
  pendingTransaction = null;
  window.__customerChoiceContext = null;
  window.__newCustomerContext = null;
  window.__missingTransaction = null;
  voiceClarificationContext = null;
  closeModal();
  if (voiceSessionActive) {
    voicePhase = 'command';
    const prompt = $('#languageSelect').value === 'gu-IN' ? 'બરાબર. આગળનો વ્યવહાર બોલો.'
      : $('#languageSelect').value === 'mr-IN' ? 'ठीक आहे. पुढचा व्यवहार सांगा.'
      : $('#languageSelect').value === 'en-IN' ? 'Okay. Tell me the next transaction.'
      : 'ठीक है। अगला लेन-देन बोलिए।';
    speak(prompt);
  }
}

function openModal(markup) {
  $('#modalCard').innerHTML = markup;
  $('#modalBackdrop').hidden = false;
  const firstInput = $('#modalCard input');
  if (firstInput && !voiceSessionActive) setTimeout(() => firstInput.focus(), 40);
}
function closeModal() {
  $('#modalBackdrop').hidden = true;
  $('#modalCard').innerHTML = '';
}

function reminderText(customer) {
  const balance = balanceFor(customer.id);
  if (customer.language === 'gu-IN') return `નમસ્તે ${customer.name}, આપના ખાતામાં ${balance} રૂપિયા બાકી છે. જ્યારે અનુકૂળ હોય ત્યારે મોકલી આપશો. આભાર.`;
  if (customer.language === 'mr-IN') return `नमस्कार ${customer.name}, तुमचे ${balance} रुपये बाकी आहेत. सोयीच्या वेळी पाठवा. धन्यवाद.`;
  if (customer.language === 'en-IN') return `Hello ${customer.name}, your outstanding balance is ${balance} rupees. Please pay whenever convenient. Thank you.`;
  return `Namaste ${customer.name}, aapka ${balance} rupaye baaki hai. Jab suvidha ho tab de dijiye. Dhanyavaad.`;
}

function openReminder(customerId) {
  const customer = customerById(customerId);
  if (!customer) return;
  if (balanceFor(customerId) <= 0) { showToast('This customer has no outstanding balance to remind about.'); return; }
  const message = reminderText(customer);
  const encoded = encodeURIComponent(message);
  let phone = String(customer.phone || '').replace(/\D/g, '');
  if (phone.length === 10) phone = `91${phone}`;
  const whatsappUrl = phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  openModal(`<span class="modal-kicker">PAYMENT REMINDER</span><h2 id="modalTitle">A gentle nudge for ${safeText(customer.name)}</h2><p class="modal-description">Review the message, hear it aloud, then share it through WhatsApp.</p><div class="confirm-amount" style="text-align:left"><span>MESSAGE PREVIEW</span><p style="color:#53665a;font-size:12px;line-height:1.7;margin:6px 0 0">${safeText(message)}</p></div><div class="modal-actions"><button class="confirm-redo" data-action="hear-reminder" data-customer="${safeText(customerId)}">🔊 Hear message</button><a class="confirm-save" style="display:grid;place-items:center;text-decoration:none;border-radius:10px" href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a></div><button class="confirm-voice" data-action="close-modal">Close</button>`);
  window.__reminderContext = { customerId, message };
}

function openEditCustomer(customerId) {
  const customer = customerById(customerId);
  if (!customer) return;
  const language = customer.language || 'hi-IN';
  openModal(`<span class="modal-kicker">CUSTOMER DETAILS</span><h2 id="modalTitle">Edit ${safeText(customer.name)}</h2><p class="modal-description">Update the customer's contact number and reminder language. Existing ledger entries will stay unchanged.</p><label class="quick-amount-label" for="editCustomerName">Customer name</label><input class="modal-input" id="editCustomerName" maxlength="70" value="${safeText(customer.name)}" /><label class="quick-amount-label" for="editCustomerPhone">Phone number (optional)</label><input class="modal-input" id="editCustomerPhone" inputmode="tel" value="${safeText(customer.phone || '')}" placeholder="10-digit mobile number" /><label class="quick-amount-label" for="editCustomerLanguage">Reminder language</label><select class="modal-input" id="editCustomerLanguage"><option value="hi-IN" ${language === 'hi-IN' ? 'selected' : ''}>Hindi</option><option value="gu-IN" ${language === 'gu-IN' ? 'selected' : ''}>Gujarati</option><option value="mr-IN" ${language === 'mr-IN' ? 'selected' : ''}>Marathi</option><option value="en-IN" ${language === 'en-IN' ? 'selected' : ''}>English</option></select><div class="modal-actions"><button class="confirm-redo" data-action="close-modal">Cancel</button><button class="confirm-save" data-action="save-customer-edits" data-customer="${safeText(customerId)}">Save changes</button></div>`);
}

function saveCustomerEdits(customerId) {
  const customer = customerById(customerId);
  if (!customer) return;
  const name = $('#editCustomerName')?.value.trim();
  const phone = $('#editCustomerPhone')?.value.trim() || '';
  const language = $('#editCustomerLanguage')?.value || 'hi-IN';
  if (!name) { showToast('Please enter a customer name.'); return; }
  if (!isValidIndianPhone(phone)) { showToast('Enter a valid 10-digit Indian mobile number, or leave it blank.'); return; }
  if (data.customers.some(item => item.id !== customerId && normalize(item.name) === normalize(name))) { showToast('Another customer already has this exact name.'); return; }
  const previousData = JSON.stringify(data);
  customer.name = name;
  customer.phone = phone;
  customer.language = LANGUAGES[language] ? language : 'hi-IN';
  if (!saveData()) { data = JSON.parse(previousData); return; }
  closeModal();
  renderAll();
  if (selectedCustomerId) renderCustomerDetail(selectedCustomerId);
  showToast('Customer details updated.');
}

function openQuickEntry(customerId, type) {
  const customer = customerById(customerId);
  if (!customer) return;
  const isCredit = type === 'credit';
  const title = isCredit ? 'Add credit for ' : 'Record payment from ';
  openModal(`<span class="modal-kicker">CUSTOMER LEDGER</span><h2 id="modalTitle">${title}${safeText(customer.name)}</h2><p class="modal-description">Enter the amount. VaniKhata will show the updated balance and ask you to confirm before saving.</p><label class="quick-amount-label" for="quickAmount">Amount in rupees</label><input class="modal-input" id="quickAmount" type="number" inputmode="numeric" min="1" max="10000000" step="1" placeholder="e.g. 450" /><div class="modal-actions"><button class="confirm-redo" data-action="close-modal">Cancel</button><button class="confirm-save" data-action="quick-entry-continue" data-customer="${safeText(customerId)}" data-type="${type}">Continue</button></div>`);
}

function undoLastTransaction() {
  const latest = data.transactions.filter(tx => !tx.undone).sort((a, b) => b.timestamp - a.timestamp)[0];
  if (!latest) { showToast('There is no entry to undo.'); return; }
  const customer = customerById(latest.customerId);
  openModal(`<span class="modal-kicker">UNDO LAST ENTRY</span><h2 id="modalTitle">Reverse this transaction?</h2><p class="modal-description">${safeText(customer?.name || 'Customer')} · ${latest.type === 'credit' ? 'Credit given' : 'Payment received'} · ${money(latest.amount)}. The original record will remain in history as reversed.</p><div class="modal-actions"><button class="confirm-redo" data-action="close-modal">Keep entry</button><button class="confirm-save" data-action="confirm-undo">Undo entry</button></div>`);
  window.__undoTarget = latest.id;
}

function applyUndo() {
  const tx = data.transactions.find(item => item.id === window.__undoTarget && !item.undone);
  if (!tx) return;
  const previousData = JSON.stringify(data);
  tx.undone = true;
  tx.reversedAt = Date.now();
  if (!Array.isArray(data.audit)) data.audit = [];
  data.audit.push({ action: 'reversed', transactionId: tx.id, timestamp: Date.now() });
  if (!saveData()) { data = JSON.parse(previousData); return; }
  closeModal();
  renderAll();
  showToast('Last transaction reversed. Original kept in history.');
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = `vanikhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Ledger backup downloaded.');
}

function importBackup(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported.customers) || !Array.isArray(imported.transactions)) throw new Error('This file is not a VaniKhata backup.');
      const customerIds = new Set(imported.customers.map(customer => customer.id));
      if (customerIds.size !== imported.customers.length || imported.customers.some(customer => !customer.id || !String(customer.name || '').trim())) throw new Error('The backup contains invalid or duplicate customers.');
      if (imported.transactions.some(tx => !tx.id || !customerIds.has(tx.customerId) || !['credit', 'payment'].includes(tx.type) || !Number.isSafeInteger(Number(tx.amount)) || Number(tx.amount) <= 0 || !Number.isFinite(Number(tx.timestamp)))) throw new Error('The backup contains an invalid transaction.');
      if (!confirm(`Restore ${imported.customers.length} customers and ${imported.transactions.length} transactions? This replaces the current local ledger.`)) return;
      const previousData = JSON.stringify(data);
      data = { ...imported, version: 1, audit: Array.isArray(imported.audit) ? imported.audit : [] };
      if (!saveData()) { data = JSON.parse(previousData); return; }
      renderAll(); showToast('Backup restored successfully.');
    } catch (error) { showToast(error.message || 'Could not read this backup file.'); }
  };
  reader.readAsText(file);
}

function addCustomerFromForm() {
  const name = $('#addName')?.value.trim();
  if (!name) { showToast('Please enter a customer name.'); return; }
  if (data.customers.some(customer => normalize(customer.name) === normalize(name))) { showToast('This customer is already in your ledger.'); return; }
  const phone = $('#addPhone')?.value.trim() || '';
  if (!isValidIndianPhone(phone)) { showToast('Enter a valid 10-digit Indian mobile number, or leave it blank.'); return; }
  const previousData = JSON.stringify(data);
  data.customers.push({ id: `c_${Date.now()}`, name: titleCase(name), phone, language: $('#addLanguage')?.value || $('#languageSelect').value, createdAt: Date.now() });
  if (!saveData()) { data = JSON.parse(previousData); return; }
  closeModal(); renderAll(); showToast(`${titleCase(name)} added to customers.`);
}

function showAddCustomerModal() {
  openModal(`<span class="modal-kicker">NEW KHATA</span><h2 id="modalTitle">Add a customer</h2><p class="modal-description">Add someone you give credit to. Phone number is optional.</p><input class="modal-input" id="addName" placeholder="Customer name" /><input class="modal-input" id="addPhone" inputmode="tel" placeholder="Phone number (optional)" /><select class="modal-input" id="addLanguage"><option value="hi-IN" ${$('#languageSelect').value === 'hi-IN' ? 'selected' : ''}>Hindi reminders</option><option value="gu-IN" ${$('#languageSelect').value === 'gu-IN' ? 'selected' : ''}>Gujarati reminders</option><option value="mr-IN" ${$('#languageSelect').value === 'mr-IN' ? 'selected' : ''}>Marathi reminders</option><option value="en-IN" ${$('#languageSelect').value === 'en-IN' ? 'selected' : ''}>English reminders</option></select><div class="modal-actions"><button class="confirm-redo" data-action="close-modal">Cancel</button><button class="confirm-save" data-action="add-customer">Add customer</button></div>`);
}

function updateTypingToggle() {
  const form = $('#typedForm');
  const button = $('#typingToggle');
  if (!form || !button) return;
  const isOpen = !form.hidden;
  button.setAttribute('aria-expanded', String(isOpen));
  button.innerHTML = isOpen ? '<span>⌨</span> Hide typing' : '<span>⌨</span> Type instead';
}

function initEvents() {
  document.addEventListener('click', event => {
    const pageButton = event.target.closest('[data-page]');
    if (pageButton) { switchPage(pageButton.dataset.page); return; }
    const goto = event.target.closest('[data-goto]');
    if (goto) { switchPage(goto.dataset.goto); return; }
    const example = event.target.closest('[data-example]');
    if (example) { handleTranscript(example.dataset.example); return; }
    const openCustomer = event.target.closest('[data-open-customer]');
    if (openCustomer) { selectedCustomerId = openCustomer.dataset.openCustomer; renderCustomerDetail(selectedCustomerId); return; }
    const remind = event.target.closest('[data-remind-customer]');
    if (remind) { openReminder(remind.dataset.remindCustomer); return; }
    const customerFilterButton = event.target.closest('[data-customer-filter]');
    if (customerFilterButton) {
      customerFilter = customerFilterButton.dataset.customerFilter;
      $$('[data-customer-filter]').forEach(button => button.classList.toggle('active', button === customerFilterButton));
      renderCustomers();
      return;
    }
    const filter = event.target.closest('[data-filter]');
    if (filter) { transactionFilter = filter.dataset.filter; $$('.filter-pill[data-filter]').forEach(button => button.classList.toggle('active', button === filter)); renderActivity(); return; }
    const choice = event.target.closest('[data-customer-choice]');
    if (choice) {
      const customer = customerById(choice.dataset.customerChoice);
      const context = window.__customerChoiceContext || {};
      voiceClarificationContext = null;
      window.__customerChoiceContext = null;
      closeModal();
      if (context.intent === 'balance') { requestVoicePhase('command'); answerCustomerBalance(customer); }
      else showTransactionConfirmation({ type: context.intent, customerId: customer.id, amount: context.amount, transcript: context.transcript });
      return;
    }
    const action = event.target.closest('[data-action]');
    if (action) handleAction(action.dataset.action, action);
  });

  $('#micButton').addEventListener('click', () => {
    if (voiceSessionActive) stopVoiceSession();
    else startVoiceSession(pendingTransaction ? 'confirmation' : (voicePhase || 'command'));
  });
  $('#voiceSessionStop')?.addEventListener('click', stopVoiceSession);
  $('#typingToggle').addEventListener('click', () => {
    $('#typedForm').hidden = !$('#typedForm').hidden;
    updateTypingToggle();
    if (!$('#typedForm').hidden) { stopRecognition('typing'); $('#typedInput').focus(); }
    else if (voiceSessionActive) scheduleVoiceListening(voicePhase, 180);
  });
  $('#typedForm').addEventListener('submit', event => {
    event.preventDefault();
    const value = $('#typedInput').value.trim();
    if (!value) return;
    $('#typedInput').value = '';
    $('#typedForm').hidden = true;
    updateTypingToggle();
    $('#transcriptRow').hidden = false;
    $('#liveTranscript').textContent = value;
    handleTranscript(value);
  });
  $('#languageSelect').addEventListener('change', event => {
    data.language = event.target.value; saveData(); $('#settingsLanguage').value = event.target.value;
    showToast(`Voice language set to ${LANGUAGES[event.target.value].label}.`);
    renderDashboard();
    if (voiceSessionActive) stopVoiceSession();
    updateSpeechStatus();
  });
  $('#settingsLanguage').addEventListener('change', event => {
    $('#languageSelect').value = event.target.value; data.language = event.target.value; saveData(); if (voiceSessionActive) stopVoiceSession(); updateSpeechStatus();
  });
  $('#installSpeechPack').addEventListener('click', installOfflineSpeechPack);
  $('#settingsInstallSpeechPack').addEventListener('click', installOfflineSpeechPack);
  $('#retrySpeech').addEventListener('click', () => startListening(lastSpeechMode));
  $('#tryOnlineSpeech').addEventListener('click', () => startListening(lastSpeechMode, true));
  $('#customerSearch').addEventListener('input', renderCustomers);
  $('#activitySearch').addEventListener('input', renderActivity);
  $('#addCustomerButton').addEventListener('click', showAddCustomerModal);
  $('#undoButton').addEventListener('click', undoLastTransaction);
  $('#exportButton').addEventListener('click', exportBackup);
  $('#importFile').addEventListener('change', event => importBackup(event.target.files[0]));
  $('#resetButton').addEventListener('click', () => {
    if (!confirm('Reset the local ledger to the original VaniKhata demo data? This replaces your current local records.')) return;
    const previousData = JSON.stringify(data);
    data = makeSeedData();
    if (!saveData()) { data = JSON.parse(previousData); return; }
    renderAll(); switchPage('home'); showToast('Demo data restored.');
  });
  $('#modalBackdrop').addEventListener('click', event => { if (event.target === $('#modalBackdrop')) cancelCurrentDialog(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('#modalBackdrop').hidden) cancelCurrentDialog();
  });
  $('#helpButton').addEventListener('click', () => openModal('<span class="modal-kicker">QUICK HELP</span><h2 id="modalTitle">Speak naturally</h2><p class="modal-description">Tap the microphone once to start a voice session. Say “Ramesh bhai ne 450 ka saaman udhaar diya” to add credit, or “Sunita ben ne 200 wapas kiye” to record a payment. VaniKhata speaks its understanding, automatically listens for “haan” or “nahi”, and then listens for your next command. Tap the microphone again to stop.</p><div class="modal-actions"><button class="confirm-save" data-action="close-modal">Got it</button></div>'));
}

function handleAction(action, element) {
  if (action === 'close-modal') cancelCurrentDialog();
  if (action === 'save-transaction') savePendingTransaction();
  if (action === 'quick-credit' || action === 'quick-payment') openQuickEntry(element.dataset.customer, action === 'quick-credit' ? 'credit' : 'payment');
  if (action === 'edit-customer') openEditCustomer(element.dataset.customer);
  if (action === 'save-customer-edits') saveCustomerEdits(element.dataset.customer);
  if (action === 'quick-entry-continue') {
    const amount = Number($('#quickAmount')?.value);
    const customer = customerById(element.dataset.customer);
    if (!customer) { showToast('Customer not found. Please reopen the ledger.'); return; }
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 10000000) { showToast('Enter a whole-rupee amount from ₹1 to ₹1 crore.'); return; }
    const type = element.dataset.type === 'payment' ? 'payment' : 'credit';
    closeModal();
    showTransactionConfirmation({ type, customerId: customer.id, amount, transcript: 'Manual entry from customer ledger' });
  }
  if (action === 'redo-transaction') { pendingTransaction = null; closeModal(); voicePhase = 'command'; showToast('No changes saved. Please speak again.'); speak($('#languageSelect').value === 'gu-IN' ? 'બરાબર, વ્યવહાર ફરીથી બોલો.' : $('#languageSelect').value === 'mr-IN' ? 'ठीक आहे, व्यवहार पुन्हा सांगा.' : $('#languageSelect').value === 'en-IN' ? 'Okay, please say the transaction again.' : 'ठीक है, लेन-देन फिर से बोलिए।'); }
  if (action === 'listen-confirm') { closeModal(); startListening('confirmation'); }
  if (action === 'continue-amount') {
    const amount = Number($('#missingAmount').value);
    const context = window.__missingTransaction;
    if (!amount || amount <= 0 || !context) { showToast('Enter a valid amount.'); return; }
    closeModal();
    if (context.candidates?.length > 1) askCustomerChoice(context.candidates, { ...context, amount });
    else if (context.candidates?.length === 1) showTransactionConfirmation({ type: context.intent, customerId: context.candidates[0].customer.id, amount, transcript: context.transcript });
    else askCreateCustomer(extractNamePhrase(context.transcript), { type: context.intent, amount, transcript: context.transcript });
  }
  if (action === 'create-customer-continue') {
    const name = $('#newCustomerName').value.trim();
    if (!name) { showToast('Please enter the customer name.'); return; }
    const context = window.__newCustomerContext || {};
    const phone = $('#newCustomerPhone').value.trim();
    if (!isValidIndianPhone(phone)) { showToast('Enter a valid 10-digit Indian mobile number, or leave it blank.'); return; }
    if (data.customers.some(customer => normalize(customer.name) === normalize(name))) { showToast('This customer is already in your ledger. Select the existing customer instead.'); return; }
    closeModal();
    showTransactionConfirmation({ ...context, newCustomerName: titleCase(name), phone, customerName: titleCase(name) });
  }
  if (action === 'query-customer') {
    const name = $('#queryCustomerName').value.trim();
    const candidates = findCustomerCandidates(name);
    if (candidates.length === 1) { closeModal(); answerCustomerBalance(candidates[0].customer); }
    else if (candidates.length > 1) { closeModal(); askCustomerChoice(candidates, { intent: 'balance', transcript: name }); }
    else showToast('Customer not found. Check the spelling or add them first.');
  }
  if (action === 'confirm-undo') applyUndo();
  if (action === 'hear-reminder') {
    const context = window.__reminderContext;
    if (context) speak(context.message, customerById(context.customerId)?.language || $('#languageSelect').value);
  }
  if (action === 'add-customer') addCustomerFromForm();
  if (action === 'close-detail') { $('#customerDetail').hidden = true; selectedCustomerId = null; }
  if (action === 'speak-balance') { const customer = customerById(element.dataset.customer); if (customer) speak(`${customer.name} ka ${balanceFor(customer.id)} rupaye baaki hai.`, customer.language); }
}

function boot() {
  $('#languageSelect').value = data.language || 'hi-IN';
  $('#settingsLanguage').value = data.language || 'hi-IN';
  initEvents();
  updateSpeechStatus();
  renderAll();
  switchPage('home');
  if ('speechSynthesis' in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('/service-worker.js').catch(error => console.warn('Offline app shell could not be registered.', error));
  }
  console.info('VaniKhata ready. Local data key:', STORAGE_KEY);
}

document.addEventListener('DOMContentLoaded', boot);
