const LOCALES = { uk: "uk-UA", ru: "ru-RU", en: "en-US" };
const locale = (language) => LOCALES[language] || LOCALES.uk;

export function recognitionStatus(error) {
  switch (error) {
    case "not-allowed":
    case "NotAllowedError":
    case "SecurityError": return "mic-denied";
    case "service-not-allowed":
    case "language-not-supported": return "mic-service";
    case "audio-capture":
    case "NotFoundError": return "mic-device";
    case "no-speech": return "mic-silence";
    case "network": return "mic-network";
    case "aborted": return "mic-stopped";
    default: return "mic-error";
  }
}

export function startChatDictation(browser, language, onStatus, onText, onPreview) {
  const Recognizer = browser?.SpeechRecognition || browser?.webkitSpeechRecognition;
  if (!Recognizer) { onStatus("mic-unsupported"); return null; }
  let active = true, timer, engine, preview = "", final = false, stopping = false;
  const showPreview = (text) => {
    if (text === preview) return;
    preview = text;
    onPreview?.(text);
  };
  const finish = (status, abort = false) => {
    if (!active) return;
    active = false;
    browser.clearTimeout(timer);
    if (engine) {
      engine.onstart = engine.onresult = engine.onerror = engine.onend = null;
      if (abort) try { engine.abort(); } catch {}
    }
    showPreview("");
    if (status) onStatus(status);
  };
  const wait = (delay) => {
    browser.clearTimeout(timer);
    timer = browser.setTimeout(() => finish(final ? "mic-ready" : "mic-timeout", true), delay);
  };
  try {
    engine = new Recognizer();
    engine.lang = locale(language);
    engine.continuous = false;
    engine.interimResults = true;
    engine.maxAlternatives = 1;
    engine.onstart = () => { if (active && !stopping) { onStatus("mic-listening"); wait(25000); } };
    engine.onresult = (event) => {
      if (!active || final) return;
      const results = Array.from(event.results || []);
      const transcript = (entries) => entries
        .map(r => r[0]?.transcript?.trim()).filter(Boolean).join(" ");
      const text = transcript(results.filter(r => r.isFinal !== false));
      if (!text) {
        // Interim results are a full, revisable hypothesis, not new words to append.
        showPreview(transcript(results.filter(r => r.isFinal === false)));
        return;
      }
      // Release the audio session normally before inviting another tap.
      final = true;
      showPreview("");
      onText(text);
      onStatus("mic-processing");
      wait(350);
      if (!stopping) {
        stopping = true;
        try { engine.stop(); } catch { /* Already ending. Keep the watchdog. */ }
      }
    };
    engine.onerror = (event) => finish(final ? "mic-ready" : recognitionStatus(event.error));
    engine.onend = () => finish(final ? "mic-ready" : "mic-silence");
    onStatus("mic-starting");
    wait(8000);
    engine.start(); // Directly from the user's click; do not await permission first.
  } catch (err) {
    finish(recognitionStatus(err?.name));
  }
  return {
    stop: () => {
      if (!active || stopping) return;
      stopping = true;
      onStatus("mic-processing");
      wait(6500);
      try { engine.stop(); } catch { finish("mic-stopped", true); }
    },
    // Send may cancel after stop() but before WebKit releases the audio session.
    cancel: () => finish(null, true),
    isActive: () => active,
  };
}

export function startChatSpeech(browser, text, language, onStatus) {
  const synth = browser?.speechSynthesis, Utterance = browser?.SpeechSynthesisUtterance;
  if (!synth || !Utterance) { onStatus("voice-unsupported"); return null; }
  let active = true, timer, utter;
  const finish = (status, stop = false) => {
    if (!active) return;
    active = false;
    browser.clearTimeout(timer);
    if (utter) utter.onstart = utter.onend = utter.onerror = null;
    if (stop) { try { synth.cancel(); } catch {} }
    if (status) onStatus(status);
  };
  try {
    utter = new Utterance(text);
    utter.lang = locale(language);
    // Some browsers initially return an empty list; let the browser choose via
    // utter.lang in that case. Prefer an installed voice when one is listed.
    const voices = synth.getVoices?.() || [];
    const languageKey = utter.lang.slice(0,2).toLowerCase();
    const matching = voices.find(v => v.lang.toLowerCase() === utter.lang.toLowerCase())
      || voices.find(v => v.lang.toLowerCase().startsWith(languageKey));
    if (matching) utter.voice = matching;
    utter.onstart = () => { if (active) { browser.clearTimeout(timer); onStatus("voice-playing"); } };
    utter.onend = () => finish("voice-ready");
    utter.onerror = ({error}) => finish(
      error === "not-allowed" ? "voice-denied"
        : /(?:language|voice|synthesis)-unavailable/.test(error) ? "voice-unavailable"
          : error === "canceled" || error === "interrupted" ? "voice-ready" : "voice-error"
    );
    onStatus("voice-starting");
    timer = browser.setTimeout(() => finish("voice-timeout", true), 5000);
    synth.speak(utter); // First playback is synchronous with the speaker button.
  } catch {
    finish("voice-error");
  }
  return { cancel: () => finish(null, true), isActive: () => active };
}

const COPY = {
  "mic-starting": ["Запитуємо доступ до мікрофона…", "Запрашиваем доступ к микрофону…", "Requesting microphone access…"],
  "mic-listening": ["Слухаю… Скажіть, що треба зробити.", "Слушаю… Скажите, что нужно сделать.", "Listening… Tell me what needs doing."],
  "mic-processing": ["Розпізнаю голос…", "Распознаю речь…", "Transcribing…"],
  "mic-ready": ["Текст додано. Перевірте й натисніть «Надіслати».", "Текст добавлен. Проверьте и нажмите «Отправить».", "Text added. Review it and press Send."],
  "mic-stopped": ["Запис зупинено.", "Запись остановлена.", "Recording stopped."],
  "mic-unsupported": ["Мікрофон сайту тут недоступний. Спробуйте відкрити сайт у Safari або скористайтесь диктуванням на клавіатурі.", "Микрофон сайта здесь недоступен. Откройте сайт в Safari или используйте диктовку на клавиатуре.", "Site dictation is unavailable here. Try Safari or your keyboard’s dictation."],
  "mic-denied": ["Немає доступу до мікрофона. Перевірте дозвіл для сайту або скористайтесь диктуванням на клавіатурі.", "Нет доступа к микрофону. Проверьте разрешение для сайта или воспользуйтесь диктовкой на клавиатуре.", "Microphone access was blocked. Check site permissions or use keyboard dictation."],
  "mic-device": ["Браузер не бачить мікрофон. Спробуйте диктування з клавіатури або введіть текст.", "Браузер не видит микрофон. Попробуйте диктовку с клавиатуры или введите текст.", "The browser can’t access a microphone. Try keyboard dictation or type."],
  "mic-service": ["Розпізнавання недоступне для цього браузера чи мови. Спробуйте диктування з клавіатури.", "Распознавание недоступно в этом браузере или для этого языка. Попробуйте диктовку с клавиатуры.", "Speech recognition is unavailable for this browser or language. Try keyboard dictation."],
  "mic-silence": ["Не вдалося розчути слова. Спробуйте ще раз або напишіть текст.", "Не удалось расслышать слова. Попробуйте ещё раз или напишите текст.", "No words were detected. Try again or type your message."],
  "mic-network": ["Розпізнавання не під’єдналося. Спробуйте ще раз або введіть текст.", "Сервис распознавания не подключился. Попробуйте ещё раз или введите текст.", "Speech recognition couldn’t connect. Try again or type."],
  "mic-timeout": ["Мікрофон не відповів вчасно. Спробуйте ще раз або використайте клавіатуру.", "Микрофон не ответил вовремя. Попробуйте ещё раз или используйте клавиатуру.", "The microphone didn’t respond in time. Try again or use the keyboard."],
  "mic-error": ["Не вдалося увімкнути мікрофон. Спробуйте диктування з клавіатури.", "Не удалось включить микрофон. Попробуйте диктовку с клавиатуры.", "Could not start the microphone. Try keyboard dictation."],
  "voice-starting": ["Запускаю озвучення…", "Запускаю озвучку…", "Starting playback…"],
  "voice-playing": ["Озвучую відповідь…", "Озвучиваю ответ…", "Reading the reply aloud…"],
  "voice-ready": ["Озвучення увімкнено.", "Озвучка включена.", "Read-aloud is on."],
  "voice-off": ["Озвучення вимкнено.", "Озвучка выключена.", "Read-aloud is off."],
  "voice-unsupported": ["Цей браузер не має озвучення. Текст відповіді доступний у чаті.", "В этом браузере нет озвучки. Текст ответа доступен в чате.", "This browser has no read-aloud. The reply is still available as text."],
  "voice-denied": ["Браузер заблокував звук. Щоб прослухати, натисніть кнопку озвучення ще раз.", "Браузер заблокировал звук. Чтобы прослушать, нажмите кнопку озвучки ещё раз.", "The browser blocked playback. Tap the speaker again to listen."],
  "voice-unavailable": ["Браузер не знайшов голос для цієї мови. Відповідь можна прочитати.", "Браузер не нашёл голос для этого языка. Ответ можно прочитать.", "No voice is available for this language. The reply is available as text."],
  "voice-timeout": ["Звук не запустився. Натисніть озвучення ще раз або прочитайте відповідь.", "Звук не запустился. Нажмите озвучку ещё раз или прочитайте ответ.", "Playback didn’t start. Tap the speaker again or read the reply."],
  "voice-error": ["Не вдалося озвучити. Відповідь доступна текстом.", "Не удалось озвучить. Ответ доступен текстом.", "Could not play the voice. The reply is available as text."],
};
export const voiceStatusText = (status, language) => COPY[status]?.[{uk:0,ru:1,en:2}[language] ?? 0] || "";


// Optional hands-free turns. Only final recognition results reach chat.
// Closing, cancellation, backgrounding and errors invalidate all late callbacks.
export function createVoiceDialog(browser, callbacks) {
  let running = false, generation = 0, session = null, phase = "idle";
  function reset(next) {
    generation++;
    phase = next;
    session?.cancel();
    session = null;
    callbacks.preview("");
  }
  function stop(status = "") {
    running = false;
    reset("idle");
    callbacks.state(false);
    callbacks.status(status);
  }
  function listen() {
    if (!running || browser.document?.hidden) return stop();
    reset("listening");
    const id = generation;
    let finalText = "";
    const handle = startChatDictation(browser, callbacks.language(), status => {
      if (id !== generation) return;
      if (status === "mic-ready" && finalText.trim()) {
        reset("waiting");
        callbacks.status("");
        callbacks.sendText(finalText);
      } else if (["mic-starting", "mic-listening", "mic-processing"].includes(status)) {
        callbacks.status(status);
      } else stop(status);
    }, text => { finalText = text; }, callbacks.preview);
    if (id === generation) session = handle;
  }
  function answer(text, lang) {
    if (!running || phase !== "waiting") return;
    if (!text || browser.document?.hidden) return stop();
    reset("speaking");
    const id = generation;
    const handle = startChatSpeech(browser, text, lang, status => {
      if (id !== generation) return;
      if (status === "voice-ready") listen();
      else if (["voice-starting", "voice-playing"].includes(status)) callbacks.status(status);
      else stop(status);
    });
    if (id === generation) session = handle;
  }
  return {
    start() { running = true; callbacks.state(true); listen(); },
    interrupt() {
      if (phase === "speaking") listen();
      else if (phase === "listening") session?.stop();
    },
    stop, answer, active: () => running,
  };
}
