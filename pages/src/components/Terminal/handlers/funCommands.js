import { txt, html, art, escapeHtml } from './shared';
import { PROFILE } from '../data/profile';
import { SKILL_GROUPS } from '../data/skillsData';
import { EXPERIENCE_ITEMS } from '../data/experienceData';
import { renderFiglet } from '../data/figletFont';
import fun from '@assets/data/terminal/fun.json';

// Fill `{key}` placeholders in a JSON-sourced string with runtime values.
const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));

// Fixed colors (inline) — class t-green is remapped by the accent theme, so any
// command whose color is semantically meaningful sets it inline instead.
const GREEN = 'color:var(--t-fx-green)';
const RAINBOW = ['var(--t-fx-red)', 'var(--t-fx-orange)', 'var(--t-fx-yellow)', 'var(--t-fx-green)', 'var(--t-fx-cyan)', 'var(--t-fx-blue)', 'var(--t-fx-purple)'];

function rainbow(str, offset = 0) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    out += `<span style="color:${RAINBOW[(i + offset) % RAINBOW.length]}">${escapeHtml(str[i])}</span>`;
  }
  return out;
}

function topSkills(n) {
  return SKILL_GROUPS
    .flatMap((g) => g.skills)
    .slice(0, n)
    .map((s) => s.name);
}

// neofetch / screenfetch — ASCII logo + system card from real portfolio data.
export function cmdNeofetch() {
  const logo = [
    '#     #  #     #',
    '#     #   #   # ',
    '#     #    # #  ',
    '#######     #   ',
    '#     #    # #  ',
    '#     #   #   # ',
    '#     #  #     #',
  ];
  const exp = EXPERIENCE_ITEMS[0];
  const info = [
    ['', fun.neofetch.user],
    ['', fun.neofetch.separator],
    ...fun.neofetch.labels,
    ['Role', PROFILE.role],
    ['Education', PROFILE.education],
    ['Skills', topSkills(3).join(', ')],
    ['Latest', `${exp.title} @ ${exp.org}`],
    ['Contact', PROFILE.email],
  ];
  const logoW = Math.max(...logo.map((l) => l.length));
  const lines = Math.max(logo.length, info.length);
  const rows = [txt('')];
  for (let i = 0; i < lines; i++) {
    const left = `<span aria-hidden="true" style="${GREEN}">${escapeHtml((logo[i] || '').padEnd(logoW))}</span>`;
    let right = '';
    if (info[i]) {
      const [label, val] = info[i];
      right = label
        ? `<span class="t-blue">${escapeHtml(label)}</span><span class="t-dim">: </span>${escapeHtml(val)}`
        : `<span style="${GREEN}">${escapeHtml(val)}</span>`;
    }
    rows.push(html(`${left}   ${right}`));
  }
  const swatch = RAINBOW.concat('var(--t-fx-grey)')
    .map((c) => `<span style="background:${c};color:${c}">███</span>`)
    .join('');
  rows.push(html(`<span style="${GREEN}">${escapeHtml(''.padEnd(logoW))}</span>   ${swatch}`));
  rows.push(txt(''));
  return { output: rows };
}

// cowsay / cowthink — a cow with a speech (or thought) bubble.
export function cmdCowsay(args = [], name = 'cowsay') {
  const think = name === 'cowthink';
  const text = args && args.length ? args.join(' ') : (PROFILE.tagline || PROFILE.role);
  const border = '-'.repeat(text.length + 2);
  const cow = think
    ? [
      '       o   ^__^',
      '        o  (oo)\\_______',
      '           (__)\\       )\\/\\',
      '               ||----w |',
      '               ||     ||',
    ]
    : [
      '        \\   ^__^',
      '         \\  (oo)\\_______',
      '            (__)\\       )\\/\\',
      '                ||----w |',
      '                ||     ||',
    ];
  return {
    output: [
      txt(''),
      txt(' _' + border, 't-dim'),
      txt(`${think ? '(' : '<'} ${text} ${think ? ')' : '>'}`),
      txt(' -' + border, 't-dim'),
      ...cow.map((l) => txt(l, 't-dim')),
      txt(''),
    ],
  };
}

// figlet / banner / toilet — big ASCII text. toilet adds rainbow coloring.
export function cmdFiglet(args = [], name = 'figlet') {
  const text = args && args.length ? args.join(' ') : fun.figlet.defaultText;
  const rows = renderFiglet(text);
  const rowsHtml = rows.map((r, i) => (name === 'toilet'
    ? rainbow(r, i)
    : `<span style="${GREEN}">${escapeHtml(r)}</span>`));
  return { output: [txt(''), art(rowsHtml, `${name}: ${text}`), txt('')] };
}

// lolcat / rainbow — rainbow-gradient text.
export function cmdLolcat(args = []) {
  const text = args && args.length ? args.join(' ') : fun.lolcat.defaultText;
  return { output: [txt(''), html(rainbow(text)), txt('')] };
}

// fortune — a random adage; some interpolate real portfolio data.
export function cmdFortune() {
  const exp = EXPERIENCE_ITEMS[0];
  const vars = { expTitle: exp.title, expOrg: exp.org };
  const fortunes = fun.fortune.quotes.map((q) => fill(q, vars));
  const pick = fortunes[Math.floor(Math.random() * fortunes.length)];
  return { output: [txt(''), txt(pick, 't-green'), txt('')] };
}

// vim / vi / emacs / nano — the "how do I exit" joke.
export function cmdEditorTrap(name = 'vim') {
  return {
    output: [
      txt(''),
      txt(fill(fun.editorTrap.message, { name }), 't-green'),
      txt(fun.editorTrap.tips[name] || fun.editorTrap.tips.vim, 't-dim'),
      txt(fun.editorTrap.hint, 't-dim'),
      txt(''),
    ],
  };
}

// sl — the steam locomotive you get for fat-fingering ls.
export function cmdSl() {
  const train = [
    '      ====        ________                ___________',
    '  _D _|  |_______/        \\__I_I_____===__|_________|',
    '   |(_)---  |   H\\________/ |   |        =|___ ___|',
    '   /     |  |   H  |  |     |   |         ||_| |_||',
    '  |      |  |   H  |__--------------------| [___] |',
    '  | ________|___H__/__|_____/[][]~\\_______|       |',
    '  |/ |   |-----------I_____I [][] []  D   |=======|__',
  ];
  return {
    output: [txt(''), ...train.map((l) => txt(l, 't-dim')), txt(''),
      txt(fun.sl.caption, 't-dim'), txt('')],
  };
}

// matrix / cmatrix — one static frame of green digital rain.
export function cmdMatrix() {
  const cols = 48, rows = 12;
  const out = [txt('')];
  for (let r = 0; r < rows; r++) {
    let row = '';
    for (let c = 0; c < cols; c++) {
      const ch = Math.random() < 0.5 ? '0' : '1';
      const op = (Math.random() * 0.7 + 0.3).toFixed(2);
      row += `<span style="color:var(--t-fx-green);opacity:${op}">${ch}</span>`;
    }
    out.push(html(row));
  }
  out.push(txt(''));
  out.push(txt(fun.matrix.caption, 't-dim'));
  out.push(txt(''));
  return { output: out };
}

// weather / wttr — a canned, offline forecast card (no network).
export function cmdWeather() {
  const w = fun.weather;
  return {
    output: [
      txt(''),
      txt(w.title, 't-title'),
      txt(''),
      txt('     \\   /     ' + w.condition, 't-dim'),
      txt('      .-.      ' + w.temp, 't-dim'),
      txt('   ― (   ) ―   ' + w.wind, 't-dim'),
      txt('      `-’      ' + w.visibility, 't-dim'),
      txt('     /   \\     ' + w.precipitation, 't-dim'),
      txt(''),
      txt(w.note, 't-dim'),
      txt(''),
    ],
  };
}

// htop / top — a static process monitor with joke processes.
export function cmdHtop() {
  const bar = (pct, color) => {
    const n = Math.round(pct / 10);
    return `<span style="color:${color}">${'|'.repeat(n)}</span>${'.'.repeat(10 - n)} ${pct}%`;
  };
  const out = [txt('')];
  out.push(html(`CPU [${bar(fun.htop.bars.cpu, 'var(--t-fx-green)')}]`));
  out.push(html(`Mem [${bar(fun.htop.bars.mem, 'var(--t-fx-orange)')}]`));
  out.push(html(`Swp [${bar(fun.htop.bars.swp, 'var(--t-fx-blue)')}]`));
  out.push(txt(''));
  out.push(txt(fun.htop.header, 't-blue'));
  fun.htop.processes.forEach((p) => out.push(txt(`${p[0].padStart(5)} ${p[1].padEnd(9)} ${p[2].padStart(5)} ${p[3].padStart(5)}  ${p[4]}`, 't-dim')));
  out.push(txt(''));
  out.push(txt(fun.htop.note, 't-dim'));
  out.push(txt(''));
  return { output: out };
}

// please / thanks / thx — politeness. please re-dispatches via ctx.dispatch.
export function cmdPlease(ctx) {
  if (ctx.name === 'thanks' || ctx.name === 'thx') {
    return { output: [txt(''), txt(fun.please.welcome, 't-green'), txt('')] };
  }
  const rest = (ctx.args || []).join(' ').trim();
  if (!rest) {
    return { output: [txt(''), txt(fun.please.empty, 't-dim'), txt('')] };
  }
  const result = ctx.dispatch(rest) || {};
  return {
    ...result,
    output: [txt(''), txt(fun.please.prefix, 't-green'), ...(result.output || [])],
  };
}

// sandwich — xkcd 149. Also reached by the "make me a sandwich" phrase hook.
export function cmdSandwich(ctx) {
  const sudo = /\bsudo\b/.test((ctx.raw || '').toLowerCase());
  if (sudo) return { output: [txt(''), txt(fun.sandwich.ok, 't-green'), txt('')] };
  return {
    output: [
      txt(''),
      txt(fun.sandwich.deny, 't-error'),
      txt(fun.sandwich.hint, 't-dim'),
      txt(''),
    ],
  };
}

// telnet — the towel.blinkenlights.nl Star Wars ASCIImation easter egg.
export function cmdTelnet(args = []) {
  const host = args[0] || '';
  if (!host) return { output: [txt(''), txt('Usage: telnet host', 't-error'), txt('')] };
  if (/towel\.blinkenlights/.test(host)) {
    const vader = [
      '        .-.',
      '       |o,o|   I find your lack of',
      '       |)__)   commits disturbing.',
      '       -"-"-',
    ];
    return {
      output: [txt(''), txt(fill(fun.telnet.trying, { host }), 't-dim'), txt(fill(fun.telnet.connected, { host }), 't-dim'), txt(''),
        ...vader.map((l) => txt(l, 't-green')), txt(''), txt(fun.telnet.caption, 't-dim'), txt('')],
    };
  }
  return { output: [txt(''), txt(`telnet: could not resolve ${host}: Name or service not known`, 't-error'), txt('')] };
}

// aafire / fire — a static ASCII flame.
export function cmdAafire() {
  const flame = [
    ['        (', 'var(--t-fx-red)'],
    ['       ) \\', 'var(--t-fx-red)'],
    ['      /   )', 'var(--t-fx-orange)'],
    ['     ( /\\  )', 'var(--t-fx-orange)'],
    ['     )(  )(', 'var(--t-fx-yellow)'],
    ['    (/ \\)(/ \\)', 'var(--t-fx-yellow)'],
    ['   jgs^^^^^^^^', 'var(--t-fx-grey)'],
  ];
  return {
    output: [txt(''), art(flame.map(([l, c]) => `<span style="color:${c}">${escapeHtml(l)}</span>`), 'ASCII flame'),
      txt(''), txt(fun.aafire.caption, 't-dim'), txt('')],
  };
}

// coffee / brew / tea — HTTP 418.
export function cmdCoffee(name = 'coffee') {
  const drink = name === 'tea' ? 'tea' : 'coffee';
  return {
    output: [
      txt(''),
      txt(fun.coffee.status, 't-error'),
      txt(fill(fun.coffee.body, { drink }), 't-dim'),
      txt(''),
    ],
  };
}

// ascii / logo — the branded wordmark.
export function cmdAscii() {
  const rows = renderFiglet('HX');
  return {
    output: [txt(''), ...rows.map((r) => html(`<span style="${GREEN}">${escapeHtml(r)}</span>`)),
      txt(''), txt(fun.ascii.caption, 't-dim'), txt('')],
  };
}

// hollywood / hacker — movie-grade "hacking" that ends in ACCESS GRANTED.
export function cmdHollywood() {
  return {
    output: [txt(''), ...fun.hollywood.lines.map((l) => txt(l, 't-green')), txt(''),
      txt(fun.hollywood.granted, 't-green'), txt(fun.hollywood.note, 't-dim'), txt('')],
  };
}
