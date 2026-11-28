/**
 * The site survey: the old Bathroom Site Survey's fields, room math, flags and
 * copyable report (public/legacy/site-survey), kept as they were so the same
 * answers give the same numbers, flags and report. Tests compare against the
 * old tool's recorded output.
 *
 * Answers are a flat record keyed like the old tool (D): strings, and string
 * arrays for multi-choice fields. Some answers live elsewhere on the job record
 * (see bind.ts).
 */

export type SurveyD = Record<string, string | string[] | undefined>;

/* ---------- the old tool's helpers (kept for identical text) ---------- */

export function parseIn(s0: unknown): number {
  const s = String(s0).trim().replace(/["″”]/g, '').trim();
  if (!s) return NaN;
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d+)[\s-]+(\d+)\s*\/\s*(\d+)$/)) && +m[3]!) return +m[1]! + +m[2]! / +m[3]!;
  if ((m = s.match(/^(\d+)\s*\/\s*(\d+)$/)) && +m[2]!) return +m[1]! / +m[2]!;
  if (/^(\d+\.?\d*|\.\d+)$/.test(s)) return parseFloat(s);
  return NaN;
}
export function fmt(v: number): string {
  const s = Math.round(Math.abs(v) * 16);
  const w = Math.floor(s / 16);
  let n = s % 16;
  let d = 16;
  while (n && n % 2 === 0) {
    n /= 2;
    d /= 2;
  }
  return (n ? (w ? w + ' ' : '') + n + '/' + d : String(w)) + '″';
}

/* ---------- the survey ---------- */

export interface SField {
  t: 'num' | 'text' | 'choice' | 'multi' | 'area';
  id: string;
  label: string;
  hint?: string;
  wide?: boolean;
  opts?: [string, string][];
}
const N = (id: string, label: string, hint?: string): SField => ({ t: 'num', id, label, hint });
const X = (id: string, label: string, hint?: string, wide?: boolean): SField => ({ t: 'text', id, label, hint, wide });
const C = (id: string, label: string, opts: [string, string][]): SField => ({ t: 'choice', id, label, opts });
const M = (id: string, label: string, opts: [string, string][]): SField => ({ t: 'multi', id, label, opts });
const A = (id: string, label: string): SField => ({ t: 'area', id, label });
const YN: [string, string][] = [
  ['yes', 'Yes'],
  ['no', 'No'],
  ['unknown', 'Not sure'],
];

export const SECTIONS: { title: string; fields: SField[] }[] = [
  { title: 'Job', fields: [X('contractor', 'Contractor'), X('homeowner', 'Homeowner'), X('address', 'Address', '', true), N('year', 'Year house was built'), X('date', 'Survey date')] },
  {
    title: 'Room size',
    fields: [
      N('len', 'Length', 'Wall to wall, finished'),
      N('wid', 'Width'),
      N('ceil', 'Ceiling height'),
      N('door', 'Bathroom door opening', 'Clear width'),
      C('window', 'Window', [
        ['none', 'None'],
        ['shower', 'In the shower'],
        ['other', 'Elsewhere'],
      ]),
    ],
  },
  {
    title: 'Level, plumb, square',
    fields: [
      N('floorOff', 'Floor out of level', 'Over the length below'),
      N('floorRun', '…measured over', 'Length of the level or straightedge'),
      N('plumbOff', 'Worst wall out of plumb', 'Over 8 ft'),
      N('diag1', 'Diagonal 1', 'Corner to corner'),
      N('diag2', 'Diagonal 2'),
    ],
  },
  {
    title: 'Fixtures',
    fields: [
      C('bath', 'Bathing', [
        ['tub', 'Tub'],
        ['tubshower', 'Tub/shower'],
        ['shower', 'Shower'],
        ['jetted', 'Jetted tub'],
      ]),
      N('tubLen', 'Tub or shower length'),
      C('drain', 'Drain side', [
        ['left', 'Left'],
        ['right', 'Right'],
        ['center', 'Center'],
      ]),
      C('toilet', 'Toilet rough-in', [
        ['10', '10″'],
        ['12', '12″'],
        ['14', '14″'],
        ['none', 'No toilet'],
      ]),
      N('vanity', 'Vanity width'),
      X('valve', 'Valve brand and type', 'e.g. Moen Posi-Temp'),
      C('shutoffs', 'Shutoffs', [
        ['good', 'Good'],
        ['stiff', 'Stiff or leaking'],
        ['none', 'None'],
      ]),
    ],
  },
  {
    title: 'Plumbing',
    fields: [
      M('supply', 'Supply pipe', [
        ['copper', 'Copper'],
        ['pex', 'PEX'],
        ['galv', 'Galvanized'],
        ['cpvc', 'CPVC'],
        ['poly', 'Polybutylene'],
      ]),
      M('drainPipe', 'Drain pipe', [
        ['pvc', 'PVC/ABS'],
        ['cast', 'Cast iron'],
        ['galv', 'Galvanized'],
      ]),
      N('whGal', 'Water heater size', 'Gallons'),
      N('whAge', 'Water heater age', 'Years'),
    ],
  },
  {
    title: 'Electrical and fan',
    fields: [
      C('gfci', 'GFCI protected', YN),
      C('circuit', 'Dedicated 20A circuit', YN),
      C('fan', 'Exhaust fan', [
        ['none', 'None'],
        ['yes', 'Yes'],
      ]),
      C('fanVent', 'Fan vents to', [
        ['outside', 'Outside'],
        ['attic', 'Attic'],
        ['unknown', 'Not sure'],
      ]),
      N('fanCfm', 'Existing fan CFM', 'From the label'),
      X('lights', 'Lights and switches', '', true),
    ],
  },
  {
    title: 'Structure and moisture',
    fields: [
      X('joists', 'Joists', 'Size, spacing, span, direction'),
      N('subfloor', 'Subfloor thickness'),
      N('mTub', 'Moisture at tub', '% reading'),
      N('mToilet', 'Moisture at toilet', '% reading'),
      N('mWindow', 'Moisture at window', '% reading'),
      A('damage', 'Damage or staining'),
    ],
  },
  {
    title: 'Hazards',
    fields: [
      M('suspect', 'Suspect materials', [
        ['vinyl', 'Old vinyl floor'],
        ['mastic', 'Black mastic'],
        ['joint', 'Old joint compound'],
        ['popcorn', 'Popcorn ceiling'],
        ['plaster', 'Plaster walls'],
      ]),
      A('hazNotes', 'Notes'),
    ],
  },
  {
    title: 'Access and logistics',
    fields: [N('path', 'Narrowest door on the path', 'From street to bathroom'), C('stairs', 'Stairs on the path', YN), C('onlyBath', 'Only bathroom in the house', YN), X('parking', 'Parking and dumpster spot', '', true)],
  },
  {
    title: 'Photos taken',
    fields: [
      M('photos', 'Checklist', [
        ['walls', 'Each wall'],
        ['fixtures', 'Fixtures'],
        ['sink', 'Under the sink'],
        ['above', 'Ceiling / attic above'],
        ['below', 'Floor / basement below'],
        ['panel', 'Electrical panel'],
        ['wh', 'Water heater'],
      ]),
    ],
  },
  { title: 'Notes', fields: [A('notes', 'Anything else')] },
];
export const FIELDS: Record<string, SField> = {};
SECTIONS.forEach((s) => s.fields.forEach((f) => (FIELDS[f.id] = f)));

const num = (D: SurveyD, id: string): number | null => {
  const v = parseIn(D[id] ?? '');
  return isNaN(v) ? null : v;
};
const arr = (D: SurveyD, id: string): string[] => (Array.isArray(D[id]) ? (D[id] as string[]) : []);
const str = (D: SurveyD, id: string): string => (typeof D[id] === 'string' ? (D[id] as string) : '');

/** Fields answered in a section (the old tool's "3/5" count). */
export function filled(D: SurveyD, s: { fields: SField[] }): number {
  return s.fields.filter((f) => {
    const v = D[f.id];
    return Array.isArray(v) ? v.length : v != null && v !== '';
  }).length;
}

/* ---------- calculations ---------- */

const FAN_SIZES = [50, 70, 80, 90, 100, 110, 130, 150, 200];
export interface Calc {
  area?: number;
  vol?: number;
  fanHow?: string;
  cfm?: number;
  fan?: number;
  ach?: number;
  square?: number;
  levelPer10?: number;
}
/** `area` (sq ft) overrides length × width: the floor plan's real floor area for a room that isn't a rectangle. */
export function calc(D: SurveyD, area?: number): Calc {
  const L = num(D, 'len');
  const W = num(D, 'wid');
  const H = num(D, 'ceil');
  const r: Calc = {};
  if (L && W) r.area = (L * W) / 144;
  if (area && area > 0) r.area = area;
  if (r.area && H) r.vol = (r.area * H) / 12;
  if (r.area) {
    let cfm: number;
    if (r.area <= 100) {
      cfm = Math.max(50, Math.ceil(r.area) * (H && H > 96 ? H / 96 : 1));
      r.fanHow = '1 CFM per sq ft' + (H && H > 96 ? ', scaled for the ceiling height' : '') + ', minimum 50';
    } else {
      cfm = (D.toilet && D.toilet !== 'none' ? 50 : 0) + (D.bath === 'jetted' ? 100 : D.bath ? 50 : 0) + (D.bath === 'tubshower' ? 0 : 0);
      cfm = Math.max(cfm, 50);
      r.fanHow = '50 CFM per toilet, tub or shower (100 for a jetted tub)';
    }
    r.cfm = Math.ceil(cfm);
    r.fan = FAN_SIZES.find((s) => s >= r.cfm!) || r.cfm;
    if (r.vol) r.ach = (r.fan * 60) / r.vol;
  }
  const d1 = num(D, 'diag1');
  const d2 = num(D, 'diag2');
  if (d1 && d2) r.square = Math.abs(d1 - d2);
  const fo = num(D, 'floorOff');
  const fr = num(D, 'floorRun');
  if (fo != null && fr) r.levelPer10 = (fo * 120) / fr;
  return r;
}

export type Flag = ['bad' | 'warn', string];
export function flags(D: SurveyD, r: Calc): Flag[] {
  const f: Flag[] = [];
  const y = num(D, 'year');
  const add = (lvl: 'bad' | 'warn', t: string) => f.push([lvl, t]);
  if (y && y < 1978) add('bad', `Built ${y}: assume lead paint until tested (pre-1978).`);
  if (y && y < 1990 && arr(D, 'suspect').length) add('bad', 'Suspect asbestos materials in an older house: test before demo.');
  else if (arr(D, 'suspect').length) add('warn', 'Suspect materials noted: consider testing before demo.');
  if (D.fan === 'none') add('warn', 'No exhaust fan: add a fan, duct and switch.');
  if (D.fan === 'yes' && D.fanVent === 'attic') add('bad', 'Fan vents into the attic: needs ducting to the outside.');
  if (D.fan === 'yes' && D.fanVent === 'unknown') add('warn', 'Fan venting not confirmed: check the attic.');
  if (D.fan === 'yes' && r.fan && num(D, 'fanCfm') && num(D, 'fanCfm')! < r.cfm!) add('warn', `Existing fan (${num(D, 'fanCfm')} CFM) is under the ${r.cfm} CFM guideline.`);
  if (D.gfci === 'no') add('bad', 'No GFCI protection: add it.');
  if (D.circuit === 'no') add('warn', 'No dedicated 20A circuit for the bathroom receptacles.');
  if (arr(D, 'supply').includes('galv')) add('warn', 'Galvanized supply lines: consider replacing within the work area.');
  if (arr(D, 'supply').includes('poly')) add('bad', 'Polybutylene supply: replacement usually recommended.');
  if (arr(D, 'drainPipe').includes('galv')) add('warn', 'Galvanized drain: check for corrosion and flow.');
  if (D.toilet === '10' || D.toilet === '14') add('warn', `${D.toilet}″ toilet rough-in: limited toilet choices.`);
  if (D.shutoffs === 'stiff') add('warn', 'Shutoffs stiff or leaking: replace.');
  if (D.shutoffs === 'none') add('warn', 'No fixture shutoffs: add them.');
  if (D.window === 'shower') add('warn', 'Window inside the shower: plan for waterproofing or replacement.');
  for (const [id, l] of [
    ['mTub', 'tub'],
    ['mToilet', 'toilet'],
    ['mWindow', 'window'],
  ] as const) {
    const v = num(D, id);
    if (v != null && v >= 20) add('bad', `High moisture at the ${l} (${v}%): expect rot or mold behind.`);
  }
  if (r.levelPer10 != null && r.levelPer10 > 0.25) add('warn', `Floor is ${fmt(r.levelPer10)} out of level per 10 ft: plan leveling for tile.`);
  if (r.square != null && r.square > 0.375) add('warn', `Room is out of square: diagonals differ by ${fmt(r.square)}.`);
  const pl = num(D, 'plumbOff');
  if (pl != null && pl > 0.25) add('warn', `A wall is ${fmt(pl)} out of plumb over 8 ft: plan shimming or furring.`);
  const p = Math.min(num(D, 'path') || 999, num(D, 'door') || 999);
  if (p < 999 && p < 32) add('warn', `Narrowest door on the path is ${fmt(p)}: check that the tub and vanity fit through.`);
  if (D.stairs === 'yes') add('warn', 'Stairs on the path: plan for carrying the tub and debris.');
  if (D.onlyBath === 'yes') add('warn', 'Only bathroom in the house: plan the schedule or a temporary toilet.');
  if (D.whAge && num(D, 'whAge')! >= 10) add('warn', `Water heater is ${num(D, 'whAge')} years old.`);
  if (D.bath === 'jetted' && !D.circuit) add('warn', 'Jetted tub: confirm its dedicated circuit.');
  return f;
}

export function report(D: SurveyD, r: Calc, fl: Flag[]): string {
  const v = (id: string): string => {
    const x = D[id];
    const f = FIELDS[id];
    if (Array.isArray(x)) return x.map((k) => (f?.opts?.find((o) => o[0] === k) || [])[1]).join(', ');
    if (!x) return '';
    return f?.opts ? ((f.opts.find((o) => o[0] === x) || [undefined, x])[1] as string) : x;
  };
  const L: string[] = [];
  L.push('BATHROOM SITE SURVEY');
  for (const [k, id] of [
    ['Contractor', 'contractor'],
    ['Homeowner', 'homeowner'],
    ['Address', 'address'],
    ['Date', 'date'],
    ['Built', 'year'],
  ])
    if (v(id!)) L.push(`${k}: ${v(id!)}`);
  L.push('');
  L.push('ROOM');
  if (D.len && D.wid) L.push(`Size: ${fmt(num(D, 'len')!)} × ${fmt(num(D, 'wid')!)}${D.ceil ? `, ceiling ${fmt(num(D, 'ceil')!)}` : ''}`);
  if (r.area) L.push(`Floor area: ${r.area.toFixed(1)} sq ft${r.vol ? ` · Volume: ${Math.round(r.vol)} cu ft` : ''}`);
  if (r.fan) L.push(`Fan: ${r.fan} CFM recommended (${r.fanHow})${r.ach ? `, about ${Math.round(r.ach)} air changes per hour` : ''}`);
  if (D.door) L.push(`Door: ${fmt(num(D, 'door')!)} clear`);
  if (v('window')) L.push(`Window: ${v('window')}`);
  if (r.levelPer10 != null) L.push(`Floor level: ${fmt(num(D, 'floorOff')!)} over ${fmt(num(D, 'floorRun')!)}`);
  if (D.plumbOff) L.push(`Walls: worst ${fmt(num(D, 'plumbOff')!)} out of plumb over 8 ft`);
  if (r.square != null) L.push(`Square: diagonals ${fmt(num(D, 'diag1')!)} and ${fmt(num(D, 'diag2')!)}`);
  const sec = (t: string, rows: [string, string][]) => {
    const out = rows.filter(([, x]) => x);
    if (out.length) {
      L.push('');
      L.push(t);
      out.forEach(([k, x]) => L.push(`${k}: ${x}`));
    }
  };
  sec('FIXTURES', [
    ['Bathing', v('bath')],
    ['Length', D.tubLen ? fmt(num(D, 'tubLen')!) : ''],
    ['Drain', v('drain')],
    ['Toilet rough-in', v('toilet')],
    ['Vanity', D.vanity ? fmt(num(D, 'vanity')!) : ''],
    ['Valve', v('valve')],
    ['Shutoffs', v('shutoffs')],
  ]);
  sec('PLUMBING', [
    ['Supply', v('supply')],
    ['Drain', v('drainPipe')],
    ['Water heater', D.whGal ? `${str(D, 'whGal')} gal${D.whAge ? `, ${str(D, 'whAge')} years` : ''}` : ''],
  ]);
  sec('ELECTRICAL AND FAN', [
    ['GFCI', v('gfci')],
    ['Dedicated 20A', v('circuit')],
    ['Fan', v('fan')],
    ['Vents to', D.fan === 'yes' ? v('fanVent') : ''],
    ['Existing CFM', str(D, 'fanCfm') || ''],
    ['Lights and switches', v('lights')],
  ]);
  sec('STRUCTURE AND MOISTURE', [
    ['Joists', v('joists')],
    ['Subfloor', D.subfloor ? fmt(num(D, 'subfloor')!) : ''],
    [
      'Moisture',
      (
        [
          ['tub', 'mTub'],
          ['toilet', 'mToilet'],
          ['window', 'mWindow'],
        ] as const
      )
        .filter(([, i]) => D[i])
        .map(([l, i]) => `${l} ${str(D, i)}%`)
        .join(', '),
    ],
    ['Damage', v('damage')],
  ]);
  sec('HAZARDS', [
    ['Suspect materials', v('suspect')],
    ['Notes', v('hazNotes')],
  ]);
  sec('ACCESS', [
    ['Narrowest door on path', D.path ? fmt(num(D, 'path')!) : ''],
    ['Stairs', v('stairs')],
    ['Only bathroom', v('onlyBath')],
    ['Parking and dumpster', v('parking')],
  ]);
  sec('PHOTOS', [['Taken', v('photos')]]);
  if (fl.length) {
    L.push('');
    L.push('FLAGS');
    fl.forEach(([, t]) => L.push('- ' + t));
  }
  if (D.notes) {
    L.push('');
    L.push('NOTES');
    L.push(str(D, 'notes'));
  }
  L.push('');
  L.push('Measurements for bidding. Verify before ordering or building. Not a licensed inspection or hazard test.');
  return L.join('\n');
}

/** The summary numbers as the old tool shows them. */
export function stats(r: Calc, fl: Flag[]): [string, string][] {
  return [
    ['Floor area', r.area ? r.area.toFixed(1) + ' sq ft' : '—'],
    ['Volume', r.vol ? Math.round(r.vol) + ' cu ft' : '—'],
    ['Fan size', r.fan ? r.fan + ' CFM' : '—'],
    ['Flags', String(fl.length)],
  ];
}
