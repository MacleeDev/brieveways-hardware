// Flat vector illustrations for demo product imagery (200×200 drawing space).
// Palette matches the brand: charcoal, steel greys, construction orange.

const C = {
  ink: "#1d2024",
  char: "#2b2f35",
  steel: "#7d848e",
  steelL: "#aeb4bc",
  light: "#d9dde2",
  white: "#ffffff",
  or: "#f26b1d",
  orD: "#c4500f",
  orL: "#ff9a5c",
  wood: "#c48a4f",
  woodD: "#9a6534",
  green: "#3a8f5f",
  blue: "#3b82c4",
  sand: "#d7b98a",
  sandD: "#b8955f",
  brass: "#d4a72c",
};

const sh = (cx = 100, cy = 172, rx = 70) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="8" fill="#000" opacity=".12"/>`;

export const ART: Record<string, string> = {
  cement: `${sh()}<path d="M48 60 Q100 44 152 60 L160 160 Q100 176 40 160 Z" fill="${C.light}" stroke="${C.steel}" stroke-width="2"/>
    <path d="M48 60 Q100 44 152 60 L150 74 Q100 60 50 74 Z" fill="${C.steelL}"/>
    <rect x="62" y="92" width="76" height="40" rx="4" fill="${C.or}"/><text x="100" y="112" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="13" fill="#fff">CEMENT</text>
    <text x="100" y="126" text-anchor="middle" font-family="Arial" font-weight="700" font-size="9" fill="#fff">50 KG</text>
    <path d="M58 150 Q100 160 142 150" stroke="${C.steel}" stroke-width="2" fill="none"/>`,
  sand: `${sh(100, 166, 80)}<path d="M22 164 Q60 70 100 64 Q140 70 178 164 Z" fill="${C.sand}"/><path d="M60 120 Q100 96 140 120" stroke="${C.sandD}" stroke-width="3" fill="none"/>
    <circle cx="80" cy="140" r="3" fill="${C.sandD}"/><circle cx="120" cy="132" r="3" fill="${C.sandD}"/><circle cx="104" cy="150" r="3" fill="${C.sandD}"/><circle cx="92" cy="96" r="2.5" fill="${C.sandD}"/>`,
  block: `${sh()}<path d="M40 90 L130 70 L170 90 L80 112 Z" fill="${C.light}"/><path d="M40 90 L80 112 L80 162 L40 140 Z" fill="${C.steelL}"/><path d="M80 112 L170 90 L170 140 L80 162 Z" fill="${C.steel}"/>
    <path d="M78 88 L104 82 L116 89 L90 95 Z M116 79 L142 73 L154 80 L128 86 Z" fill="${C.char}"/>`,
  tub: `${sh()}<path d="M52 64 L148 64 L140 160 L60 160 Z" fill="${C.white}" stroke="${C.steelL}" stroke-width="3"/><rect x="46" y="56" width="108" height="14" rx="4" fill="${C.char}"/>
    <rect x="62" y="92" width="76" height="44" rx="4" fill="${C.or}"/><path d="M70 104 h60 M70 114 h44 M70 124 h52" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  "sheet-box": `${sh(100, 166, 80)}<g transform="skewY(-10) translate(0 30)">${Array.from({ length: 6 }, (_, i) => `<path d="M${30 + i * 24} 70 h12 v80 h-12 Z" fill="${C.or}"/><path d="M${42 + i * 24} 64 h12 v80 h-12 Z" fill="${C.orD}"/>`).join("")}</g>`,
  "sheet-corrugated": `${sh(100, 166, 80)}<g transform="skewY(-10) translate(0 30)"><path d="M28 70 ${Array.from({ length: 9 }, (_, i) => `q8 -10 16 0`).join(" ")} v80 ${Array.from({ length: 9 }, () => `q-8 -10 -16 0`).join(" ")} Z" fill="${C.steelL}" stroke="${C.steel}" stroke-width="2"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${36 + i * 16} 66 v80" stroke="${C.white}" stroke-width="2" opacity=".6"/>`).join("")}</g>`,
  "sheet-tile": `${sh(100, 166, 80)}<g transform="skewY(-10) translate(0 30)"><rect x="28" y="62" width="144" height="90" fill="#7a2b1c"/>${Array.from({ length: 4 }, (_, r) => Array.from({ length: 6 }, (_, i) => `<path d="M${28 + i * 24} ${62 + r * 22} q12 20 24 0" fill="#9c3a25" stroke="#5e1f13" stroke-width="2"/>`).join("")).join("")}</g>`,
  ridge: `${sh()}<path d="M30 130 L100 70 L170 130 L160 140 L100 88 L40 140 Z" fill="${C.or}" stroke="${C.orD}" stroke-width="3"/>`,
  nails: `${sh()}${Array.from({ length: 7 }, (_, i) => `<g transform="rotate(${-30 + i * 10} 100 160)"><rect x="98" y="50" width="4" height="100" fill="${C.steel}"/><rect x="90" y="46" width="20" height="6" rx="2" fill="${C.char}"/></g>`).join("")}`,
  "sheet-poly": `${sh(100, 166, 80)}<g transform="skewY(-10) translate(0 30)"><path d="M28 70 ${Array.from({ length: 9 }, () => `q8 -10 16 0`).join(" ")} v80 ${Array.from({ length: 9 }, () => `q-8 -10 -16 0`).join(" ")} Z" fill="#cfe7f5" opacity=".85" stroke="#8fbcd6" stroke-width="2"/></g>
    <path d="M60 80 L90 150 M100 70 L128 140" stroke="#fff" stroke-width="5" opacity=".7"/>`,
  gutter: `${sh()}<path d="M20 90 L180 70 L180 96 Q180 116 160 118 L40 134 Q20 136 20 116 Z" fill="${C.white}" stroke="${C.steel}" stroke-width="3"/><path d="M20 90 L180 70" stroke="${C.steelL}" stroke-width="6"/>
    <rect x="140" y="112" width="18" height="50" fill="${C.white}" stroke="${C.steel}" stroke-width="3"/>`,
  roll: `${sh()}<rect x="50" y="60" width="100" height="100" rx="8" fill="${C.char}"/><ellipse cx="50" cy="110" rx="18" ry="50" fill="${C.ink}"/><ellipse cx="50" cy="110" rx="8" ry="22" fill="${C.steel}"/>
    <path d="M150 60 L176 66 L176 166 L150 160" fill="${C.char}"/><rect x="80" y="100" width="50" height="20" fill="${C.or}"/>`,
  "roll-small": `${sh()}<circle cx="100" cy="110" r="52" fill="${C.white}" stroke="${C.steelL}" stroke-width="4"/><circle cx="100" cy="110" r="22" fill="${C.light}" stroke="${C.steel}" stroke-width="3"/>
    <path d="M150 116 L186 150" stroke="${C.white}" stroke-width="14"/>`,
  "pipe-green": `${sh(100, 168, 80)}${[0, 1, 2].map((i) => `<g transform="translate(0 ${i * 26})"><rect x="26" y="70" width="140" height="20" rx="4" fill="${C.green}"/><ellipse cx="166" cy="80" rx="6" ry="10" fill="#246b44"/><ellipse cx="166" cy="80" rx="3" ry="6" fill="#163"/></g>`).join("")}`,
  pipe: `${sh(100, 168, 80)}${[0, 1, 2].map((i) => `<g transform="translate(0 ${i * 26})"><rect x="26" y="70" width="140" height="20" rx="4" fill="#e9ecef" stroke="${C.steelL}" stroke-width="2"/><ellipse cx="166" cy="80" rx="6" ry="10" fill="${C.steelL}"/><ellipse cx="166" cy="80" rx="3" ry="6" fill="${C.steel}"/><rect x="40" y="76" width="60" height="4" fill="${C.or}" opacity=".7"/></g>`).join("")}`,
  tap: `${sh()}<rect x="40" y="84" width="40" height="26" rx="4" fill="${C.steelL}"/><path d="M80 90 H128 Q150 90 150 112 V136" stroke="${C.steelL}" stroke-width="18" fill="none" stroke-linecap="round"/>
    <rect x="96" y="56" width="12" height="34" fill="${C.steel}"/><rect x="74" y="48" width="56" height="12" rx="6" fill="${C.char}"/><ellipse cx="150" cy="146" rx="6" ry="4" fill="${C.blue}"/>`,
  valve: `${sh()}<rect x="30" y="100" width="140" height="30" rx="6" fill="${C.brass}"/><rect x="76" y="70" width="48" height="60" rx="6" fill="#c2951f"/><rect x="96" y="44" width="8" height="30" fill="${C.steel}"/>
    <rect x="66" y="36" width="68" height="12" rx="6" fill="${C.or}"/>`,
  tank: `${sh(100, 170, 64)}<rect x="44" y="52" width="112" height="116" rx="22" fill="${C.char}"/><rect x="72" y="38" width="56" height="18" rx="5" fill="${C.ink}"/>
    ${[78, 100, 122, 144].map((y) => `<path d="M44 ${y} H156" stroke="${C.ink}" stroke-width="4"/>`).join("")}<rect x="60" y="88" width="40" height="10" rx="3" fill="${C.or}"/>`,
  toilet: `${sh()}<rect x="56" y="38" width="88" height="54" rx="8" fill="${C.white}" stroke="${C.light}" stroke-width="3"/><path d="M44 98 H156 Q156 140 118 146 L114 166 H86 L82 146 Q44 140 44 98 Z" fill="${C.white}" stroke="${C.light}" stroke-width="3"/>
    <ellipse cx="100" cy="100" rx="56" ry="8" fill="${C.light}"/><rect x="120" y="48" width="14" height="6" rx="3" fill="${C.steel}"/>`,
  can: `${sh()}<rect x="58" y="58" width="84" height="104" rx="8" fill="${C.steelL}"/><ellipse cx="100" cy="58" rx="42" ry="10" fill="${C.light}"/><ellipse cx="100" cy="58" rx="20" ry="5" fill="${C.steel}"/>
    <rect x="58" y="88" width="84" height="44" fill="${C.or}"/><path d="M70 104 h60 M70 116 h40" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  cable: `${sh()}<circle cx="100" cy="108" r="58" fill="none" stroke="${C.or}" stroke-width="18"/><circle cx="100" cy="108" r="36" fill="none" stroke="${C.orD}" stroke-width="14"/>
    <path d="M150 140 Q176 150 178 172" stroke="${C.or}" stroke-width="8" fill="none"/><circle cx="178" cy="174" r="4" fill="${C.brass}"/>`,
  socket: `${sh()}<rect x="30" y="56" width="140" height="100" rx="12" fill="${C.white}" stroke="${C.light}" stroke-width="4"/>
    ${[64, 118].map((x) => `<rect x="${x}" y="88" width="6" height="16" fill="${C.char}"/><rect x="${x - 14}" y="112" width="16" height="6" fill="${C.char}"/><rect x="${x + 4}" y="112" width="16" height="6" fill="${C.char}"/><rect x="${x - 10}" y="68" width="26" height="12" rx="3" fill="${C.or}"/>`).join("")}`,
  switch: `${sh()}<rect x="50" y="46" width="100" height="110" rx="12" fill="${C.white}" stroke="${C.light}" stroke-width="4"/><rect x="78" y="70" width="44" height="62" rx="6" fill="${C.light}"/><rect x="82" y="74" width="36" height="28" rx="4" fill="${C.char}"/>`,
  bulb: `${sh(100, 174, 40)}<circle cx="100" cy="82" r="46" fill="#fff6d8" stroke="${C.light}" stroke-width="3"/><path d="M84 110 V126 H116 V110" fill="#fff6d8"/>
    <rect x="82" y="126" width="36" height="34" rx="4" fill="${C.steelL}"/>${[134, 142, 150].map((y) => `<path d="M82 ${y} H118" stroke="${C.steel}" stroke-width="2"/>`).join("")}
    <path d="M90 92 Q100 70 110 92" stroke="${C.or}" stroke-width="4" fill="none"/>`,
  "breaker-box": `${sh()}<rect x="30" y="50" width="140" height="110" rx="8" fill="${C.light}" stroke="${C.steelL}" stroke-width="3"/><rect x="42" y="80" width="116" height="40" fill="${C.char}"/>
    ${Array.from({ length: 8 }, (_, i) => `<rect x="${46 + i * 14}" y="86" width="10" height="28" rx="2" fill="${i === 0 ? C.or : C.white}"/>`).join("")}`,
  breaker: `${sh()}<rect x="70" y="40" width="60" height="124" rx="6" fill="${C.white}" stroke="${C.light}" stroke-width="3"/><rect x="88" y="82" width="24" height="34" rx="3" fill="${C.char}"/><rect x="92" y="86" width="16" height="14" fill="${C.or}"/>
    <text x="100" y="140" text-anchor="middle" font-family="Arial" font-weight="700" font-size="14" fill="${C.char}">C20</text>`,
  extension: `${sh()}<rect x="24" y="96" width="140" height="40" rx="10" fill="${C.white}" stroke="${C.light}" stroke-width="3"/>${[0, 1, 2, 3].map((i) => `<circle cx="${46 + i * 32}" cy="116" r="10" fill="${C.light}"/><rect x="${43 + i * 32}" y="110" width="6" height="12" fill="${C.char}"/>`).join("")}
    <path d="M164 116 Q190 116 186 80 Q182 50 150 56" stroke="${C.char}" stroke-width="5" fill="none"/>`,
  "drill-cordless": `${sh()}<path d="M44 66 H130 Q144 66 144 80 V92 Q144 104 130 104 H96 L92 132 H70 L74 104 H44 Z" fill="${C.or}"/><rect x="144" y="76" width="22" height="16" fill="${C.char}"/><rect x="166" y="81" width="20" height="6" fill="${C.steelL}"/>
    <rect x="56" y="132" width="52" height="28" rx="4" fill="${C.char}"/><rect x="62" y="138" width="40" height="5" fill="${C.or}"/><rect x="88" y="108" width="6" height="12" fill="${C.char}"/>`,
  drill: `${sh()}<path d="M34 70 H128 Q140 70 140 82 V96 Q140 108 128 108 H98 L92 150 H66 L74 108 H34 Z" fill="${C.char}"/><path d="M34 70 H128 Q140 70 140 82 V86 H34 Z" fill="${C.or}"/>
    <rect x="140" y="80" width="22" height="20" fill="${C.steel}"/><rect x="162" y="86" width="26" height="6" fill="${C.steelL}"/><path d="M80 150 Q70 166 56 168" stroke="${C.ink}" stroke-width="5" fill="none"/>`,
  grinder: `${sh()}<rect x="30" y="90" width="110" height="34" rx="16" fill="${C.char}"/><rect x="30" y="90" width="60" height="34" rx="16" fill="${C.or}"/><rect x="130" y="84" width="26" height="46" rx="6" fill="${C.steel}"/>
    <ellipse cx="160" cy="138" rx="30" ry="8" fill="${C.steelL}"/><path d="M146 60 Q170 60 170 100" stroke="${C.char}" stroke-width="10" fill="none"/>`,
  saw: `${sh()}<circle cx="104" cy="118" r="44" fill="${C.steelL}" stroke="${C.steel}" stroke-width="3"/><circle cx="104" cy="118" r="8" fill="${C.char}"/>
    <path d="M40 112 H170 V132 H40 Z" fill="${C.char}" opacity=".9"/><path d="M60 70 Q104 40 150 76 L150 112 L60 112 Z" fill="${C.or}"/><path d="M78 60 Q96 40 120 50" stroke="${C.char}" stroke-width="10" fill="none"/>`,
  jigsaw: `${sh()}<path d="M40 70 Q40 50 70 50 H140 Q160 50 160 70 V110 H40 Z" fill="${C.or}"/><path d="M70 64 H130" stroke="${C.char}" stroke-width="12" stroke-linecap="round"/><rect x="36" y="110" width="128" height="10" fill="${C.steel}"/><rect x="96" y="120" width="6" height="40" fill="${C.steelL}"/>`,
  hammer: `${sh()}<g transform="rotate(-30 100 100)"><rect x="94" y="70" width="14" height="100" rx="6" fill="${C.or}"/><rect x="94" y="130" width="14" height="40" rx="6" fill="${C.char}"/>
    <path d="M56 50 H132 V74 H56 Q44 62 56 50 Z" fill="${C.steel}"/><path d="M132 50 Q156 50 162 70 L150 70 Q146 62 132 62 Z" fill="${C.steel}"/></g>`,
  wheelbarrow: `${sh(100, 174, 76)}<path d="M30 70 H150 L130 120 H56 Z" fill="${C.or}"/><path d="M30 70 H150 L146 80 H34 Z" fill="${C.orD}"/><circle cx="148" cy="146" r="22" fill="${C.char}"/><circle cx="148" cy="146" r="8" fill="${C.steel}"/>
    <path d="M60 120 L54 166 M100 120 L148 146 M34 76 L12 70" stroke="${C.char}" stroke-width="6" stroke-linecap="round"/>`,
  tape: `${sh()}<rect x="44" y="56" width="104" height="100" rx="26" fill="${C.or}"/><circle cx="96" cy="106" r="26" fill="${C.char}"/><circle cx="96" cy="106" r="10" fill="${C.steel}"/>
    <rect x="148" y="134" width="40" height="14" fill="#f4d03f"/><path d="M152 134 v6 M160 134 v8 M168 134 v6 M176 134 v8" stroke="${C.char}" stroke-width="2"/>`,
  level: `${sh(100, 150, 86)}<rect x="14" y="92" width="172" height="40" rx="6" fill="${C.or}"/><rect x="84" y="102" width="32" height="20" rx="10" fill="#d8f5b0" stroke="${C.char}" stroke-width="2"/><circle cx="100" cy="112" r="5" fill="#fff"/>
    <rect x="28" y="104" width="20" height="16" rx="8" fill="${C.char}"/><rect x="152" y="104" width="20" height="16" rx="8" fill="${C.char}"/>`,
  spanner: `${sh()}<g transform="rotate(-35 100 100)"><rect x="40" y="92" width="110" height="18" rx="8" fill="${C.steelL}"/><path d="M150 82 Q178 80 182 101 Q178 122 150 120 Z" fill="${C.steelL}"/><rect x="162" y="94" width="22" height="14" fill="#f4f5f7"/>
    <rect x="44" y="94" width="60" height="14" rx="6" fill="${C.or}"/></g>`,
  screwdriver: `${sh()}${[-14, 0, 14].map((a, i) => `<g transform="rotate(${a - 45} 100 110)"><rect x="40" y="${100 + i * 4}" width="56" height="18" rx="8" fill="${i === 1 ? C.char : C.or}"/><rect x="96" y="${106 + i * 4}" width="70" height="6" fill="${C.steelL}"/></g>`).join("")}`,
  hacksaw: `${sh()}<path d="M40 70 H160 V130" stroke="${C.steel}" stroke-width="8" fill="none"/><path d="M40 70 V130" stroke="${C.steel}" stroke-width="8"/><path d="M40 126 H160" stroke="${C.steelL}" stroke-width="5"/>
    <path d="M24 120 Q20 150 44 160 L58 160 L56 126 Z" fill="${C.or}"/>`,
  shovel: `${sh()}<g transform="rotate(-25 100 100)"><rect x="96" y="20" width="8" height="110" fill="${C.wood}"/><rect x="86" y="14" width="28" height="10" rx="4" fill="${C.char}"/><path d="M74 120 H126 L122 160 Q100 186 78 160 Z" fill="${C.steel}"/></g>`,
  trowel: `${sh()}<path d="M40 140 L130 60 L156 86 Z" fill="${C.steelL}" stroke="${C.steel}" stroke-width="2"/><path d="M130 60 L150 40" stroke="${C.steel}" stroke-width="5"/><rect x="146" y="22" width="16" height="34" rx="7" transform="rotate(45 154 39)" fill="${C.wood}"/>`,
  pliers: `${sh()}<path d="M100 96 L60 160" stroke="${C.or}" stroke-width="16" stroke-linecap="round"/><path d="M100 96 L140 160" stroke="${C.char}" stroke-width="16" stroke-linecap="round"/>
    <path d="M100 96 L86 40 Q100 30 104 44 Z M100 96 L114 40 Q100 30 96 44 Z" fill="${C.steel}"/><circle cx="100" cy="96" r="8" fill="${C.steelL}"/>`,
  "paint-bucket": `${sh()}<path d="M50 62 H150 L142 162 H58 Z" fill="${C.white}" stroke="${C.light}" stroke-width="3"/><ellipse cx="100" cy="62" rx="50" ry="10" fill="${C.light}"/>
    <path d="M50 62 Q50 20 100 22 Q150 20 150 62" stroke="${C.char}" stroke-width="4" fill="none"/><path d="M54 92 H146 L144 128 H56 Z" fill="${C.or}"/><path d="M62 62 Q76 82 92 64" fill="${C.or}"/>`,
  brush: `${sh()}<g transform="rotate(-30 100 100)"><rect x="92" y="20" width="16" height="70" rx="7" fill="${C.wood}"/><rect x="80" y="88" width="40" height="22" fill="${C.steelL}"/><path d="M78 110 H122 L120 160 H80 Z" fill="${C.char}"/><path d="M80 146 H120 V160 H80Z" fill="${C.or}"/></g>`,
  roller: `${sh()}<rect x="40" y="50" width="110" height="36" rx="16" fill="${C.or}"/><path d="M150 68 H170 V104 H102 V128" stroke="${C.steel}" stroke-width="6" fill="none"/><rect x="94" y="124" width="16" height="44" rx="7" fill="${C.char}"/>`,
  rebar: `${sh(100, 168, 84)}${[0, 1, 2, 3].map((i) => `<g transform="translate(0 ${i * 18})"><rect x="14" y="78" width="172" height="10" rx="5" fill="#6b5a4c"/>${Array.from({ length: 16 }, (_, j) => `<path d="M${22 + j * 10} 78 l4 10" stroke="#4a3d33" stroke-width="2"/>`).join("")}</g>`).join("")}`,
  mesh: `${sh(100, 170, 80)}<g transform="skewX(-15) translate(20 0)">${Array.from({ length: 7 }, (_, i) => `<path d="M${30 + i * 22} 50 V160" stroke="#6b5a4c" stroke-width="4"/>`).join("")}${Array.from({ length: 6 }, (_, i) => `<path d="M24 ${56 + i * 20} H170" stroke="#6b5a4c" stroke-width="4"/>`).join("")}</g>`,
  coil: `${sh()}${[56, 46, 36, 26].map((r, i) => `<ellipse cx="100" cy="110" rx="${r}" ry="${r * 0.9}" fill="none" stroke="${i % 2 ? C.steel : C.steelL}" stroke-width="9"/>`).join("")}`,
  hollow: `${sh(100, 166, 80)}${[0, 1, 2].map((i) => `<g transform="translate(${i * 8} ${i * 24})"><path d="M20 70 L150 70 L164 60 L34 60 Z" fill="${C.steelL}"/><rect x="20" y="70" width="130" height="18" fill="${C.steel}"/><path d="M150 70 L164 60 V78 L150 88 Z" fill="${C.char}"/><rect x="152" y="70" width="8" height="10" fill="${C.ink}"/></g>`).join("")}`,
  fence: `${sh(100, 170, 84)}<rect x="20" y="40" width="10" height="130" fill="${C.char}"/><rect x="170" y="40" width="10" height="130" fill="${C.char}"/>
    <g stroke="${C.steelL}" stroke-width="3">${Array.from({ length: 10 }, (_, i) => `<path d="M${30 + i * 16} 48 l16 16 l-16 16 l16 16 l-16 16 l16 16 l-16 16"/>`).join("")}</g>`,
  timber: `${sh(100, 168, 84)}${[0, 1, 2].map((i) => `<g transform="translate(${i * 6} ${i * 26})"><path d="M18 66 L160 66 L176 56 L34 56 Z" fill="#d9a56d"/><rect x="18" y="66" width="142" height="22" fill="${C.wood}"/><path d="M160 66 L176 56 V78 L160 88 Z" fill="${C.woodD}"/><path d="M30 74 Q80 70 140 78" stroke="${C.woodD}" stroke-width="2" fill="none"/></g>`).join("")}`,
  board: `${sh(100, 170, 80)}<path d="M40 50 L170 36 L170 150 L40 164 Z" fill="#d9a56d"/><path d="M40 50 L170 36 L178 42 L48 56 Z" fill="#e8bf8c"/><path d="M170 36 L178 42 L178 156 L170 150 Z" fill="${C.woodD}"/>
    <path d="M60 80 Q100 70 150 76 M60 110 Q110 100 150 108 M60 136 Q90 130 150 134" stroke="${C.wood}" stroke-width="3" fill="none"/>`,
  screws: `${sh()}${[-20, 0, 20].map((a, i) => `<g transform="rotate(${a} 100 160)"><path d="M${96} 60 h8 v86 l-4 12 l-4 -12 Z" fill="${C.steelL}"/>${Array.from({ length: 10 }, (_, j) => `<path d="M95 ${70 + j * 8} l10 -4" stroke="${C.steel}" stroke-width="2"/>`).join("")}<ellipse cx="100" cy="58" rx="14" ry="5" fill="${i === 1 ? C.or : C.steel}"/></g>`).join("")}`,
  bolt: `${sh()}<path d="M72 46 L128 46 L140 66 L128 86 L72 86 L60 66 Z" fill="${C.steel}"/><rect x="88" y="86" width="24" height="76" fill="${C.steelL}"/>${Array.from({ length: 8 }, (_, j) => `<path d="M88 ${94 + j * 8} l24 -4" stroke="${C.steel}" stroke-width="2"/>`).join("")}
    <path d="M74 120 L126 120 L134 132 L126 144 L74 144 L66 132 Z" fill="${C.or}"/>`,
  padlock: `${sh()}<path d="M70 90 V64 Q70 34 100 34 Q130 34 130 64 V90" stroke="${C.steelL}" stroke-width="12" fill="none"/><rect x="52" y="86" width="96" height="80" rx="12" fill="${C.brass}"/><circle cx="100" cy="118" r="9" fill="${C.char}"/><rect x="96" y="122" width="8" height="22" fill="${C.char}"/>`,
  hinge: `${sh()}<rect x="40" y="50" width="58" height="110" rx="4" fill="${C.steelL}"/><rect x="102" y="50" width="58" height="110" rx="4" fill="${C.steel}"/><rect x="94" y="46" width="12" height="118" rx="6" fill="${C.char}"/>
    ${[70, 105, 140].map((y) => `<circle cx="69" cy="${y}" r="6" fill="${C.light}"/><circle cx="131" cy="${y}" r="6" fill="${C.steelL}"/>`).join("")}`,
  box: `${sh()}<path d="M40 80 L100 56 L160 80 L100 104 Z" fill="${C.orL}"/><path d="M40 80 L100 104 V164 L40 140 Z" fill="${C.or}"/><path d="M160 80 L100 104 V164 L160 140 Z" fill="${C.orD}"/>`,
  // category-only icons
  roofing: "", pipe2: "", paint: "", steel: "", fastener: "",
};

ART.roofing = `${sh(100, 170, 84)}<path d="M20 110 L100 44 L180 110 Z" fill="${C.or}"/><path d="M20 110 L100 44 L180 110" stroke="${C.orD}" stroke-width="6" fill="none"/><rect x="44" y="110" width="112" height="56" fill="${C.light}"/><rect x="88" y="126" width="24" height="40" fill="${C.char}"/>`;
ART.paint = ART["paint-bucket"];
ART.steel = ART.rebar;
ART.fastener = ART.bolt;

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ESC[c]);

function wrap(text: string, max: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max) {
      lines.push(cur.trim());
      cur = w;
    } else cur += " " + w;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}

const grid = (stroke: string) =>
  `<defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="${stroke}" stroke-width="1"/></pattern></defs>`;

/** Main product image: illustration on warm light background. */
export function productImage(art: string): string {
  const body = ART[art] || ART.box;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">${grid("#e7e3dc")}
<rect width="800" height="800" fill="#f4f2ee"/><rect width="800" height="800" fill="url(#g)"/>
<circle cx="400" cy="420" r="290" fill="#fff" opacity=".9"/>
<g transform="translate(100 110) scale(3)">${body}</g></svg>`;
}

/** Alternate angle: dark, zoomed. */
export function productImageAlt(art: string): string {
  const body = ART[art] || ART.box;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">${grid("#2c3036")}
<rect width="800" height="800" fill="#1d2024"/><rect width="800" height="800" fill="url(#g)"/>
<rect x="0" y="700" width="800" height="100" fill="#f26b1d" opacity=".95"/>
<g transform="translate(400 400) rotate(-8) scale(3.6) translate(-100 -105)">${body}</g></svg>`;
}

/** Spec card image: name + key specs. */
export function productSpecImage(name: string, specs: Record<string, string>, art: string): string {
  const body = ART[art] || ART.box;
  const lines = wrap(name, 26).slice(0, 3);
  const specRows = Object.entries(specs).slice(0, 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
<rect width="800" height="800" fill="#ffffff"/><rect width="800" height="14" fill="#f26b1d"/>
<g transform="translate(470 40) scale(1.5)">${body}</g>
<text x="60" y="110" font-family="Arial,Helvetica,sans-serif" font-size="22" font-weight="700" fill="#f26b1d" letter-spacing="3">SPECIFICATIONS</text>
${lines.map((l, i) => `<text x="60" y="${170 + i * 44}" font-family="Arial,Helvetica,sans-serif" font-size="36" font-weight="800" fill="#1d2024">${esc(l)}</text>`).join("")}
${specRows
  .map(
    ([k, v], i) =>
      `<rect x="60" y="${400 + i * 78}" width="680" height="64" rx="10" fill="${i % 2 ? "#ffffff" : "#f4f2ee"}"/>
<text x="84" y="${440 + i * 78}" font-family="Arial,Helvetica,sans-serif" font-size="24" fill="#6b7280">${esc(k)}</text>
<text x="716" y="${440 + i * 78}" text-anchor="end" font-family="Arial,Helvetica,sans-serif" font-size="24" font-weight="700" fill="#1d2024">${esc(v.slice(0, 32))}</text>`,
  )
  .join("")}
<text x="60" y="770" font-family="Arial,Helvetica,sans-serif" font-size="18" fill="#9ca3af">BRIEVEWAYS HARDWARE · Illustration</text></svg>`;
}

export function categoryImage(icon: string): string {
  const body = ART[icon] || ART.box;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450" width="600" height="450">${grid("#2c3036")}
<rect width="600" height="450" fill="#23262b"/><rect width="600" height="450" fill="url(#g)"/>
<circle cx="300" cy="225" r="170" fill="#2f3339"/>
<g transform="translate(300 230) scale(2) translate(-100 -110)">${body}</g></svg>`;
}
