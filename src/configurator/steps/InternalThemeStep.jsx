import {
  RoomStep,
  RoomGeoFields,
  SwatchRow,
  useRoomGeo,
  useRoomTheme,
  WALL_COLORS,
  GRAPHIC_COLORS,
} from './roomShared.jsx';
import { useConfigurator } from '../ConfiguratorContext.jsx';

const DEFAULTS = { wall: WALL_COLORS[2], panel: GRAPHIC_COLORS[0] };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fb) => {
  const n = Number(v);
  return n > 0 ? n : fb;
};
const lerp = (a, b, t) => a + (b - a) * t;
const tone = (hex, t) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t)),
  );
  return `rgb(${c.join(',')})`;
};

const CX = 280;
const CY = 172;
const DEPTH_PANELS = [[0.05, 0.25], [0.3, 0.5], [0.55, 0.75], [0.8, 0.95]];
const BACK_PANELS = [[0.06, 0.3], [0.36, 0.64], [0.7, 0.94]];

function InternalRoom({ wall, panel, length, width, height }) {
  const L = clamp(num(length, 30), 5, 500);
  const W = clamp(num(width, 22), 5, 500);
  const H = clamp(num(height, 10), 5, 100);

  const aspect = clamp(2.1 * Math.pow(L / H / 3, 0.6), 1.4, 3.2);
  const f = 1 + 0.89 * clamp(W / L, 0.25, 1.5);
  let fw = 450;
  let fh = fw / aspect;
  if (fh > 195) {
    fh = 195;
    fw = fh * aspect;
  }
  const bw = fw / f;
  const bh = fh / f;
  const F = { l: CX - fw / 2, r: CX + fw / 2, t: CY - fh / 2, b: CY + fh / 2 };
  const B = { l: CX - bw / 2, r: CX + bw / 2, t: CY - bh / 2, b: CY + bh / 2 };
  const th = 9 * (fw / 450); 

  const persp = (t) => (1 - 1 / (1 + (f - 1) * t)) / (1 - 1 / f);
  const sidePt = (s, t, v) => {
    const p = persp(t);
    const yt = lerp(F.t, B.t, p);
    const yb = lerp(F.b, B.b, p);
    return `${lerp(F[s], B[s], p)},${lerp(yt, yb, v)}`;
  };
  const sidePanel = (s, t0, t1, dt = 0, dv = 0) =>
    [
      sidePt(s, t0 + dt, 0.14 + dv),
      sidePt(s, t1 - dt, 0.14 + dv),
      sidePt(s, t1 - dt, 0.86 - dv),
      sidePt(s, t0 + dt, 0.86 - dv),
    ].join(' ');

  const bx = (u) => lerp(B.l, B.r, u);
  const by = (v) => lerp(B.t, B.b, v);

  const floorRows = [0.15, 0.32, 0.5, 0.68, 0.85].map((t) => {
    const p = persp(t);
    return { y: lerp(F.b, B.b, p), x1: lerp(F.l, B.l, p), x2: lerp(F.r, B.r, p) };
  });
  const floorCols = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

  const leftCol = tone(wall, 0.32);
  const rightCol = tone(wall, 0.2);
  const pBack = tone(panel, 0.62);
  const pLeft = tone(panel, 0.5);
  const pRight = tone(panel, 0.38);
  const rim = { stroke: '#000', strokeOpacity: 0.12, strokeWidth: 1 };
  const hi = { fill: 'none', stroke: '#fff', strokeOpacity: 0.85, strokeWidth: 1 };
  const lo = { fill: 'none', stroke: '#000', strokeOpacity: 0.08, strokeWidth: 1 };

  return (
    <svg viewBox="0 0 560 360" role="img" aria-label="Internal theme preview">
      <defs>
        <radialGradient id="in-shadow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="in-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f4f3" />
          <stop offset="1" stopColor="#dedfde" />
        </linearGradient>
        <linearGradient id="in-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={tone(wall, 0.62)} />
          <stop offset="1" stopColor={tone(wall, 0.48)} />
        </linearGradient>
        <linearGradient id="in-left" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={leftCol} />
          <stop offset="1" stopColor={tone(wall, 0.5)} />
        </linearGradient>
        <linearGradient id="in-right" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={tone(wall, 0.5)} />
          <stop offset="1" stopColor={rightCol} />
        </linearGradient>
      </defs>

      <ellipse cx={CX} cy={F.b + 12} rx={fw / 2 + 24} ry="20" fill="url(#in-shadow)" />

      {/* floor */}
      <polygon points={`${B.l},${B.b} ${B.r},${B.b} ${F.r},${F.b} ${F.l},${F.b}`} fill="url(#in-floor)" />
      <g stroke="#000" strokeOpacity="0.06" strokeWidth="0.8">
        {floorRows.map((r, i) => (
          <line key={`r${i}`} x1={r.x1} y1={r.y} x2={r.x2} y2={r.y} />
        ))}
        {floorCols.map((u) => (
          <line key={`c${u}`} x1={bx(u)} y1={B.b} x2={lerp(F.l, F.r, u)} y2={F.b} />
        ))}
      </g>

      {/* back wall */}
      <rect x={B.l} y={B.t} width={bw} height={bh} fill="url(#in-back)" />
      {BACK_PANELS.map(([a, b], i) => {
        const x0 = bx(a);
        const y0 = by(0.14);
        const w = bx(b) - x0;
        const h = by(0.86) - y0;
        const g = Math.max(4, bw * 0.012);
        return (
          <g key={i}>
            <rect x={x0} y={y0} width={w} height={h} fill={pBack} {...rim} />
            <rect x={x0 + g} y={y0 + g} width={w - 2 * g} height={h - 2 * g} {...hi} />
            <rect x={x0 + g + 1} y={y0 + g + 1} width={w - 2 * g - 2} height={h - 2 * g - 2} {...lo} />
            {i === 1 && (
              <rect x={x0 + 3 * g} y={y0 + 3 * g} width={w - 6 * g} height={h - 6 * g} fill="none" stroke="#000" strokeOpacity="0.1" />
            )}
          </g>
        );
      })}

      {/* side walls */}
      <polygon points={`${F.l},${F.t} ${B.l},${B.t} ${B.l},${B.b} ${F.l},${F.b}`} fill="url(#in-left)" />
      <polygon points={`${F.r},${F.t} ${B.r},${B.t} ${B.r},${B.b} ${F.r},${F.b}`} fill="url(#in-right)" />
      {DEPTH_PANELS.map(([a, b], i) => (
        <g key={i}>
          <polygon points={sidePanel('l', a, b)} fill={pLeft} {...rim} />
          <polygon points={sidePanel('l', a, b, 0.018, 0.035)} {...hi} />
          <polygon points={sidePanel('r', a, b)} fill={pRight} {...rim} />
          <polygon points={sidePanel('r', a, b, 0.018, 0.035)} {...hi} />
        </g>
      ))}

      {/* corner shading */}
      <g stroke="#000" strokeOpacity="0.07" strokeWidth="2">
        <line x1={B.l} y1={B.t} x2={B.l} y2={B.b} />
        <line x1={B.r} y1={B.t} x2={B.r} y2={B.b} />
      </g>

      {/* wall thickness (front edges) + base slab */}
      <polygon points={`${F.l - th},${F.t - 2} ${F.l},${F.t} ${F.l},${F.b} ${F.l - th},${F.b + 2}`} fill="#fafafa" {...rim} />
      <polygon points={`${F.r + th},${F.t - 2} ${F.r},${F.t} ${F.r},${F.b} ${F.r + th},${F.b + 2}`} fill="#f1f1f1" {...rim} />
      <polygon points={`${F.l - th},${F.b + 2} ${F.r + th},${F.b + 2} ${F.r + th},${F.b + 8} ${F.l - th},${F.b + 8}`} fill="#ececec" {...rim} />
    </svg>
  );
}

function Form({ room }) {
  const { data, state, patch } = useConfigurator();
  const { geo, update } = useRoomGeo(room);
  const [theme, set] = useRoomTheme('internal_theme', DEFAULTS, room);
  const finishes = data.finishes || [];
  const selected = state.labs.finishes?.[room];

  const setFinish = (e) => {
    const picked = finishes.find((f) => f.id === Number(e.target.value));
    patch((d) => {
      d.labs.finishes ??= [];
      d.labs.finishes[room] = picked ? { id: picked.id, name: picked.name } : null;
    });
  };

  return (
    <>
      <RoomGeoFields geo={geo} update={update} />
      <SwatchRow title="Wall color" colors={WALL_COLORS} value={theme.wall} onChange={(v) => set('wall', v)} />
      <SwatchRow title="Graphic" colors={GRAPHIC_COLORS} value={theme.panel} onChange={(v) => set('panel', v)} />
      <div className="ow-group">
        <div className="muted small ow-group-title">Finish</div>
        <select className="input" aria-label="Finish" value={selected?.id ?? ''} onChange={setFinish}>
          <option value="">Select finish</option>
          {finishes.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}


function Preview({ room }) {
  const { geo } = useRoomGeo(room);
  const [theme] = useRoomTheme('internal_theme', DEFAULTS, room);
  return (
    <InternalRoom
      wall={theme.wall}
      panel={theme.panel}
      length={geo.length}
      width={geo.width}
      height={geo.height}
    />
  );
}

export default function InternalThemeStep({ item }) {
  return <RoomStep item={item} Form={Form} Preview={Preview} />;
}