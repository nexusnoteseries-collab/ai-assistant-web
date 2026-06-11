import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useColors } from "@/hooks/useColors";

const THINKING_STEPS = [
  "Sedang berpikir...",
  "Menganalisis pertanyaan...",
  "Mencari jawaban terbaik...",
  "Menyusun respons...",
  "Memproses konteks...",
  "Merancang jawaban...",
  "Hampir selesai...",
];

// Single animated bar
function Bar({ delay, colors }: { delay: number; colors: ReturnType<typeof useColors> }) {
  const scale = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(scale, { toValue: 1, duration: 380, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.35, duration: 380, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [delay, scale]);

  return (
    <Animated.View
      style={[
        styles.bar,
        {
          backgroundColor: colors.mutedForeground,
          transform: [{ scaleY: scale }],
        },
      ]}
    />
  );
}

// Cycling text with fade
function CyclingText({ colors }: { colors: ReturnType<typeof useColors> }) {
  const [index, setIndex] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const cycle = () => {
      // Fade out
      Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
        setIndex((i) => (i + 1) % THINKING_STEPS.length);
        // Fade in
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }).start();
      });
    };
    const id = setInterval(cycle, 2200);
    return () => clearInterval(id);
  }, [opacity]);

  return (
    <Animated.Text
      style={[styles.thinkText, { color: colors.mutedForeground, opacity }]}
    >
      {THINKING_STEPS[index]}
    </Animated.Text>
  );
}

export function TypingIndicator() {
  const colors = useColors();

  return (
    <View style={styles.container}>
      {/* Bar waveform */}
      <View style={styles.barsRow}>
        {[0, 100, 200, 100, 0].map((delay, i) => (
          <Bar key={i} delay={delay} colors={colors} />
        ))}
      </View>
      {/* Cycling thinking text */}
      <CyclingText colors={colors} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  barsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    height: 20,
  },
  bar: {
    width: 3,
    height: 18,
    borderRadius: 2,
  },
  thinkText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
  },
});
