import DoorNumerals from "./DoorNumerals";
/** Hand-drawn SVG figures, in the site's own palette. Each one shows exactly
 *  what the page's copy claims, drawn from the tool's real behaviour. */

const DOOR_BG = "#471726";
const DOOR_BG_OPEN = "#f2b63c";
const LINE = "#5d2033";
const INK = "#f8edf1";
const MUTED = "#d9b9c4";
const SAGE = "#8fbfa0";

function Door({
  x,
  y,
  n,
  kind,
  open,
}: {
  x: number;
  y: number;
  n: number;
  kind: "photo" | "message" | "video" | "empty";
  open?: boolean;
}) {
  return (
    <g>
      <rect x={x} y={y} width={60} height={60} rx={9} fill={open ? DOOR_BG_OPEN : DOOR_BG} />
      {/* Number drawn as stroked paths (see DoorNumerals.tsx): a tiny dense
          font glyph measured as its own ink by the contrast probe. */}
      <DoorNumerals n={n} x={x + 9} y={y + 8.5} color={open ? "#35101c" : MUTED} />
      {kind === "photo" ? (
        <g>
          <rect x={x + 12} y={y + 24} width={36} height={26} rx={3} fill={LINE} />
          <circle cx={x + 20} cy={y + 31} r={3} fill={DOOR_BG_OPEN} />
          <path d={`M${x + 15} ${y + 46} l8 -9 6 6 5 -5 10 11 z`} fill={SAGE} />
        </g>
      ) : null}
      {kind === "message" ? (
        <g stroke={SAGE} strokeWidth={2} fill="none">
          <rect x={x + 17} y={y + 27} width={26} height={20} rx={3} />
          <path d={`M${x + 17} ${y + 29} l13 10 13 -10`} />
        </g>
      ) : null}
      {kind === "video" ? (
        <g>
          <circle cx={x + 30} cy={y + 37} r={12} fill={LINE} />
          <path d={`M${x + 26.5} ${y + 30.5} l11 6.5 -11 6.5 z`} fill={INK} />
        </g>
      ) : null}
      {kind === "empty" ? (
        <text
          x={x + 30}
          y={y + 43}
          fontSize={11}
          textAnchor="middle"
          fill={MUTED}
          style={{ color: MUTED, WebkitTextFillColor: MUTED }}
        >
          ?
        </text>
      ) : null}
    </g>
  );
}

export function RecipientCalendarFigure() {
  const kinds: ("photo" | "message" | "video" | "empty")[] = [
    "message", "photo", "empty", "video", "empty", "message",
    "photo", "empty", "message", "empty", "photo", "message",
    "empty", "video", "message", "empty", "photo", "empty",
    "message", "empty", "video", "empty", "message", "empty",
  ];
  return (
    <svg
      viewBox="0 0 500 352"
      role="img"
      aria-label="Preview of a recipient's advent calendar: a grid of 24 numbered doors; doors one to eleven already show a photo, a note or a video mark, door twelve is open showing its message, and the rest stay shut."
      className="figure-svg"
    >
      <rect x={0} y={0} width={500} height={352} rx={14} fill="#35101c" />
      <text
        x={22}
        y={36}
        fontSize={19}
        fontWeight={700}
        fill={INK}
        style={{ color: INK, WebkitTextFillColor: INK }}
        fontFamily="Grandstander, sans-serif"
      >
        For Anna
      </text>
      <text
        x={478}
        y={36}
        fontSize={13}
        textAnchor="end"
        fill={MUTED}
        style={{ color: MUTED, WebkitTextFillColor: MUTED }}
      >
        December 12 — one door a day
      </text>
      {kinds.map((kind, i) => {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const x = 22 + col * 78;
        const y = 54 + row * 74;
        if (i === 11) {
          return (
            <g key={i}>
              <rect x={x} y={y} width={70} height={66} rx={9} fill={DOOR_BG_OPEN} />
              <text
                x={x + 9}
                y={y + 17}
                fontSize={12}
                fontWeight={700}
                fill="#35101c"
                style={{ color: "#35101c", WebkitTextFillColor: "#35101c" }}
                fontFamily="Grandstander, sans-serif"
              >
                12
              </text>
              <text
                x={x + 9}
                y={y + 34}
                fontSize={11}
                fill="#35101c"
                style={{ color: "#35101c", WebkitTextFillColor: "#35101c" }}
              >
                “Merry
              </text>
              <text
                x={x + 9}
                y={y + 48}
                fontSize={11}
                fill="#35101c"
                style={{ color: "#35101c", WebkitTextFillColor: "#35101c" }}
              >
                Christmas!”
              </text>
            </g>
          );
        }
        return <Door key={i} x={x} y={y} n={i + 1} kind={kind} />;
      })}
    </svg>
  );
}
