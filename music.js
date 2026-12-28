"use strict";
// Both scores share the effects context. Decode only after a gesture, keep
// playback positions while fading between locations, and mute hidden tabs.
const score = { ready: false, tracks: {}, active: "", volume: -1 };
function musicChoice() {
  if (!$("realm").hidden && W.type === "boat") return "regatta";
  return $("realm").hidden ||
    [
      "watch",
      "flight",
      "cup",
      "hall",
      "voyage",
      "deep",
      "rival",
      "sanctum",
      "dungeon",
      "guild",
      "omen",
      "march",
      "fort",
      "raid",
      "assassin",
      "tower",
      "arena",
      "escort",
    ].includes(W.type)
    ? "charge"
    : "wander";
}
function mixScore() {
  if (!score.ready || !audioCtx) return;
  const volume =
    quietSession || document.hidden || game?.paused || window.fieldQuiet7 ? 0 : [0, 0.18, 0.4, 0.75][p.r?.music || 0];
  const active = volume ? musicChoice() : "";
  if (score.active === active && score.volume === volume) return;
  score.active = active;
  score.volume = volume;
  if (active && !score.tracks[active]) loadScore(active);
  for (const [name, t] of Object.entries(score.tracks)) {
    if (!t.gain) continue;
    const gain = t.gain.gain,
      now = audioCtx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(
      name === active ? volume : 0,
      now,
      volume ? 0.38 : 0.045,
    );
  }
}
async function loadScore(name) {
  const track = (score.tracks[name] = {});
  try {
    const response = await fetch(window.offlineTracks?.[name] || name + ".mp3");
    const buffer = await audioCtx.decodeAudioData(await response.arrayBuffer());
    const source = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    gain.gain.value = 0;
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(audioCtx.destination);
    track.gain = gain;
    track.source = source;
    source.start();
    score.volume = -1;
    mixScore();
  } catch {
    delete score.tracks[name];
    score.volume = -1;
    score.failed = true;
  }
}
function scoreGesture() {
  if (quietSession || !p.r?.music || !(window.AudioContext || window.webkitAudioContext))
    return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    score.ready = true;
    mixScore();
  } catch {}
}
function setMusic() {
  p.r.music = (p.r.music + 1) % 4;
  save();
  scoreGesture();
  mixScore();
  panel("settings");
}
window.addEventListener("click", scoreGesture);
window.addEventListener("keydown", scoreGesture);
document.addEventListener("visibilitychange", mixScore);
window.addEventListener("pagehide", () => {
  if (audioCtx?.state === "running") audioCtx.suspend().catch(() => {});
});
window.addEventListener("pageshow", () => {
  if (score.ready) scoreGesture();
});
