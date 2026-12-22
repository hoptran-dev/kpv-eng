export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickEnglishVoice(dialect: 'us' | 'uk' = 'us'): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const targetLang = dialect === 'uk' ? 'en-GB' : 'en-US';
  const exact = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
  if (exact) return exact;

  const prefix = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  return prefix ?? null;
}

export function speakWord(word: string, rate = 1.0, dialect: 'us' | 'uk' = 'us'): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.rate = rate;
    utterance.lang = dialect === 'uk' ? 'en-GB' : 'en-US';
    const voice = pickEnglishVoice(dialect);
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore speech synthesis errors on restricted devices
  }
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
