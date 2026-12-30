import { useSettings } from '../state/settings';
import { unmarked } from './accent';
import { voiceText } from './voiceText';
import { speakVoice, stopVoice, voiceStatus } from './voice';

let jaVoice: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  if (jaVoice !== undefined) return jaVoice;
  const voices = globalThis.speechSynthesis?.getVoices() ?? [];
  jaVoice = voices.find((v) => v.lang === 'ja-JP') ?? voices.find((v) => v.lang.startsWith('ja')) ?? null;
  if (voices.length === 0) jaVoice = undefined; // まだ読み込まれていない
  return jaVoice ?? null;
}

/** chibi-tts の準備を待つ長さ。これをすぎたら端末の音声で読む（はじめての読みこみは、回線しだいで数秒かかる） */
const WAIT_MS = 15_000;
let waiting = 0;

function stopWaiting() {
  window.clearInterval(waiting);
  waiting = 0;
}

/**
 * 話す。声は chibi-tts（`voice.ts`。端末の中で合成）。
 * 端末の音声合成にはアクセントを指定できず、ひらがなの文では高低をまちがえやすい。
 * そのため準備中は待ち（待つのは、いちばん新しい文だけ）、chibi-tts が使えないときだけ端末の音声で読む。
 */
export function speak(text: string) {
  stopWaiting();
  if (!useSettings.getState().speech) return;
  globalThis.speechSynthesis?.cancel();
  const bySystem = () => speakSystem(text);
  if (speakVoice(text, bySystem)) return;
  stopVoice();
  const until = performance.now() + WAIT_MS;
  waiting = window.setInterval(() => {
    if (voiceStatus.state === 'failed' || performance.now() > until) {
      stopWaiting();
      bySystem();
    } else if (speakVoice(text, bySystem)) stopWaiting();
  }, 80);
}

/** 読み上げを止める */
export function stopSpeaking() {
  stopWaiting();
  stopVoice();
  globalThis.speechSynthesis?.cancel();
}

function speakSystem(text: string) {
  const synth = globalThis.speechSynthesis;
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(unmarked(voiceText(text)));
  u.lang = 'ja-JP';
  u.rate = 0.95;
  u.pitch = 1.15;
  // chibi-tts の 声と 同じく、ほかの 音に くらべて 大きすぎない ように
  u.volume = 0.8;
  const v = pickVoice();
  if (v) u.voice = v;
  synth.speak(u);
}
