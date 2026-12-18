const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const n10 = (x) => clamp((Number(x) || 0) / 10);

const WEIGHTS = {
  face: 20, sharpness: 8, lighting: 8, expression: 15, composition: 15, background: 10, solo: 10, authenticity: 10,
};

const TIPS = {
  face: "Make your face large and unobstructed: shoulders-up or half-body, nothing covering it.",
  sharpness: "Photo looks blurry. Tap to focus on your face, hold still, or ask a friend to take it.",
  lighting: "Lighting is off. Stand facing a window or shoot in soft daylight; avoid harsh backlight.",
  expression: "Show a relaxed, natural smile and look toward the camera.",
  composition: "Improve framing: 4:5 portrait, face in the upper third, nothing cut off.",
  background: "Background is distracting. Move to a plain or tidy place.",
  solo: "Use a solo photo with your eyes visible, with no sunglasses and no group shot.",
  authenticity: "Use a recent, natural photo with minimal filters.",
};

export function score(m, v) {
  const f = {};
  const notes = [];

  // --- Cross-check: trust measurements over the model when they disagree ---
  const measuredSharp = clamp((m.blur - 30) / 170);
  const modelSharp = n10(v.perceivedSharpness);
  if (Math.abs(measuredSharp - modelSharp) > 0.4)
    notes.push("Sharpness: AI view and measured value disagreed; used the measured value.");
  f.sharpness = measuredSharp;

  const b = m.brightness;
  const bScore = b >= 80 && b <= 175 ? 1 : b < 80 ? clamp(b / 80) : clamp((255 - b) / 80);
  const cScore = clamp(m.contrast / 45);
  const measuredLight = 0.7 * bScore + 0.3 * cScore;
  if (Math.abs(measuredLight - n10(v.perceivedLighting)) > 0.4)
    notes.push("Lighting: AI view and measured value disagreed; blended both.");
  f.lighting = 0.6 * measuredLight + 0.4 * n10(v.perceivedLighting);

  // --- Vision-derived factors ---
  f.face = v.faceCount === 0 ? 0 : n10(v.faceVisibility);
  f.expression = 0.5 * n10(v.expression) + 0.5 * n10(v.eyeContact);
  const aspectOk = clamp(1 - Math.abs(m.aspect - 0.8) / 0.5); // 4:5 ideal
  f.composition = 0.8 * n10(v.composition) + 0.2 * aspectOk;
  f.background = n10(v.backgroundCleanliness);
  f.solo = (v.groupPhoto ? 0.3 : 1) * (v.sunglasses ? 0.2 : 1) * (v.faceCovered ? 0.2 : 1);
  f.authenticity = v.heavilyFiltered ? Math.min(0.4, n10(v.authenticity)) : n10(v.authenticity);

  // --- Weighted sum ---
  let total = 0;
  for (const k in WEIGHTS) total += WEIGHTS[k] * f[k];
  let rating = total / 10; // out of 10

  // --- Hard caps ---
  if (v.faceCount === 0) rating = Math.min(rating, 2);
  if (v.sunglasses) rating = Math.min(rating, 5);
  if (v.groupPhoto) rating = Math.min(rating, 6);
  rating = Math.round(rating * 10) / 10;

  const flags = v.safetyFlags || [];
  let verdict = rating >= 7.5 ? "Great, use this photo"
    : rating >= 5.5 ? "Usable, but improve it first"
    : "Don't use this photo";
  if (flags.length) verdict = "Not suitable (needs review)";

  // --- Improvement engine: biggest possible point gains first ---
  const gains = Object.keys(WEIGHTS)
    .map((k) => ({ k, gain: (WEIGHTS[k] * (1 - f[k])) / 10 }))
    .filter((g) => g.gain > 0.3)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 4);
  const improvements = gains.map((g) => ({
    factor: g.k, tip: TIPS[g.k], gain: Math.round(g.gain * 10) / 10,
  }));
  const potential = Math.min(10, Math.round((rating + gains.slice(0, 3).reduce((s, g) => s + g.gain, 0)) * 10) / 10);

  const breakdown = Object.keys(WEIGHTS).map((k) => ({
    factor: k, weight: WEIGHTS[k], score: Math.round(f[k] * 100),
  }));

  return { rating, verdict, breakdown, improvements, potential, notes,
           strengths: v.strengths || [], weaknesses: v.weaknesses || [], safetyFlags: flags };
}