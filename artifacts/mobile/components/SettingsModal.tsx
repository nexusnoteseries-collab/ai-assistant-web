import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useTheme, type ThemePreference } from "@/contexts/ThemeContext";
import { useChat } from "@/contexts/ChatContext";
import { NexusLogo } from "./NexusLogo";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function SettingsModal({ visible, onClose }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { theme, setTheme } = useTheme();
  const { clearAllHistory } = useChat();

  const themeOptions: { label: string; value: ThemePreference; icon: string }[] = [
    { label: "Gelap", value: "dark", icon: "moon" },
    { label: "Terang", value: "light", icon: "sun" },
    { label: "Sistem", value: "system", icon: "monitor" },
  ];

  const handleClearHistory = () => {
    Alert.alert(
      "Hapus Semua Riwayat",
      "Semua percakapan akan dihapus permanen. Lanjutkan?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: () => {
            clearAllHistory();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border, paddingTop: insets.top + 16 }]}>
          <Text style={[styles.title, { color: colors.foreground }]}>Pengaturan</Text>
          <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.muted }]}>
            <Feather name="x" size={18} color={colors.foreground} />
          </Pressable>
        </View>

        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Theme */}
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>TAMPILAN</Text>
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.rowLabel, { color: colors.foreground }]}>Tema</Text>
            <View style={styles.themeRow}>
              {themeOptions.map((opt) => (
                <Pressable
                  key={opt.value}
                  style={[
                    styles.themeBtn,
                    {
                      backgroundColor: theme === opt.value ? colors.primary : colors.muted,
                      borderColor: theme === opt.value ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    setTheme(opt.value);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <Feather
                    name={opt.icon as "moon"}
                    size={14}
                    color={theme === opt.value ? "#fff" : colors.mutedForeground}
                  />
                  <Text
                    style={[
                      styles.themeBtnText,
                      { color: theme === opt.value ? "#fff" : colors.mutedForeground },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* AI Models Info */}
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>MODEL AI</Text>
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {[
              { name: "Groq · Llama 3.3", desc: "Default — cepat & hemat", icon: "zap" },
              { name: "OpenAI · GPT-4o Mini", desc: "Coding & penalaran kompleks", icon: "cpu" },
              { name: "Google · Gemini 1.5 Flash", desc: "Analisis & multimodal", icon: "eye" },
            ].map((m, i) => (
              <View key={m.name}>
                {i > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                <View style={styles.modelRow}>
                  <View style={[styles.modelIcon, { backgroundColor: colors.accent }]}>
                    <Feather name={m.icon as "zap"} size={14} color={colors.primary} />
                  </View>
                  <View style={styles.modelText}>
                    <Text style={[styles.modelName, { color: colors.foreground }]}>{m.name}</Text>
                    <Text style={[styles.modelDesc, { color: colors.mutedForeground }]}>{m.desc}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Data */}
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DATA</Text>
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TouchableOpacity style={styles.dangerRow} onPress={handleClearHistory}>
              <Feather name="trash-2" size={16} color={colors.destructive} />
              <Text style={[styles.dangerText, { color: colors.destructive }]}>
                Hapus Semua Riwayat Chat
              </Text>
            </TouchableOpacity>
          </View>

          {/* About */}
          <View style={[styles.aboutCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <NexusLogo size={40} />
            <Text style={[styles.aboutName, { color: colors.foreground }]}>Nexus AI</Text>
            <Text style={[styles.aboutVersion, { color: colors.mutedForeground }]}>Versi 1.0.0</Text>
            <Text style={[styles.aboutDesc, { color: colors.mutedForeground }]}>
              Asisten AI cerdas berbahasa Indonesia. Menggunakan Groq, OpenAI, dan Gemini.
            </Text>
          </View>

          <View style={{ height: insets.bottom + 32 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { flex: 1, paddingHorizontal: 16 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 4,
  },
  section: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  rowLabel: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    marginBottom: 10,
  },
  themeRow: {
    flexDirection: "row",
    gap: 8,
  },
  themeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  themeBtnText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 8,
  },
  modelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  modelIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  modelText: { flex: 1 },
  modelName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  modelDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  dangerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dangerText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  aboutCard: {
    marginTop: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    padding: 24,
    gap: 6,
  },
  aboutName: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginTop: 8,
  },
  aboutVersion: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  aboutDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 18,
    marginTop: 4,
    maxWidth: 260,
  },
});
