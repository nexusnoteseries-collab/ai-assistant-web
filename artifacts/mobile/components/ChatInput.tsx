import { Feather } from "@expo/vector-icons";
import { readAsStringAsync } from "expo-file-system";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useChat } from "@/contexts/ChatContext";
import { useTheme } from "@/contexts/ThemeContext";

function getApiBase(): string {
  const domain = process.env["EXPO_PUBLIC_DOMAIN"];
  if (domain) return `https://${domain}/api`;
  return "/api";
}

// Waveform visualiser shown inside the input while recording
function VoiceWaveform({ colors }: { colors: ReturnType<typeof useColors> }) {
  const bars = useRef(
    Array.from({ length: 28 }, () => new Animated.Value(0.12))
  ).current;

  useEffect(() => {
    const tick = () => {
      bars.forEach((b) => {
        Animated.timing(b, {
          toValue: 0.1 + Math.random() * 0.9,
          duration: 80 + Math.random() * 120,
          useNativeDriver: false,
        }).start();
      });
    };
    tick();
    const id = setInterval(tick, 130);
    return () => {
      clearInterval(id);
      bars.forEach((b) =>
        Animated.timing(b, { toValue: 0.12, duration: 200, useNativeDriver: false }).start()
      );
    };
  }, [bars]);

  return (
    <View style={waveStyles.row}>
      {bars.map((b, i) => (
        <Animated.View
          key={i}
          style={[
            waveStyles.bar,
            {
              height: b.interpolate({ inputRange: [0, 1], outputRange: [3, 30] }),
              backgroundColor: colors.primary,
              opacity: b.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
            },
          ]}
        />
      ))}
    </View>
  );
}

const waveStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    height: 36,
    paddingVertical: 2,
  },
  bar: { width: 3, borderRadius: 2 },
});

interface Props {
  disabled?: boolean;
}

export function ChatInput({ disabled }: Props) {
  const colors = useColors();
  const { colorScheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { sendMessage, isLoading, stopGeneration, streamingMessageId } = useChat();

  const [text, setText] = useState("");
  const [webSearch, setWebSearch] = useState(false);
  const [thinkMode, setThinkMode] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const inputRef = useRef<TextInput>(null);

  const isGenerating = !!streamingMessageId || isLoading;
  const canSend = text.trim().length > 0 && !disabled && !isLoading && !isRecording;

  const handleSend = async () => {
    if (!canSend) return;
    const msg = text.trim();
    setText("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendMessage(msg, { webSearch, think: thinkMode });
  };

  const handleStop = () => {
    stopGeneration();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const startRecording = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) return;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync({
        android: {
          extension: ".m4a",
          outputFormat: 2,
          audioEncoder: 3,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: ".m4a",
          outputFormat: "aac" as unknown as number,
          audioQuality: 127,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        isMeteringEnabled: true,
        web: { mimeType: "audio/webm", bitsPerSecond: 128000 },
      });
      recordingRef.current = recording;
      setIsRecording(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // permission denied
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) {
      setIsRecording(false);
      return;
    }
    setIsRecording(false);
    setIsTranscribing(true);
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (uri && Platform.OS !== "web") {
        const base64 = await readAsStringAsync(uri, { encoding: "base64" });
        const res = await fetch(`${getApiBase()}/transcribe`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audioBase64: base64, mimeType: "audio/m4a" }),
        });
        if (res.ok) {
          const data = (await res.json()) as { text: string };
          if (data.text) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await sendMessage(data.text.trim(), { webSearch, think: thinkMode });
          }
        }
      }
    } catch {
      // ignore
    } finally {
      setIsTranscribing(false);
    }
  };

  // Tap-toggle mic: tap once to start, tap again to stop
  const handleMicPress = async () => {
    if (isRecording) {
      await stopRecording();
    } else {
      await startRecording();
    }
  };

  const isDark = colorScheme === "dark";
  const containerBg = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)";
  const bottomPad = Platform.OS === "web" ? 16 : insets.bottom;
  const activeToggleBg = colors.primary + "26";
  const inactiveToggleBg = isDark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.07)";

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: bottomPad + 8, backgroundColor: colors.background },
      ]}
    >
      {/* Main rounded container — NO border */}
      <View style={[styles.container, { backgroundColor: containerBg }]}>
        {/* Input / waveform area */}
        <View style={styles.inputArea}>
          {isRecording ? (
            <VoiceWaveform colors={colors} />
          ) : (
            <TextInput
              ref={inputRef}
              style={[
                styles.input,
                { color: colors.foreground, fontFamily: "Inter_400Regular" },
              ]}
              placeholder={
                isTranscribing
                  ? "Mentranskripsi suara..."
                  : "Ketik pesan atau tahan untuk bicara"
              }
              placeholderTextColor={colors.mutedForeground}
              value={text}
              onChangeText={setText}
              multiline
              maxLength={4000}
              editable={!disabled && !isTranscribing}
              onSubmitEditing={handleSend}
            />
          )}
        </View>

        {/* Bottom action row */}
        <View style={styles.bottomRow}>
          {/* Left toggles */}
          <View style={styles.leftToggles}>
            <Pressable
              style={[
                styles.toggleBtn,
                { backgroundColor: thinkMode ? activeToggleBg : inactiveToggleBg },
              ]}
              onPress={() => {
                setThinkMode((v) => !v);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              hitSlop={6}
            >
              <Feather name="cpu" size={13} color={thinkMode ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.toggleText, { color: thinkMode ? colors.primary : colors.mutedForeground }]}>
                Berpikir
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.toggleBtn,
                { backgroundColor: webSearch ? activeToggleBg : inactiveToggleBg },
              ]}
              onPress={() => {
                setWebSearch((v) => !v);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              hitSlop={6}
            >
              <Feather name="globe" size={13} color={webSearch ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.toggleText, { color: webSearch ? colors.primary : colors.mutedForeground }]}>
                Cari
              </Text>
            </Pressable>
          </View>

          {/* Right actions */}
          <View style={styles.rightActions}>
            {/* Mic — tap to start, tap again to stop */}
            <Pressable
              style={[
                styles.circleBtn,
                {
                  backgroundColor: isRecording ? colors.primary + "33" : inactiveToggleBg,
                  borderColor: isRecording ? colors.primary : "transparent",
                  borderWidth: isRecording ? 1.5 : 0,
                },
              ]}
              onPress={handleMicPress}
              disabled={disabled || isTranscribing || isGenerating}
            >
              <Feather
                name="mic"
                size={17}
                color={isRecording ? colors.primary : colors.mutedForeground}
              />
            </Pressable>

            {/* Send / Stop */}
            {isGenerating ? (
              <Pressable
                style={[styles.sendBtn, { backgroundColor: colors.foreground }]}
                onPress={handleStop}
              >
                <View style={{ width: 9, height: 9, backgroundColor: colors.background, borderRadius: 2 }} />
              </Pressable>
            ) : (
              <Pressable
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: canSend
                      ? colors.foreground
                      : isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)",
                  },
                ]}
                onPress={handleSend}
                disabled={!canSend}
              >
                <Feather
                  name="arrow-up"
                  size={16}
                  color={canSend ? colors.background : colors.mutedForeground}
                />
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  container: {
    borderRadius: 22,
    overflow: "hidden",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  inputArea: {
    minHeight: 40,
    maxHeight: 130,
    justifyContent: "center",
  },
  input: {
    fontSize: 15,
    lineHeight: 22,
    padding: 0,
    margin: 0,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  leftToggles: {
    flexDirection: "row",
    gap: 6,
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  toggleText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  rightActions: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  circleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
});
