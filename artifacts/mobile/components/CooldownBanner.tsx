import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { CooldownInfo } from "@/contexts/ChatContext";

interface Props {
  info: CooldownInfo;
}

function formatTimeLeft(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}j ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export function CooldownBanner({ info }: Props) {
  const colors = useColors();
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    if (!info.unlocksAt) return;
    const update = () => {
      const ms = (info.unlocksAt ?? 0) - Date.now();
      setTimeLeft(ms > 0 ? formatTimeLeft(ms) : "sebentar lagi");
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [info.unlocksAt]);

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: colors.destructive + "18",
          borderColor: colors.destructive + "44",
        },
      ]}
    >
      <Feather name="alert-triangle" size={16} color={colors.destructive} />
      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: colors.destructive }]}>
          Mode Cooldown Aktif
        </Text>
        <Text style={[styles.desc, { color: colors.mutedForeground }]}>
          Batas penggunaan API tercapai. Coba lagi dalam{" "}
          <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>
            {timeLeft}
          </Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 16,
    marginVertical: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  desc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 17,
  },
});
