import { comingSoonArt } from "../shop/categoryLogic.js";

const PATHS = {
  circle: (s) => <circle r={s / 2} />,
  diamond: (s) => <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.12} transform="rotate(45)" />,
  star: (s) => <polygon transform={`scale(${s / 50})`} points="0,-25 7,-8 25,-8 11,3 16,21 0,10 -16,21 -11,3 -25,-8 -7,-8" />,
  heart: (s) => <path transform={`scale(${s / 40}) translate(-20 -18)`} d="M20 36 C-6 18 6 -4 20 10 C34 -4 46 18 20 36Z" />,
  squiggle: (s) => <path fill="none" strokeWidth={s / 6} strokeLinecap="round" transform={`translate(${-s / 2} 0)`} d={`M0 0 q${s / 6} -${s / 3} ${s / 3} 0 t${s / 3} 0 t${s / 3} 0`} />,
};

/** Decorative stand-in cover for a category with no products yet. Not a product photo. */
export default function ComingSoonArt({ id }) {
  const { bg, shapes } = comingSoonArt(id);
  return (
    <svg className="sb-cat__art" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect width="120" height="120" fill={bg} />
      {shapes.map((sh, i) => (
        <g key={i} transform={`translate(${sh.x} ${sh.y}) rotate(${sh.rotate})`} fill={sh.color} stroke={sh.color}>
          {PATHS[sh.shape](sh.size)}
        </g>
      ))}
    </svg>
  );
}
