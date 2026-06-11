import React from "react";
import Svg, { Circle, Path } from "react-native-svg";
import { useColors } from "@/hooks/useColors";

interface Props {
  size?: number;
  color?: string;
}

export function NexusLogo({ size = 32, color }: Props) {
  const colors = useColors();
  const c = color ?? colors.primary;
  const s = size;
  const r = s / 2;

  return (
    <Svg width={s} height={s} viewBox="0 0 32 32">
      <Circle cx="16" cy="16" r="14" fill={c} opacity={0.12} />
      <Path
        d="M16 4 C10.477 4 6 8.477 6 14 C6 17.314 7.636 20.236 10.1 22.1 L10.1 28 L16 24.5 L21.9 28 L21.9 22.1 C24.364 20.236 26 17.314 26 14 C26 8.477 21.523 4 16 4 Z"
        fill="none"
        stroke={c}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <Circle cx="16" cy="14" r="3.5" fill={c} />
      <Circle cx="11" cy="11" r="1.8" fill={c} opacity={0.7} />
      <Circle cx="21" cy="11" r="1.8" fill={c} opacity={0.7} />
      <Path
        d="M13 14 L11.8 12"
        stroke={c}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity={0.6}
      />
      <Path
        d="M19 14 L20.2 12"
        stroke={c}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity={0.6}
      />
    </Svg>
  );
}
