import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../theme';

// The calorie "plate": a rim that fills green as you eat (red once over
// budget), an inner well, and a small red leaf garnish — the plate stands in
// for MyNetDiary's apple.
export function Plate({ size = 176, progress, over }: { size?: number; progress: number; over: boolean }) {
  const top = 14;
  const stroke = 13;
  const cx = size / 2;
  const cy = size / 2 + top;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const p = over ? 1 : Math.max(0, Math.min(progress, 1));
  return (
    <Svg width={size} height={size + top}>
      <Circle cx={cx} cy={cy} r={r} stroke={colors.plateRing} strokeWidth={stroke} fill="none" />
      <Circle cx={cx} cy={cy} r={r - stroke / 2 - 13} stroke="#38333A" strokeWidth={1.5} fill="none" />
      <Circle cx={cx} cy={cy} r={r + stroke / 2 - 1} stroke="#3A3539" strokeWidth={1} fill="none" />
      {p > 0 ? (
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke={over ? colors.red : colors.green}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circ * p} ${circ}`}
          strokeLinecap="round"
          rotation={-90}
          origin={`${cx}, ${cy}`}
        />
      ) : null}
      <Path
        d={`M ${cx + 1} ${top - 12} C ${cx + 11} ${top - 4}, ${cx + 10} ${top + 9}, ${cx + 2} ${top + 16} C ${cx - 7} ${top + 8}, ${cx - 7} ${top - 4}, ${cx + 1} ${top - 12} Z`}
        fill={colors.red}
        transform={`rotate(14 ${cx} ${top})`}
      />
    </Svg>
  );
}
