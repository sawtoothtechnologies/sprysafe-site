// The moving parts of the defenses graphic (src/components/DefensesGraphic.astro).
// One model, two drawings: "wide" for desktop and "compact", a pared-down version
// of the same picture, for phones. The component draws the first frame from
// this file when the page is built, so visitors without JavaScript or with reduced
// motion see a finished picture. The browser script then moves the same dots.
//
// Everything here is illustrative. The dots show the idea, not measured rates.

// Seconds between one scam reaching the ScamPrep border and the next.
export const BEAT = 2.3;
// Seconds for the whole pattern to repeat (eight scams, two per channel).
export const LOOP = BEAT * 8;
// Shown under the ScamPrep box, in channel order (calls, texts, email, social), twice.
export const SCAMS = [
  'bank fraud desk scam',
  'missed delivery scam',
  'antivirus renewal scam',
  'romance scam',
  'family emergency scam',
  'unpaid toll scam',
  'prize scam',
  'investment scam',
];

export const CHANNELS = [
  { key: 'calls', label: 'Phone calls' },
  { key: 'texts', label: 'Texts' },
  { key: 'email', label: 'Email' },
  { key: 'social', label: 'Social media' },
];

const ease = (u) => u * u * (3 - 2 * u);

// Both drawings share one shape: lanes fan out from the Scammers card, run straight
// through the filters, and end at the left edge of the ScamPrep box.
function fan(cfg) {
  const L = { ...cfg };
  L.hitX = L.end - L.dot.amber / 2;
  L.at = (lane, d) => {
    const Y = L.lanes[lane];
    const x = L.start + d;
    const [a, b] = L.fan;
    if (x <= a) return [x, L.center];
    if (x < b) return [x, L.center + (Y - L.center) * ease((x - a) / (b - a))];
    return [x, Y];
  };
  L.hitDistance = () => L.hitX - L.start;
  L.stopDistance = (lane, filter) => filter.x - L.dot.gray / 2 - 2 - L.start;
  L.linePath = (lane) => {
    const Y = L.lanes[lane];
    const [a, b] = L.fan;
    const third = (b - a) / 3;
    return `M ${a} ${L.center} C ${a + third} ${L.center} ${b - third} ${Y} ${b} ${Y} L ${L.end} ${Y}`;
  };
  return L;
}

// ---- Wide drawing (desktop): design size 1176 x 366 ----
const wide = fan({
  key: 'wide',
  W: 1176,
  H: 366,
  speed: 60,
  grayPerLane: 4,
  dot: { gray: 10, amber: 14, mark: 14, badge: 28 },
  center: 172,
  lanes: [52, 132, 212, 292],
  start: 112, // dots begin behind the Scammers card
  fan: [128, 236],
  end: 952, // left edge of the ScamPrep box
  // Filters on each lane, by the x of the bar's left edge.
  filters: [
    [{ x: 556, label: 'Carrier blocking' }, { x: 816, label: 'Call screening' }],
    [{ x: 696, label: 'Spam text filters' }],
    [{ x: 476, label: 'Spam filter' }, { x: 736, label: 'Link warnings' }],
    [{ x: 616, label: 'Platform moderation' }],
  ],
});

// ---- Compact drawing (phones): design size 336 x 252 ----
// The same picture with the words taken out: channel icons only, unnamed filter
// bars under one "Filters" caption, fewer dots, and a slower pace.
const compact = fan({
  key: 'compact',
  W: 336,
  H: 252,
  speed: 30,
  grayPerLane: 3,
  dot: { gray: 7, amber: 10, mark: 9, badge: 18 },
  center: 122,
  lanes: [38, 94, 150, 206],
  start: 60,
  fan: [76, 112],
  end: 252,
  filters: [
    [{ x: 172, label: 'Carrier blocking' }, { x: 222, label: 'Call screening' }],
    [{ x: 200, label: 'Spam text filters' }],
    [{ x: 160, label: 'Spam filter' }, { x: 212, label: 'Link warnings' }],
    [{ x: 188, label: 'Platform moderation' }],
  ],
});

export const LAYOUTS = { wide, compact };

// The first picture for a drawing: a moment with one scam just blocked and its
// message fully showing.
export const firstFrame = (layout) => LOOP + layout.hitDistance(0) / layout.speed + BEAT * 2 + 0.72;

const wrap = (v) => ((v % LOOP) + LOOP) % LOOP;
const fade = (held, inFor, holdUntil, outFor) =>
  held < inFor ? held / inFor : held < holdUntil ? 1 : Math.max(0, 1 - (held - holdUntil) / outFor);

// Where everything is at time t (seconds). Positions are in the layout's design pixels.
export function frame(layout, t) {
  const longest = Math.max(...layout.lanes.map((_, lane) => layout.hitDistance(lane))) / layout.speed;
  const gray = [];
  const amber = [];

  layout.lanes.forEach((_, lane) => {
    const filters = layout.filters[lane];
    for (let i = 0; i < layout.grayPerLane; i++) {
      const stopAt = layout.stopDistance(lane, filters[i % filters.length]);
      let d = layout.speed * wrap(t - (lane * BEAT + BEAT / 2 + (i * LOOP) / layout.grayPerLane));
      let dot = 1;
      let mark = 0;
      if (d > stopAt) {
        const held = (d - stopAt) / layout.speed;
        d = stopAt;
        dot = Math.max(0, 1 - held / 0.15);
        mark = fade(held, 0.15, 0.7, 0.3);
      }
      const [x, y] = layout.at(lane, d);
      const [sx, sy] = layout.at(lane, stopAt);
      gray.push({ x, y, dot, mark, sx, sy });
    }
  });

  for (let j = 0; j < SCAMS.length; j++) {
    const lane = j % layout.lanes.length;
    const hitAt = layout.hitDistance(lane);
    // Each dot leaves early enough to land exactly on its beat.
    const leaves = j * BEAT + longest - hitAt / layout.speed;
    let d = layout.speed * wrap(t - leaves);
    let dot = 1;
    let badge = 0;
    if (d > hitAt) {
      const held = (d - hitAt) / layout.speed;
      d = hitAt;
      dot = Math.max(0, 1 - held / 0.15);
      badge = fade(held, 0.15, 1.3, 0.3);
    }
    const [x, y] = layout.at(lane, d);
    amber.push({ x, y, dot, badge, hy: layout.lanes[lane] });
  }

  const since = t - longest;
  const beat = Math.floor(since / BEAT);
  const into = since - beat * BEAT;
  return {
    gray,
    amber,
    message: { name: SCAMS[((beat % SCAMS.length) + SCAMS.length) % SCAMS.length], opacity: fade(into, 0.15, 1.3, 0.3) },
  };
}
