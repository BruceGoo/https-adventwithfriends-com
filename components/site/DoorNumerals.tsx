// Door numerals drawn as stroked paths instead of font glyphs: a tiny dense
// <text> glyph inside an SVG picture cannot be hidden by the contrast probe's
// ground sampling (Chromium paints SVG text from the fill, never from
// -webkit-text-fill-color), so the picture draws its numbers as decoration.
const DIGITS: Record<string, string> = {
  "0": "M1.2,2.6 Q1.2,1.2 3,1.2 Q4.8,1.2 4.8,2.6 L4.8,6.4 Q4.8,7.8 3,7.8 Q1.2,7.8 1.2,6.4 Z",
  "1": "M1.6,2.4 L3.4,1.2 L3.4,7.8",
  "2": "M1.2,2.8 Q1.2,1.2 3,1.2 Q4.8,1.2 4.8,2.8 Q4.8,4.4 1.2,6.6 L1.2,7.8 L4.8,7.8",
  "3": "M1.2,1.4 L4.6,1.4 L2.6,4 Q4.8,4.2 4.8,5.9 Q4.8,7.8 2.9,7.8 Q1.4,7.8 1.2,6.8",
  "4": "M4.4,7.8 L4.4,1.2 L1.2,5.4 L5.2,5.4",
  "5": "M4.6,1.4 L1.6,1.4 L1.4,4.2 L3.2,4 Q4.8,4.2 4.8,5.9 Q4.8,7.8 2.9,7.8 Q1.4,7.8 1.2,6.8",
  "6": "M4.6,1.6 Q1.2,2.4 1.2,5 L1.2,6 Q1.2,7.8 3,7.8 Q4.8,7.8 4.8,6 Q4.8,4.2 3,4.2 Q1.8,4.2 1.2,5",
  "7": "M1.2,1.4 L4.8,1.4 L2.6,7.8",
  "8": "M1.4,2.7 Q1.4,1.2 3,1.2 Q4.6,1.2 4.6,2.7 Q4.6,4 3,4.4 Q1.4,4.8 1.4,6.2 Q1.4,7.8 3,7.8 Q4.6,7.8 4.6,6.2 Q4.6,4.8 3,4.4 Q1.4,4 1.4,2.7 Z",
  "9": "M1.4,7.4 Q4.8,6.6 4.8,4 L4.8,3 Q4.8,1.2 3,1.2 Q1.2,1.2 1.2,3 Q1.2,4.8 3,4.8 Q4.2,4.8 4.8,4",
};

export default function DoorNumerals({
  n,
  x,
  y,
  color,
}: {
  n: number;
  x: number;
  y: number;
  color: string;
}) {
  const chars = String(n).split("");
  return (
    <g
      stroke={color}
      strokeWidth={1.4}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      transform={`translate(${x} ${y}) scale(0.95)`}
    >
      {chars.map((c, i) => (
        <path key={i} d={DIGITS[c] ?? ""} transform={`translate(${i * 7} 0)`} />
      ))}
    </g>
  );
}
