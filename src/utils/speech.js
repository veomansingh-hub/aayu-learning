// Web Speech API wrapper for speech synthesis and recognition.

// Find a voice based on language and optional preferred names/accents.
export const getVoice = (lang = 'en-GB') => {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  
  // Try to find a voice matching the exact locale (e.g. en-GB)
  let matchingVoices = voices.filter(v => v.lang.toLowerCase() === lang.toLowerCase());
  
  if (matchingVoices.length === 0) {
    // If en-GB not found, try any English voice
    if (lang.startsWith('en')) {
      matchingVoices = voices.filter(v => v.lang.startsWith('en'));
    } else if (lang.startsWith('hi')) {
      // Fallback for Hindi (if hi-IN isn't found, try to see if there is any Indian accent English or just any voice)
      matchingVoices = voices.filter(v => v.lang.startsWith('hi'));
    }
  }

  // Look for preferred high quality voices (like "Google UK English Male/Female" or "Daniel" on macOS)
  if (lang === 'en-GB') {
    const preferred = matchingVoices.find(v => 
      v.name.includes('Google') || 
      v.name.includes('Natural') || 
      v.name.includes('Daniel') || 
      v.name.includes('Hazel') || 
      v.name.includes('United Kingdom')
    );
    if (preferred) return preferred;
  }

  return matchingVoices[0] || null;
};

// Ensure voices are loaded (Chrome loads them asynchronously)
if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {
    // Cache/preload voices
    getVoice('en-GB');
    getVoice('hi-IN');
  };
}

/**
 * Speak a text with specific language configuration.
 * @param {string} text - The text to speak.
 * @param {string} lang - Locale ('en-GB', 'hi-IN').
 * @returns {Promise<void>} - Resolves when speaking is finished.
 */
export const speak = (text, lang = 'en-GB') => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      resolve();
      return;
    }

    // Cancel ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = getVoice(lang);
    if (voice) {
      utterance.voice = voice;
    }
    utterance.lang = lang;
    
    // Slower speed for 4-year-olds
    utterance.rate = 0.85; 
    utterance.pitch = 1.1; // Slightly higher pitch for child friendliness

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();

    window.speechSynthesis.speak(utterance);
  });
};

/**
 * Speak word by phonics/spelling and then the full word.
 * E.g., for "CAT", says "C... A... T... CAT!"
 * @param {string} word - The word to speak.
 */
export const speakBlended = async (word) => {
  const letters = word.toUpperCase().split('');
  for (const letter of letters) {
    await speak(letter, 'en-GB');
    await new Promise(r => setTimeout(r, 200));
  }
  await new Promise(r => setTimeout(r, 300));
  await speak(word, 'en-GB');
};

/**
 * Play a sound effect using Web Audio API (synthesizer) so no assets are required.
 * Types: 'success', 'fail', 'click', 'pop', 'sparkle'
 */
export const playSoundEffect = (type = 'click') => {
  if (typeof window === 'undefined' || !window.AudioContext) return;
  
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    
    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(400, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } else if (type === 'success') {
      // Pleasant dual tone chime (C5 -> E5 -> G5)
      const playChime = (freq, delay, duration) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
        gain.gain.setValueAtTime(0, ctx.currentTime + delay);
        gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + delay + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + duration);
      };
      playChime(523.25, 0, 0.3); // C5
      playChime(659.25, 0.1, 0.3); // E5
      playChime(783.99, 0.2, 0.4); // G5
    } else if (type === 'fail') {
      // Low buzz sound
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(120, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === 'pop') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    }
  } catch (e) {
    console.error("Audio error", e);
  }
};

/**
 * Start listening via speech recognition.
 * @param {Function} onResult - Callback receiving recognized text.
 * @param {Function} onStatusChange - Callback receiving listening state description.
 * @returns {Object|null} - Recognition instance or null if unsupported.
 */
export const startListening = (onResult, onStatusChange) => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    onStatusChange("not_supported");
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = 'en-GB'; // British English speech recognition
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    onStatusChange("listening");
  };

  recognition.onerror = (e) => {
    console.error("Speech recognition error", e.error);
    onStatusChange("error");
  };

  recognition.onend = () => {
    onStatusChange("idle");
  };

  recognition.onresult = (e) => {
    const text = e.results[0][0].transcript;
    onResult(text);
  };

  recognition.start();
  return recognition;
};
