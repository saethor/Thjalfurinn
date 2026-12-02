const pent = (cx, cy, r) => {
  const p = [];
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; p.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`); }
  return `<polygon class="ink nostroke" points="${p.join(' ')}"/>`;
};
const ball = (cx, cy, r) => `<circle class="w" cx="${cx}" cy="${cy}" r="${r}"/>${pent(cx, cy, r * 0.42)}`;

/* Face in local coordinates: origin between the eyes. */
function face(mood, { brows = true, nose = true, shine = true } = {}) {
  const eyesOpen = `<ellipse class="ink nostroke" cx="-18" cy="0" rx="9" ry="12"/><ellipse class="ink nostroke" cx="18" cy="0" rx="9" ry="12"/>` +
    (shine ? `<circle class="w nostroke" cx="-15" cy="-5" r="3.5"/><circle class="w nostroke" cx="21" cy="-5" r="3.5"/>` : '');
  const eyesHappy = `<path class="none" d="M-28 3 Q-18 -9 -8 3 M8 3 Q18 -9 28 3"/>`;
  const browsCalm = `<path class="none" d="M-32 -20 Q-19 -27 -7 -20 M7 -20 Q19 -27 32 -20"/>`;
  const browsPush = `<path class="none" d="M-32 -25 L-7 -15 M32 -25 L7 -15"/>`;
  const browsUp = `<path class="none" d="M-32 -24 Q-19 -32 -7 -25 M7 -25 Q19 -32 32 -24"/>`;
  const mouths = {
    smile: `<path class="none" d="M-18 24 Q0 38 18 24"/>`,
    explain: `<ellipse class="ink" cx="0" cy="30" rx="8" ry="9"/>`,
    push: `<path class="ink" d="M-17 23 L17 23 Q15 41 0 41 Q-15 41 -17 23 Z"/>`,
    praise: `<path class="ink" d="M-22 21 Q0 50 22 21 Z"/>`,
  };
  const set = {
    idle: [eyesOpen, browsCalm, mouths.smile],
    explain: [eyesOpen, browsUp, mouths.explain],
    push: [eyesOpen, browsPush, mouths.push],
    praise: [eyesHappy, browsUp, mouths.praise],
  }[mood];
  return set[0] + (brows ? set[1] : '') + (nose ? `<ellipse class="tint thin" cx="0" cy="13" rx="6" ry="5"/>` : '') + set[2];
}

/* The floppy hat, shared by all three: a cobalt cone, a deep-cobalt band, a football tip. */
function hat({ dx = 0, dy = 0, band = true, anim = false }) {
  /* drawn for Húfa's head; other heads shift it. The right side slopes up to a fold, and the tip flops over it. */
  const cone = `<path class="hat" d="M60 118 Q58 64 96 36 Q122 16 152 18 Q190 22 204 54 Q184 44 158 50 Q166 86 180 118 Z"/>`;
  const b = band ? `<path class="band" d="M54 108 Q120 92 186 108 L188 126 Q120 112 52 126 Z"/>` : '';
  return `<g transform="translate(${dx} ${dy})"><g class="${anim ? 'bob' : ''}">${cone}${ball(206, 62, 13)}</g>${b}</g>`;
}

const STEINI = {
  /* 1 · Húfa: a classic cartoon bust */
  1: {
    name: 'Húfa', head: '6 -4 228 206', bust: '4 -4 232 258',
    draw: (mood, { body = true, anim = false } = {}) => `
      ${body ? `
      <path class="hat" d="M34 254 Q38 208 90 196 L150 196 Q202 208 206 254 Z"/>
      <path class="w" d="M102 196 L120 220 L138 196 Z"/>
      <path class="w" d="M104 176 L104 198 Q120 206 136 198 L136 176 Z"/>
      <path class="cord" d="M104 204 Q120 230 136 204"/>
      <rect class="w thin" x="108" y="222" width="25" height="14" rx="7"/>` : ''}
      <path class="w" d="M72 124 Q44 110 20 94 Q32 128 72 156 Z"/>
      <path class="w" d="M168 124 Q196 110 220 94 Q208 128 168 156 Z"/>
      <path class="none thin" d="M60 128 Q46 118 36 109 M180 128 Q194 118 204 109"/>
      <path class="w" d="M66 132 Q64 194 120 196 Q176 194 174 132 Q172 92 120 90 Q68 92 66 132 Z"/>
      ${hat({ anim })}
      <g transform="translate(120 148)">${face(mood)}</g>`,
  },
  /* 2 · Steinn: an elf who is a small round stone */
  2: {
    name: 'Steinn', head: '10 -4 220 220', bust: '6 -4 228 262',
    draw: (mood, { body = true, anim = false } = {}) => `
      ${body ? `
      <ellipse class="ink nostroke" cx="94" cy="240" rx="20" ry="10"/><ellipse class="ink nostroke" cx="150" cy="240" rx="20" ry="10"/>
      <path class="none" d="M64 176 Q44 182 38 200"/><path class="none" d="M190 164 Q212 150 216 128"/>` : ''}
      <path class="stone" d="M66 128 Q40 116 22 100 Q36 134 66 152 Z"/>
      <path class="stone" d="M182 128 Q208 116 226 100 Q212 134 182 152 Z"/>
      <path class="stone" d="M60 ${body ? 234 : 210} Q30 ${body ? 170 : 160} 58 120 Q84 80 126 80 Q182 82 194 140 Q206 ${body ? 206 : 180} 178 ${body ? 232 : 210} Q122 ${body ? 252 : 222} 60 ${body ? 234 : 210} Z"/>
      <g class="nostroke"><circle cx="80" cy="190" r="4" fill="var(--stone-dot)"/><circle cx="170" cy="196" r="5" fill="var(--stone-dot)"/><circle cx="152" cy="218" r="3.5" fill="var(--stone-dot)"/><circle cx="98" cy="214" r="3" fill="var(--stone-dot)"/></g>
      ${hat({ dx: 6, dy: -8, anim })}
      <g transform="translate(128 146) scale(.92)">${face(mood)}</g>`,
  },
  /* 3 · Form: built from a few flat shapes */
  3: {
    name: 'Form', head: '8 -6 224 222', bust: '8 -6 224 222',
    draw: (mood, { anim = false } = {}) => `
      <path class="w" d="M72 140 L22 108 L74 172 Z"/><path class="w" d="M168 140 L218 108 L166 172 Z"/>
      <circle class="w" cx="120" cy="152" r="58"/>
      <g class="${anim ? 'bob' : ''}"><path class="hat" d="M62 132 L116 30 Q150 8 184 36 L174 50 Q154 34 136 44 L178 132 Z"/>${ball(186, 42, 13)}</g>
      <rect class="band" x="54" y="120" width="132" height="18" rx="9"/>
      <g transform="translate(120 162)">${face(mood, { brows: false, nose: false, shine: false })}</g>`,
  },
};

const svg = (vb, inner, label) => `<svg viewBox="${vb}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><g class="ct">${inner}</g></svg>`;
function iconSvg(k) {
  const s = STEINI[k];
  const inner = s.draw('idle', { body: false });
  const [x, y, w, h] = s.head.split(' ').map(Number);
  const pad = 22;
  return `<svg viewBox="${x - pad} ${y - pad} ${w + pad * 2} ${h + pad * 2}" aria-hidden="true"><g class="ct cut">${inner}</g><g class="ct">${inner}</g></svg>`;
}
