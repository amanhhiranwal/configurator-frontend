import Room3D from './Room3D.jsx';
import {
  RoomStep,
  RoomGeoFields,
  SwatchRow,
  useRoomGeo,
  useRoomTheme,
  WALL_COLORS,
  GRAPHIC_COLORS,
} from './roomShared.jsx';

const DEFAULTS = { wall: WALL_COLORS[0], finish: GRAPHIC_COLORS[1] };

function Form({ room }) {
  const { geo, update } = useRoomGeo(room);
  const [theme, set] = useRoomTheme('theme_door', DEFAULTS, room);
  return (
    <>
      <RoomGeoFields geo={geo} update={update} />
      <SwatchRow title="Wall color" colors={WALL_COLORS} value={theme.wall} onChange={(v) => set('wall', v)} />
      <SwatchRow title="Graphic" colors={GRAPHIC_COLORS} value={theme.finish} onChange={(v) => set('finish', v)} />
    </>
  );
}

function Preview({ room }) {
  const { geo } = useRoomGeo(room);
  const [theme] = useRoomTheme('theme_door', DEFAULTS, room);
  return (
    <Room3D
      mode="outer"
      length={geo.length}
      width={geo.width}
      height={geo.height}
      wall={theme.wall}
      door={theme.finish}
      doors={geo.doors}
      windows={geo.windowList}
    />
  );
}

export default function ThemeDoorStep({ item }) {
  return <RoomStep item={item} Form={Form} Preview={Preview} />;
}