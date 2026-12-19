import { useState } from 'react';
import { useConfigurator } from '../ConfiguratorContext.jsx';
import { CheckRow, Stepper } from '../../components/ui.jsx';
import { pad2 } from '../../lib/format.js';
import { OpeningCard, makeDefaults, resize, FT2_TO_M2 } from './OuterWallStep.jsx';

export const WALL_COLORS = ['#ffffff', '#efece4', '#d9dbd8', '#a6a9a5'];
export const GRAPHIC_COLORS = ['#d9dbd8', '#ffffff', '#efece4', '#a6a9a5'];

export const floorAreaText = (length, width) => {
  const l = Number(length);
  const w = Number(width);
  return l > 0 && w > 0 ? `${Number((l * w * FT2_TO_M2).toFixed(1))} m²` : '';
};

export function useRoomGeo(room) {
  const { state, patch } = useConfigurator();
  const geo = { ...makeDefaults(), ...(state.infrastructure.outer_wall?.[room] || {}) };
  const update = (fn) =>
    patch((d) => {
      d.infrastructure.outer_wall ??= {};
      const cur = { ...makeDefaults(), ...(d.infrastructure.outer_wall[room] || {}) };
      fn(cur);
      d.infrastructure.outer_wall[room] = cur;
    });
  return { geo, update };
}

export function useRoomTheme(key, defaults, room) {
  const { state, patch } = useConfigurator();
  const theme = { ...defaults, ...(state.infrastructure[key]?.[room] || {}) };
  const set = (field, value) =>
    patch((d) => {
      d.infrastructure[key] ??= {};
      d.infrastructure[key][room] = {
        ...defaults,
        ...(d.infrastructure[key][room] || {}),
        [field]: value,
      };
    });
  return [theme, set];
}

export function RoomGeoFields({ geo, update }) {
  const setField = (key) => (e) =>
    update((c) => {
      c[key] = e.target.value;
    });
  const setCount = (listKey) => (n) =>
    update((c) => {
      c[listKey] = resize(c[listKey], n);
    });
  const setOpening = (listKey, i, key) => (e) =>
    update((c) => {
      c[listKey][i] = { ...c[listKey][i], [key]: e.target.value };
    });

  return (
    <>
      <div className="ow-group">
        <div className="muted small ow-group-title">Room dimensions</div>
        <div className="ow-fields">
          <label>
            <span className="small">Length (ft)</span>
            <input className="input num" type="number" min="0" placeholder="30" value={geo.length} onChange={setField('length')} />
          </label>
          <label>
            <span className="small">Width (ft)</span>
            <input className="input num" type="number" min="0" placeholder="22" value={geo.width} onChange={setField('width')} />
          </label>
          <label>
            <span className="small">Ceiling height (ft)</span>
            <input className="input num" type="number" min="0" placeholder="10" value={geo.height} onChange={setField('height')} />
          </label>
          <label>
            <span className="small">Floor area</span>
            <input className="input num" readOnly value={floorAreaText(geo.length, geo.width)} placeholder="—" />
          </label>
        </div>
      </div>

      <div className="ow-group">
        <div className="muted small ow-group-title">Openings &amp; fixed elements</div>

        <div className="ow-row">
          <span>Doors</span>
          <Stepper label="Doors" value={geo.doors.length} min={0} max={10} onChange={setCount('doors')} />
        </div>
        {geo.doors.map((d, i) => (
          <OpeningCard key={i} label={`Door ${i + 1}`} value={d} onHeight={setOpening('doors', i, 'height')} onWidth={setOpening('doors', i, 'width')} />
        ))}

        <div className="ow-row">
          <span>Windows</span>
          <Stepper label="Windows" value={geo.windowList.length} min={0} max={10} onChange={setCount('windowList')} />
        </div>
        {geo.windowList.map((w, i) => (
          <OpeningCard key={i} label={`Window ${i + 1}`} value={w} onHeight={setOpening('windowList', i, 'height')} onWidth={setOpening('windowList', i, 'width')} />
        ))}
      </div>
    </>
  );
}

export function SwatchRow({ title, colors, value, onChange }) {
  return (
    <div className="ow-group">
      <div className="muted small ow-group-title">{title}</div>
      <div className="ow-swatches">
        {colors.map((hex) => (
          <button
            key={hex}
            type="button"
            aria-label={`${title} ${hex}`}
            aria-pressed={value === hex}
            className={`ow-swatch${value === hex ? ' on' : ''}`}
            style={{ background: hex, boxShadow: 'inset 0 0 0 1px #e2e2e2' }}
            onClick={() => onChange(hex)}
          />
        ))}
      </div>
    </div>
  );
}

export function RoomStep({ item, Form, Preview }) {
  const { state, patch } = useConfigurator();
  const { labs } = state;

  const roomCount = labs.assignments.length;
  const [roomState, setRoom] = useState(0);
  const room = Math.min(roomState, Math.max(roomCount - 1, 0));
  const [zoom, setZoom] = useState(100);

  const included = !!state.infrastructure.rooms[room]?.[item.code];
  const toggleInclude = (on) =>
    patch((d) => {
      d.infrastructure.rooms[room] ??= {};
      d.infrastructure.rooms[room][item.code] = on;
    });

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
          title={`Include ${item.name.toLowerCase()}`}
          description={item.description}
        />
      </div>

      <div className="ow-grid">
        <div className="ow-form">{included && <Form room={room} />}</div>

        <div className="ow-side">
          <select className="input ow-room-select" value={room} onChange={(e) => setRoom(Number(e.target.value))}>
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
                  <Preview room={room} />
                </div>
              </div>
              <div className="ow-zoom">
                <button type="button" className="ow-zoom-btn" aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom((z) => Math.max(50, z - 10))}>−</button>
                <span className="ow-zoom-val">{zoom}%</span>
                <button type="button" className="ow-zoom-btn" aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom((z) => Math.min(200, z + 10))}>+</button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}