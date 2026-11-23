// The moving parts of the defenses graphic (src/components/DefensesGraphic.astro).
// One model, two drawings: "wide" runs left to right for desktop, and "compact"
// runs top to bottom for phones with most of the words taken out. The component
// draws the first frame from this file when the page is built, so visitors without
// JavaScript or with reduced motion see a finished picture. The browser script then
// moves the same dots.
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
// through the filters, and end at the edge of the ScamPrep box. "along" is distance
// in the direction of travel (x when horizontal, y when vertical); "across" is the
// other direction, where the four lanes sit side by side.
function fan(cfg) {
  const L = { ...cfg };
  const place = (along, across) => (L.vertical ? [across, along] : [along, across]);
  L.hit = L.end - L.dot.amber / 2;
  // A point on a lane, given how far along the drawing it is.
  L.point = (lane, along) => {
    const lanePos = L.lanes[lane];
    const [a, b] = L.fan;
    if (along <= a) return place(along, L.center);
    if (along < b) return place(along, L.center + (lanePos - L.center) * ease((along - a) / (b - a)));
    return place(along, lanePos);
  };
  L.at = (lane, d) => L.point(lane, L.start + d);
  L.hitDistance = () => L.hit - L.start;
  L.stopDistance = (lane, filter) => filter.pos - L.dot.gray / 2 - 2 - L.start;
  L.linePath = (lane) => {
    const lanePos = L.lanes[lane];
    const [a, b] = L.fan;
    const third = (b - a) / 3;
    const p = (along, across) => place(along, across).join(' ');
    return `M ${p(a, L.center)} C ${p(a + third, L.center)} ${p(b - third, lanePos)} ${p(b, lanePos)} L ${p(L.end, lanePos)}`;
  };
  return L;
}

// ---- Wide drawing (desktop): design size 1176 x 366, left to right ----
const wide = fan({
  key: 'wide',
  vertical: false,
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
  // Filters on each lane, by how far along the lane the bar starts.
  filters: [
    [{ pos: 556, label: 'Carrier blocking' }, { pos: 816, label: 'Call screening' }],
    [{ pos: 696, label: 'Spam text filters' }],
    [{ pos: 476, label: 'Spam filter' }, { pos: 736, label: 'Link warnings' }],
    [{ pos: 616, label: 'Platform moderation' }],
  ],
});

// ---- Compact drawing (phones): design size 336 x 458, top to bottom ----
// Scammers at the top, four channels running down, the ScamPrep box across the
// bottom. Channel icons only, unnamed filter bars under one "Filters" caption,
// fewer dots, and a slower pace.
const compact = fan({
  key: 'compact',
  vertical: true,
  W: 336,
  H: 458,
  speed: 34,
  grayPerLane: 3,
  dot: { gray: 7, amber: 10, mark: 9, badge: 18 },
  center: 168,
  lanes: [54, 130, 206, 282],
  start: 36,
  fan: [52, 96],
  end: 300, // top edge of the ScamPrep box
  filters: [
    [{ pos: 184, label: 'Carrier blocking' }, { pos: 252, label: 'Call screening' }],
    [{ pos: 218, label: 'Spam text filters' }],
    [{ pos: 170, label: 'Spam filter' }, { pos: 240, label: 'Link warnings' }],
    [{ pos: 200, label: 'Platform moderation' }],
  ],
});

export const LAYOUTS = { wide, compact };

// The first picture for a drawing: a moment with one scam just blocked and its
// message fully showing.
export const firstFrame = (layout) => LOOP + layout.hitDistance() / layout.speed + BEAT * 2 + 0.72;

const wrap = (v) => ((v % LOOP) + LOOP) % LOOP;
const fade = (held, inFor, holdUntil, outFor) =>
  held < inFor ? held / inFor : held < holdUntil ? 1 : Math.max(0, 1 - (held - holdUntil) / outFor);

// Where everything is at time t (seconds). Positions are in the layout's design pixels.
export function frame(layout, t) {
  const travel = layout.hitDistance() / layout.speed;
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
    const hitAt = layout.hitDistance();
    let d = layout.speed * wrap(t - j * BEAT);
    let dot = 1;
    let badge = 0;
    if (d > hitAt) {
      const held = (d - hitAt) / layout.speed;
      d = hitAt;
      dot = Math.max(0, 1 - held / 0.15);
      badge = fade(held, 0.15, 1.3, 0.3);
    }
    const [x, y] = layout.at(lane, d);
    const [hx, hy] = layout.at(lane, hitAt);
    amber.push({ x, y, dot, badge, hx, hy });
  }

  const since = t - travel;
  const beat = Math.floor(since / BEAT);
  const into = since - beat * BEAT;
  return {
    gray,
    amber,
    message: { name: SCAMS[((beat % SCAMS.length) + SCAMS.length) % SCAMS.length], opacity: fade(into, 0.15, 1.3, 0.3) },
  };
}
