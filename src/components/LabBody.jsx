import Room3D from '../configurator/steps/Room3D.jsx';
import { GRAPHICS } from '../configurator/steps/OuterWallStep.jsx';

const COLOR_NAMES = {
  '#ffffff': 'White',
  '#efece4': 'Off White',
  '#d9dbd8': 'Light Grey',
  '#a6a9a5': 'Grey',
};

export const Row = ({ k, v }) => (
  <div className="dt-row">
    <span className="muted">{k}</span>
    <span className="right">{v}</span>
  </div>
);

function FloorPlan({ geo, workstations }) {
  const L = Number(geo.length);
  const W = Number(geo.width);
  const scale = Math.min(360 / L, 260 / W);
  const rw = L * scale;
  const rh = W * scale;
  const x = (484 - rw) / 2;
  const y = 45;

  const count = Math.min(Number(workstations) || 0, 120);
  const cols = count > 36 ? 6 : 3;
  const rows = Math.ceil(count / cols);
  const cellW = (rw * (cols === 6 ? 0.85 : 0.62)) / cols;
  const cellH = Math.min(28, (rh - 50) / Math.max(rows, 1));

  const openings = [
    ...(geo.doors || []).map((d) => ({ door: true, size: Number(d.width) || 3 })),
    ...(geo.windowList || []).map((d) => ({ door: false, size: Number(d.width) || 4 })),
  ];
  const slot = rw / Math.max(openings.length, 1);

  return (
    <svg viewBox={`0 0 484 ${rh + 70}`} role="img" aria-label="Room floor plan">
      <g stroke="#999" fill="none">
        <line x1={x} y1={y - 15} x2={x + rw} y2={y - 15} />
        <line x1={x + rw + 14} y1={y} x2={x + rw + 14} y2={y + rh} />
      </g>
      <g fill="#777" fontSize="9" textAnchor="middle">
        <text x={x + rw / 2} y={y - 20}>{L} ft</text>
        <text transform={`translate(${x + rw + 19} ${y + rh / 2}) rotate(90)`}>{W} ft</text>
      </g>

      <rect x={x} y={y} width={rw} height={rh} fill="#bfc1c0" />
      <polygon
        points={`${x},${y} ${x + rw * 0.55},${y} ${x + rw * 0.35},${y + rh} ${x},${y + rh}`}
        fill="#cfd1d0"
      />
      <rect x={x + 3} y={y + 3} width={rw - 6} height={rh - 6} fill="none" stroke="#222" strokeWidth="1.5" />

      {Array.from({ length: count }, (_, i) => (
        <rect
          key={i}
          x={x + 25 + (i % cols) * cellW}
          y={y + 35 + Math.floor(i / cols) * cellH}
          width={cellW - 4}
          height={Math.max(cellH - 5, 3)}
          fill="#d9dbd8"
          stroke="#222"
          strokeWidth="1.5"
        />
      ))}

      {openings.map((o, i) => {
        const w = Math.min(o.size * scale, slot * 0.8);
        const ox = x + slot * (i + 0.5) - w / 2;
        return o.door ? (
          <g key={i}>
            <rect x={ox} y={y - 1} width={w} height="6" fill="#fff" />
            <path d={`M ${ox} ${y + 3} A ${w} ${w} 0 0 1 ${ox + w} ${y + w + 3}`} fill="none" stroke="#666" />
          </g>
        ) : (
          <rect key={i} x={ox} y={y} width={w} height="5" fill="#fff" stroke="#222" />
        );
      })}
    </svg>
  );
}

export default function LabBody({ state, room, students, grades, ratio, view, infra, children }) {
  const i = room - 1;
  const infrastructure = state.infrastructure || {};
  const geo = infrastructure.outer_wall?.[i];
  const theme = infrastructure.internal_theme?.[i];
  const internal = !!theme || !!infrastructure.rooms?.[i]?.internal_theme;
  const wall = theme?.wall || '#d9dbd8';
  const workstations = state.labs?.workstations_per_room;
  const finish = state.labs?.finishes?.[i]?.name;
  const hasSize = Number(geo?.length) > 0 && Number(geo?.width) > 0;

  const size = hasSize
    ? `${[geo.length, geo.width, geo.height].filter(Boolean).join(' × ')} ft`
    : 'Not added';
  const graphicSrc =
    geo?.graphicId === 'custom'
      ? geo.customGraphic?.src
      : GRAPHICS.find((g) => g.id === geo?.graphicId)?.src;

  return (
    <div className="dt-lab-grid">
      <div className="dt-plan">
        {!hasSize ? (
          <span className="muted small">Room dimensions not added</span>
        ) : view === '2d' ? (
          <FloorPlan geo={geo} workstations={workstations} />
        ) : (
          <Room3D
            mode={internal ? 'internal' : 'outer'}
            length={geo.length}
            width={geo.width}
            height={geo.height}
            wall={internal ? wall : geo.color}
            panel={theme?.panel}
            graphicSrc={graphicSrc || null}
            doors={geo.doors}
            windows={geo.windowList}
          />
        )}
      </div>

      <div>
        <Row k="Students" v={`${students}${grades ? ` (Grades ${grades})` : ''}`} />
        {workstations ? <Row k="Workstations" v={`${workstations} · 1:${ratio}`} /> : null}
        <Row k="Room" v={size} />
        <Row k="Finish" v={finish || (internal ? `${COLOR_NAMES[wall] || wall} walls` : '-')} />

        {infra.length > 0 && (
          <>
            <div className="dt-sub">INFRASTRUCTURE</div>
            {infra.map((x) => (
              <Row key={x.code} k={x.label} v={x.amount ? x.price : 'On request'} />
            ))}
          </>
        )}
        {children}
      </div>
    </div>
  );
}