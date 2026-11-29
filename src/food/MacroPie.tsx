import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { colors } from '../theme';
import { Txt } from '../ui/Txt';

function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const p = (a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} Z`;
}

// Calories-from-macros pie (carbs / protein / fat), MyNetDiary colors.
export function MacroPie({ carbsG, proteinG, fatG, size = 110, label }: { carbsG: number; proteinG: number; fatG: number; size?: number; label?: string }) {
  const parts = [
    { v: carbsG * 4, c: colors.carbs },
    { v: proteinG * 4, c: colors.protein },
    { v: fatG * 9, c: colors.fat },
  ];
  const total = parts.reduce((a, p) => a + p.v, 0);
  const r = size / 2;
  let a = -Math.PI / 2;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {total <= 0 ? (
          <Circle cx={r} cy={r} r={r} fill={colors.surfaceAlt} />
        ) : (
          <G>
            {parts.map((p, i) => {
              if (p.v <= 0) return null;
              const span = (p.v / total) * Math.PI * 2;
              const d = span >= Math.PI * 2 - 0.0001 ? null : arc(r, r, r, a, a + span);
              const el = d ? <Path key={i} d={d} fill={p.c} /> : <Circle key={i} cx={r} cy={r} r={r} fill={p.c} />;
              a += span;
              return el;
            })}
          </G>
        )}
        <Circle cx={r} cy={r} r={r * 0.55} fill={colors.bg} />
      </Svg>
      {label ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Txt size={13} color={colors.textSecondary} align="center">
            {label}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

export function macroPercents(carbsG: number, proteinG: number, fatG: number) {
  const c = carbsG * 4;
  const p = proteinG * 4;
  const f = fatG * 9;
  const t = c + p + f;
  if (t <= 0) return { carbs: 0, protein: 0, fat: 0 };
  return { carbs: Math.round((c / t) * 100), protein: Math.round((p / t) * 100), fat: Math.round((f / t) * 100) };
}
