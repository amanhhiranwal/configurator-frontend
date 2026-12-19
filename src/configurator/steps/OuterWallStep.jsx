import { useRef, useState } from 'react';
import { useConfigurator } from '../ConfiguratorContext.jsx';
import { CheckRow, Stepper } from '../../components/ui.jsx';
import { pad2 } from '../../lib/format.js';
import Room3D from './Room3D.jsx';

const SWATCHES = ['#f9a8a8', '#b9f0b0', '#a9b7ff', '#ff8a1f'];
export const FT2_TO_M2 = 0.092903;
const MAX_GRAPHIC_BYTES = 2 * 1024 * 1024;

const graphicFiles = import.meta.glob('../../assets/graphic-*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const GRAPHICS = Object.entries(graphicFiles)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, src], i) => ({
    id: `graphic-${i + 1}`,
    name: `Graphic ${i + 1}`,
    src,
  }));

const emptyOpening = () => ({ height: '', width: '' });
export const resize = (list, count) =>
  Array.from({ length: count === '' ? 0 : count }, (_, i) => list[i] || emptyOpening());
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, fallback) => {
  const n = Number(v);
  return n > 0 ? n : fallback;
};
const mix = (hex, t) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) =>
    Math.round(t >= 0 ? c + (255 - c) * t : c * (1 + t)),
  );
  return `rgb(${ch.join(',')})`;
};
/* ---------------- Wall preview ---------------- */

const BOX_W = 447;
const BOX_H = 212;
const CX = 279.5;
const FLOOR = 322;
const INSET = 10;

function SidePanel({ x, dir, top, depth }) {
  const bx = x + dir * 17;
  const by = top - 16;
  const dx = x + dir * (17 + depth);
  const dy = top - (13 * (17 + depth)) / 85;
  const cy = dy - 16;
  return (
    <g>
      <polygon points={`${x},${top} ${bx},${by} ${dx},${cy} ${dx},${dy}`} fill="#e6e8ec" />
      <g stroke="#cdd1d8" strokeWidth="0.8">
        {[0.12, 0.3, 0.48, 0.66, 0.84].map((t) => {
          const rx = bx + (dx - bx) * t;
          const yTop = by + (cy - by) * t;
          const yBot = top + (dy - top) * ((rx - x) / (dx - x));
          return <line key={t} x1={rx} y1={yTop} x2={rx} y2={yBot} />;
        })}
      </g>
    </g>
  );
}

function Door({ x, w, h, color, graphicSrc, id }) {
  const top = FLOOR - h;
  const split = x + w * 0.66;
  const frame = color ? mix(color, 0.25) : '#e4e4e4';
  const leafA = color || '#d3d3d3';
  const leafB = color ? mix(color, 0.05) : '#d8d8d8';
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={top} width={w} height={h} />
      </clipPath>
      <rect x={x} y={top} width={w} height={h} fill={frame} stroke="#c9c9c9" />
      <rect
        x={x + 3}
        y={top + 3}
        width={Math.max(split - x - 3, 1)}
        height={h - 3}
        fill={leafA}
        stroke="#bdbdbd"
        strokeWidth="0.8"
      />
      <rect
        x={split}
        y={top + 3}
        width={Math.max(x + w - 3 - split, 1)}
        height={h - 3}
        fill={leafB}
        stroke="#bdbdbd"
        strokeWidth="0.8"
      />
      {graphicSrc && (
        <image
          href={graphicSrc}
          x={x}
          y={top}
          width={w}
          height={h}
          preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#${id})`}
          style={{ mixBlendMode: 'multiply' }}
        />
      )}
      <rect x={split - 9} y={top + h * 0.5} width="2.5" height="14" rx="1" fill="#222" />
    </g>
  );
}

function Window({ x, y, w, h }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#f1f1f1" stroke="#bdbdbd" />
      <rect
        x={x + 3}
        y={y + 3}
        width={Math.max(w - 6, 1)}
        height={Math.max(h - 6, 1)}
        fill="#cfe3f2"
        stroke="#b5c8d6"
        strokeWidth="0.8"
      />
      <line
        x1={x + w / 2}
        y1={y + 3}
        x2={x + w / 2}
        y2={y + h - 3}
        stroke="#f1f1f1"
        strokeWidth="2"
      />
      <line
        x1={x + 3}
        y1={y + h / 2}
        x2={x + w - 3}
        y2={y + h / 2}
        stroke="#f1f1f1"
        strokeWidth="2"
      />
    </g>
  );
}

export function WallPreview({
  color,
  graphicSrc,
  length,
  width,
  height,
  doors,
  windows,
  doorColor,
  doorGraphicSrc,
}) {
  const L = clamp(num(length, 30), 5, 500);
  const W = clamp(num(width, 22), 5, 500);
  const H = clamp(num(height, 10), 5, 100);

  const aspect = clamp(2.1 * Math.pow(L / H / 3, 0.6), 1.4, 3.2);
  let wallW = BOX_H * aspect;
  let wallH = BOX_H;
  if (wallW > BOX_W) {
    wallW = BOX_W;
    wallH = BOX_W / aspect;
  }

  const xl = CX - wallW / 2;
  const xr = CX + wallW / 2;
  const top = FLOOR - wallH;
  const ins = INSET * (wallW / BOX_W);
  const points = `${xl},${top} ${xr},${top} ${xr - ins},${FLOOR} ${xl + ins},${FLOOR}`;
  const depth = clamp((W / L) * 93, 30, wallW * 0.35);

  const k = wallH / BOX_H;
  const items = [
    ...doors.map((d) => ({ type: 'door', w: num(d.width, 3), h: num(d.height, 8) })),
    ...windows.map((d) => ({ type: 'window', w: num(d.width, 4), h: num(d.height, 4) })),
  ];
  const innerL = xl + ins + 2;
  const slotW = (wallW - 2 * (ins + 2)) / Math.max(items.length, 1);

  return (
    <svg viewBox="0 0 560 360" role="img" aria-label="Outer wall preview">
      <defs>
        <radialGradient id="ow-floor" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ow-light" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.06" />
        </linearGradient>
        <clipPath id="ow-clip">
          <polygon points={points} />
        </clipPath>
      </defs>

      <ellipse cx={CX} cy={FLOOR + 6} rx={wallW / 2 + 12} ry="20" fill="url(#ow-floor)" />

      <SidePanel x={xl} dir={1} top={top} depth={depth} />
      <SidePanel x={xr} dir={-1} top={top} depth={depth} />

      <polygon points={points} fill={color} />
      {graphicSrc && (
        <image
          href={graphicSrc}
          x={xl}
          y={top}
          width={wallW}
          height={wallH}
          preserveAspectRatio="xMidYMid slice"
          clipPath="url(#ow-clip)"
          style={{ mixBlendMode: 'multiply' }}
        />
      )}
      <polygon points={points} fill="url(#ow-light)" stroke="#000" strokeOpacity="0.1" />

      {items.map((it, i) => {
        const h = clamp(wallH * (it.h / H) * 0.84, 20, wallH - 8);
        const w = clamp(123 * (it.w / 3) * k, 10, slotW * 0.92);
        const x = innerL + slotW * (i + 0.5) - w / 2;
        if (it.type === 'door')
          return (
            <Door
              key={`d${i}`}
              id={`ow-door-${i}`}
              x={x}
              w={w}
              h={h}
              color={doorColor}
              graphicSrc={doorGraphicSrc}
            />
          );
        const y = Math.max(top + 6, FLOOR - (3 / H) * wallH - h);
        return <Window key={`w${i}`} x={x} y={y} w={w} h={h} />;
      })}
    </svg>
  );
}

/* ---------------- Form pieces ---------------- */

export function OpeningCard({ label, value, onHeight, onWidth }) {
  return (
    <div className="ow-opening">
      <div className="ow-opening-grid small">
        <span />
        <span>Height (ft)</span>
        <span>Width (ft)</span>
      </div>
      <div className="ow-opening-grid small">
        <span>{label}</span>
        <input
          className="input num"
          type="number"
          min="0"
          placeholder="8"
          aria-label={`${label} height (ft)`}
          value={value.height}
          onChange={onHeight}
        />
        <input
          className="input num"
          type="number"
          min="0"
          placeholder="3"
          aria-label={`${label} width (ft)`}
          value={value.width}
          onChange={onWidth}
        />
      </div>
    </div>
  );
}

export const makeDefaults = () => ({
  length: '',
  width: '',
  height: '',
  doors: [emptyOpening()],
  windowList: [],
  color: '#f1f1f1',
  graphicId: GRAPHICS[0]?.id ?? null,
  customGraphic: null,
});

export default function OuterWallStep({ item }) {
  const { state, patch } = useConfigurator();
  const { labs } = state;

  const roomCount = labs.assignments.length;
  const [roomState, setRoom] = useState(0);
  const room = Math.min(roomState, Math.max(roomCount - 1, 0));

  const [zoom, setZoom] = useState(100);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef(null);

  // "Include" lives where InfraStep already keeps it, so Review/Pricing keep working.
  const included = !!state.infrastructure.rooms[room]?.[item.code];
  const toggleInclude = (on) =>
    patch((d) => {
      d.infrastructure.rooms[room] ??= {};
      d.infrastructure.rooms[room][item.code] = on;
    });

  // New per-room details: state.infrastructure.outer_wall[roomIndex]
  const cfg = { ...makeDefaults(), ...(state.infrastructure.outer_wall?.[room] || {}) };

  const update = (fn) =>
    patch((d) => {
      d.infrastructure.outer_wall ??= {};
      const cur = { ...makeDefaults(), ...(d.infrastructure.outer_wall[room] || {}) };
      fn(cur);
      d.infrastructure.outer_wall[room] = cur;
    });

  const setField = (key) => (e) =>
    update((c) => {
      c[key] = e.target.value;
    });

  const setDoorCount = (n) =>
    update((c) => {
      c.doors = resize(c.doors, n);
    });
  const setWindowCount = (n) =>
    update((c) => {
      c.windowList = resize(c.windowList, n);
    });
  const setOpeningField = (listKey, i, key) => (e) =>
    update((c) => {
      c[listKey][i] = { ...c[listKey][i], [key]: e.target.value };
    });

  const graphicOptions = [
    ...GRAPHICS,
    ...(cfg.customGraphic ? [{ id: 'custom', ...cfg.customGraphic }] : []),
  ];
  const graphicSrc = graphicOptions.find((g) => g.id === cfg.graphicId)?.src || null;

  const onUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file.');
      return;
    }
    if (file.size > MAX_GRAPHIC_BYTES) {
      setUploadError('Image must be 2 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setUploadError('');
      update((c) => {
        c.customGraphic = { name: file.name, src: reader.result };
        c.graphicId = 'custom';
      });
    };
    reader.onerror = () => setUploadError('Could not read that file. Try another image.');
    reader.readAsDataURL(file);
  };

  const length = Number(cfg.length);
  const width = Number(cfg.width);
  const floorArea =
    length > 0 && width > 0 ? Number((length * width * FT2_TO_M2).toFixed(1)) : null;

  return (
    <section>
      <h1>Lab configuration</h1>
      <div className="room-sub mono">
        Room {pad2(room + 1)} · {labs.students_per_room} students · {labs.workstations_per_room}{' '}
        workstations
      </div>

      <div className="card">
        <CheckRow
          checked={included}
          onChange={toggleInclude}
          title="Include outer wall theme"
          description={item.description}
        />
      </div>

      <div className="ow-grid">
        <div className="ow-form">
          {included && (
            <>
              <div className="ow-group">
                <div className="muted small ow-group-title">Room dimensions</div>
                <div className="ow-fields">
                  <label>
                    <span className="small">Length (ft)</span>
                    <input
                      className="input num"
                      type="number"
                      min="0"
                      placeholder="30"
                      value={cfg.length}
                      onChange={setField('length')}
                    />
                  </label>
                  <label>
                    <span className="small">Width (ft)</span>
                    <input
                      className="input num"
                      type="number"
                      min="0"
                      placeholder="22"
                      value={cfg.width}
                      onChange={setField('width')}
                    />
                  </label>
                  <label>
                    <span className="small">Ceiling height (ft)</span>
                    <input
                      className="input num"
                      type="number"
                      min="0"
                      placeholder="10"
                      value={cfg.height}
                      onChange={setField('height')}
                    />
                  </label>
                  <label>
                    <span className="small">Floor area</span>
                    <input
                      className="input num"
                      readOnly
                      value={floorArea ? `${floorArea} m²` : ''}
                      placeholder="—"
                    />
                  </label>
                </div>
              </div>

              <div className="ow-group">
                <div className="muted small ow-group-title">Openings &amp; fixed elements</div>

                <div className="ow-row">
                  <span>Doors</span>
                  <Stepper
                    label="Doors"
                    value={cfg.doors.length}
                    min={0}
                    max={10}
                    onChange={setDoorCount}
                  />
                </div>
                {cfg.doors.map((door, i) => (
                  <OpeningCard
                    key={i}
                    label={`Door ${i + 1}`}
                    value={door}
                    onHeight={setOpeningField('doors', i, 'height')}
                    onWidth={setOpeningField('doors', i, 'width')}
                  />
                ))}

                <div className="ow-row">
                  <span>Windows</span>
                  <Stepper
                    label="Windows"
                    value={cfg.windowList.length}
                    min={0}
                    max={10}
                    onChange={setWindowCount}
                  />
                </div>
                {cfg.windowList.map((win, i) => (
                  <OpeningCard
                    key={i}
                    label={`Window ${i + 1}`}
                    value={win}
                    onHeight={setOpeningField('windowList', i, 'height')}
                    onWidth={setOpeningField('windowList', i, 'width')}
                  />
                ))}
              </div>

              <div className="ow-group">
                <div className="muted small ow-group-title">Wall color</div>
                <div className="ow-swatches">
                  {SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Wall color ${hex}`}
                      aria-pressed={cfg.color === hex}
                      className={`ow-swatch${cfg.color === hex ? ' on' : ''}`}
                      style={{ background: hex }}
                      onClick={() =>
                        update((c) => {
                          c.color = hex;
                        })
                      }
                    />
                  ))}
                  <label className="ow-swatch ow-custom" aria-label="Custom wall color">
                    <input type="color" value={cfg.color} onChange={setField('color')} />
                  </label>
                </div>
              </div>

              <div className="ow-group">
                <div className="muted small ow-group-title">Graphic</div>
                {graphicOptions.length > 0 && (
                  <div className="ow-gfx-row">
                    {graphicOptions.map((g) => {
                      const on = cfg.graphicId === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          aria-label={`Graphic ${g.name}`}
                          aria-pressed={on}
                          className={`ow-gfx${on ? ' on' : ''}`}
                          onClick={() =>
                            update((c) => {
                              c.graphicId = c.graphicId === g.id ? null : g.id;
                            })
                          }
                        >
                          <img src={g.src} alt="" />
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={onUpload}
                />
                <button
                  type="button"
                  className="btn ow-upload"
                  onClick={() => fileRef.current?.click()}
                >
                  Upload Custom Graphic
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
                  </svg>
                </button>
                {uploadError && <div className="error">{uploadError}</div>}
              </div>
            </>
          )}
        </div>

        <div className="ow-side">
          <select
            className="input ow-room-select"
            value={room}
            onChange={(e) => setRoom(Number(e.target.value))}
          >
            {Array.from({ length: roomCount }, (_, i) => (
              <option key={i} value={i}>
                Room {i + 1}
              </option>
            ))}
          </select>

          {included && (
            <>
              <div className="ow-preview">
                <div className="ow-stage" style={{ transform: `scale(${zoom / 100})` }}>
                  <Room3D
                    mode="outer"
                    length={cfg.length}
                    width={cfg.width}
                    height={cfg.height}
                    wall={cfg.color}
                    graphicSrc={graphicSrc}
                    doors={cfg.doors}
                    windows={cfg.windowList}
                  />
                </div>
              </div>
              <div className="ow-zoom">
                <button
                  type="button"
                  className="ow-zoom-btn"
                  aria-label="Zoom out"
                  disabled={zoom <= 50}
                  onClick={() => setZoom((z) => Math.max(50, z - 10))}
                >
                  −
                </button>
                <span className="ow-zoom-val">{zoom}%</span>
                <button
                  type="button"
                  className="ow-zoom-btn"
                  aria-label="Zoom in"
                  disabled={zoom >= 200}
                  onClick={() => setZoom((z) => Math.min(200, z + 10))}
                >
                  +
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
