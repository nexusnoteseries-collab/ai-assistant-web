import colors from "@/constants/colors";
import { useTheme } from "@/contexts/ThemeContext";

export function useColors() {
  const { colorScheme } = useTheme();
  const palette =
    colorScheme === "dark" ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius };
}
