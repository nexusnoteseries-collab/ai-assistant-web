import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useTheme } from "@/contexts/ThemeContext";
import { useChat, type ChatSession, type Message } from "@/contexts/ChatContext";
import { ChatInput } from "@/components/ChatInput";
import { CooldownBanner } from "@/components/CooldownBanner";
import { MessageBubble } from "@/components/MessageBubble";
import { NexusLogo } from "@/components/NexusLogo";

// ─── Confirm delete popup ─────────────────────────────────────────────────────
function ConfirmDeletePopup({
  visible,
  title,
  onYes,
  onNo,
}: {
  visible: boolean;
  title: string;
  onYes: () => void;
  onNo: () => void;
}) {
  const colors = useColors();
  if (!visible) return null;
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onNo}>
      <View style={popup.overlay}>
        <View style={[popup.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[popup.heading, { color: colors.foreground }]}>Hapus Percakapan</Text>
          <Text style={[popup.body, { color: colors.mutedForeground }]}>
            Yakin ingin menghapus{"\n"}
            <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>
              "{title}"
            </Text>
            ?
          </Text>
          <View style={popup.btnRow}>
            <Pressable
              style={[popup.btn, { backgroundColor: colors.muted }]}
              onPress={onNo}
            >
              <Text style={[popup.btnText, { color: colors.mutedForeground }]}>TIDAK</Text>
            </Pressable>
            <Pressable
              style={[popup.btn, { backgroundColor: colors.destructive + "1a" }]}
              onPress={onYes}
            >
              <Text style={[popup.btnText, { color: colors.destructive }]}>YA</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─── Rename popup ─────────────────────────────────────────────────────────────
function RenamePopup({
  visible,
  initialTitle,
  onSave,
  onCancel,
}: {
  visible: boolean;
  initialTitle: string;
  onSave: (title: string) => void;
  onCancel: () => void;
}) {
  const colors = useColors();
  const [value, setValue] = useState(initialTitle);

  useEffect(() => {
    if (visible) setValue(initialTitle);
  }, [visible, initialTitle]);

  if (!visible) return null;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onCancel}>
      <View style={popup.overlay}>
        <View style={[popup.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[popup.heading, { color: colors.foreground }]}>Ubah Nama</Text>
          <TextInput
            style={[
              popup.input,
              {
                color: colors.foreground,
                borderColor: colors.border,
                backgroundColor: colors.muted,
                fontFamily: "Inter_400Regular",
              },
            ]}
            value={value}
            onChangeText={setValue}
            autoFocus
            selectTextOnFocus
            maxLength={60}
            placeholderTextColor={colors.mutedForeground}
          />
          <View style={popup.btnRow}>
            <Pressable style={[popup.btn, { backgroundColor: colors.muted }]} onPress={onCancel}>
              <Text style={[popup.btnText, { color: colors.mutedForeground }]}>BATAL</Text>
            </Pressable>
            <Pressable
              style={[popup.btn, { backgroundColor: colors.primary + "22" }]}
              onPress={() => { if (value.trim()) onSave(value.trim()); }}
            >
              <Text style={[popup.btnText, { color: colors.primary }]}>SIMPAN</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const popup = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  card: {
    width: "100%",
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
    gap: 14,
  },
  heading: { fontSize: 16, fontFamily: "Inter_700Bold", textAlign: "center" },
  body: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  btnRow: { flexDirection: "row", gap: 10 },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
});

// ─── Session row with three-dots menu ────────────────────────────────────────
function SessionRow({
  session,
  isActive,
  onSelect,
  onRename,
  onDelete,
}: {
  session: ChatSession;
  isActive: boolean;
  onSelect: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const colors = useColors();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <View
      style={[
        sRow.wrap,
        { backgroundColor: isActive ? colors.accent : "transparent" },
      ]}
    >
      <Pressable style={sRow.main} onPress={onSelect}>
        <Feather
          name="message-square"
          size={14}
          color={isActive ? colors.primary : colors.mutedForeground}
        />
        <View style={{ flex: 1 }}>
          <Text
            style={[sRow.title, { color: isActive ? colors.accentForeground : colors.foreground }]}
            numberOfLines={1}
          >
            {session.title}
          </Text>
          <Text style={[sRow.date, { color: colors.mutedForeground }]}>
            {new Date(session.updatedAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
            })}
          </Text>
        </View>
      </Pressable>

      {/* Three-dots button */}
      <Pressable
        style={[sRow.dotsBtn, { backgroundColor: menuOpen ? colors.muted : "transparent" }]}
        onPress={() => setMenuOpen((v) => !v)}
        hitSlop={6}
      >
        <Feather name="more-horizontal" size={15} color={colors.mutedForeground} />
      </Pressable>

      {/* Inline dropdown menu */}
      {menuOpen && (
        <View
          style={[sRow.menu, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Pressable
            style={[sRow.menuItem, { borderBottomColor: colors.border }]}
            onPress={() => {
              setMenuOpen(false);
              onRename();
            }}
          >
            <Feather name="edit-2" size={13} color={colors.foreground} />
            <Text style={[sRow.menuText, { color: colors.foreground }]}>Ubah nama</Text>
          </Pressable>
          <Pressable
            style={sRow.menuItem}
            onPress={() => {
              setMenuOpen(false);
              onDelete();
            }}
          >
            <Feather name="trash-2" size={13} color={colors.destructive} />
            <Text style={[sRow.menuText, { color: colors.destructive }]}>Hapus</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const sRow = StyleSheet.create({
  wrap: {
    borderRadius: 10,
    marginHorizontal: 8,
    marginBottom: 2,
    position: "relative",
  },
  main: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 10,
    paddingRight: 36,
    paddingVertical: 9,
  },
  title: { fontSize: 13, fontFamily: "Inter_500Medium" },
  date: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  dotsBtn: {
    position: "absolute",
    right: 6,
    top: 0,
    bottom: 0,
    width: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
  },
  menu: {
    position: "absolute",
    right: 8,
    top: 36,
    width: 150,
    borderRadius: 10,
    borderWidth: 1,
    zIndex: 100,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});

// ─── Sidebar ─────────────────────────────────────────────────────────────────
function SidebarPanel({ onClose }: { onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { theme, setTheme } = useTheme();
  const { sessions, currentSession, selectSession, deleteSession, renameSession, clearAllHistory, createNewSession } = useChat();

  const isDark = theme === "dark" || (theme === "system" && colors.background === "#0B0B0E");
  const topPad = Platform.OS === "web" ? 28 : insets.top;

  // Popup state
  const [deleteTarget, setDeleteTarget] = useState<ChatSession | null>(null);
  const [renameTarget, setRenameTarget] = useState<ChatSession | null>(null);

  const handleSelect = (s: ChatSession) => {
    selectSession(s.id);
    onClose();
  };

  const handleNewChat = () => {
    createNewSession();
    onClose();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleClearHistory = () => {
    setDeleteTarget({ id: "__ALL__", title: "semua riwayat", createdAt: 0, updatedAt: 0, messages: [] });
  };

  return (
    <View style={[styles.sidebar, { backgroundColor: colors.sidebar, paddingTop: topPad }]}>
      {/* Sidebar header */}
      <View style={[styles.sidebarHead, { borderBottomColor: colors.border }]}>
        <View style={styles.sidebarLogo}>
          <NexusLogo size={22} />
          <Text style={[styles.sidebarTitle, { color: colors.foreground }]}>Nexus AI</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {/* New chat button in sidebar header */}
          <Pressable
            onPress={handleNewChat}
            style={[styles.sidebarIconBtn, { backgroundColor: colors.muted }]}
            hitSlop={6}
          >
            <Feather name="plus" size={15} color={colors.foreground} />
          </Pressable>
          <Pressable
            onPress={onClose}
            style={[styles.sidebarIconBtn, { backgroundColor: colors.muted }]}
            hitSlop={6}
          >
            <Feather name="x" size={15} color={colors.mutedForeground} />
          </Pressable>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {/* Chat history */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PERCAKAPAN</Text>
        {sessions.length === 0 ? (
          <Text style={[styles.emptyLabel, { color: colors.mutedForeground }]}>
            Belum ada percakapan
          </Text>
        ) : (
          <View style={{ paddingBottom: 4 }}>
            {sessions.map((s) => (
              <SessionRow
                key={s.id}
                session={s}
                isActive={s.id === currentSession?.id}
                onSelect={() => handleSelect(s)}
                onRename={() => setRenameTarget(s)}
                onDelete={() => setDeleteTarget(s)}
              />
            ))}
          </View>
        )}

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Appearance */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>TAMPILAN</Text>
        <View style={styles.settingsGroup}>
          <View style={[styles.settingsRow, { borderBottomColor: colors.border }]}>
            <View style={styles.settingsRowLeft}>
              <View style={[styles.settingsIcon, { backgroundColor: colors.accent }]}>
                <Feather name={isDark ? "moon" : "sun"} size={14} color={colors.primary} />
              </View>
              <Text style={[styles.settingsLabel, { color: colors.foreground }]}>Mode Gelap</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={(val) => {
                setTheme(val ? "dark" : "light");
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              trackColor={{ false: colors.muted, true: colors.primary + "66" }}
              thumbColor={isDark ? colors.primary : colors.mutedForeground}
            />
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Data management — "Hapus Memori" removed */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DATA</Text>
        <View style={styles.settingsGroup}>
          <TouchableOpacity style={styles.settingsRow} onPress={handleClearHistory}>
            <View style={styles.settingsRowLeft}>
              <View style={[styles.settingsIcon, { backgroundColor: "#FF3B3018" }]}>
                <Feather name="trash-2" size={14} color={colors.destructive} />
              </View>
              <Text style={[styles.settingsLabel, { color: colors.destructive }]}>
                Hapus Semua Riwayat
              </Text>
            </View>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* About */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>TENTANG</Text>
        <View style={[styles.aboutCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <NexusLogo size={40} />
          <Text style={[styles.aboutName, { color: colors.foreground }]}>Nexus AI</Text>
          <Text style={[styles.aboutVer, { color: colors.mutedForeground }]}>Versi 1.0.0</Text>
          <Text style={[styles.aboutDesc, { color: colors.mutedForeground }]}>
            Asisten AI cerdas berbahasa Indonesia. Menggunakan Groq, OpenAI, dan Gemini.
          </Text>
          <View style={styles.modelList}>
            {[
              { icon: "zap", label: "Groq · Llama 3.3", sub: "Default — cepat & hemat" },
              { icon: "cpu", label: "OpenAI · GPT-4o Mini", sub: "Coding & reasoning" },
              { icon: "eye", label: "Gemini · Flash 1.5", sub: "Multimodal & analisis" },
            ].map((m) => (
              <View key={m.label} style={[styles.modelRow, { borderColor: colors.border }]}>
                <View style={[styles.modelIcon, { backgroundColor: colors.accent }]}>
                  <Feather name={m.icon as "zap"} size={13} color={colors.primary} />
                </View>
                <View>
                  <Text style={[styles.modelName, { color: colors.foreground }]}>{m.label}</Text>
                  <Text style={[styles.modelSub, { color: colors.mutedForeground }]}>{m.sub}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={{ height: insets.bottom + 40 }} />
      </ScrollView>

      {/* Confirm delete popup */}
      <ConfirmDeletePopup
        visible={deleteTarget !== null}
        title={deleteTarget?.title ?? ""}
        onNo={() => setDeleteTarget(null)}
        onYes={() => {
          if (!deleteTarget) return;
          if (deleteTarget.id === "__ALL__") {
            clearAllHistory();
          } else {
            deleteSession(deleteTarget.id);
          }
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setDeleteTarget(null);
          if (deleteTarget.id !== "__ALL__") return;
          onClose();
        }}
      />

      {/* Rename popup */}
      <RenamePopup
        visible={renameTarget !== null}
        initialTitle={renameTarget?.title ?? ""}
        onCancel={() => setRenameTarget(null)}
        onSave={(title) => {
          if (renameTarget) renameSession(renameTarget.id, title);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setRenameTarget(null);
        }}
      />
    </View>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState({ onSend }: { onSend: (msg: string) => void }) {
  const colors = useColors();
  const suggestions = [
    "Jelaskan konsep AI",
    "Tulis kode Python",
    "Bantu saya belajar",
    "Ceritakan berita terbaru",
  ];
  return (
    <View style={styles.emptyState}>
      <NexusLogo size={60} />
      <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nexus AI</Text>
      <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
        Asisten AI cerdas berbahasa Indonesia
      </Text>
      <View style={styles.suggestRow}>
        {suggestions.map((s) => (
          <Pressable
            key={s}
            style={({ pressed }) => [
              styles.suggest,
              { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
            ]}
            onPress={() => onSend(s)}
          >
            <Text style={[styles.suggestText, { color: colors.mutedForeground }]}>{s}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
const SIDEBAR_WIDTH = 310;

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    currentSession,
    sendMessage,
    streamingMessageId,
    streamingContent,
    cooldownInfo,
    regenerateLastMessage,
    createNewSession,
  } = useChat();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Sidebar slide animation
  const slideX = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const sidebarMounted = useRef(false);
  if (sidebarOpen) sidebarMounted.current = true;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideX, {
        toValue: sidebarOpen ? 0 : -SIDEBAR_WIDTH,
        useNativeDriver: true,
        tension: 120,
        friction: 16,
      }),
      Animated.timing(overlayOpacity, {
        toValue: sidebarOpen ? 1 : 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (!sidebarOpen) sidebarMounted.current = false;
    });
  }, [sidebarOpen, slideX, overlayOpacity]);

  const messages: Message[] = currentSession?.messages ?? [];
  const displayMessages = [...messages].reverse();

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const subtitle = currentSession
    ? currentSession.messages.length > 0
      ? "⚡ Groq · Llama 3.3"
      : "Percakapan Baru"
    : "Nexus AI";

  const openSidebar = () => {
    setSidebarOpen(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const closeSidebar = () => setSidebarOpen(false);

  const handleNewChat = () => {
    createNewSession();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const renderItem = useCallback(
    ({ item, index }: { item: Message; index: number }) => {
      const isLastAI = item.role === "assistant" && index === 0;
      const isStreaming = item.id === streamingMessageId;
      return (
        <MessageBubble
          message={item}
          streamingContent={isStreaming ? streamingContent : undefined}
          isStreaming={isStreaming}
          onRegenerate={isLastAI && !isStreaming ? regenerateLastMessage : undefined}
        />
      );
    },
    [streamingMessageId, streamingContent, regenerateLastMessage]
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Overlay — animated fade */}
      {sidebarMounted.current && (
        <Animated.View
          style={[styles.overlay, { opacity: overlayOpacity }]}
          pointerEvents={sidebarOpen ? "auto" : "none"}
        >
          <TouchableOpacity style={StyleSheet.absoluteFillObject} onPress={closeSidebar} activeOpacity={1} />
        </Animated.View>
      )}

      {/* Sidebar — always mounted after first open, animated slide */}
      {sidebarMounted.current && (
        <Animated.View
          style={[
            styles.sidebarContainer,
            { shadowColor: "#000", transform: [{ translateX: slideX }] },
          ]}
        >
          <SidebarPanel onClose={closeSidebar} />
        </Animated.View>
      )}

      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.background, borderBottomColor: colors.border, paddingTop: topPad },
        ]}
      >
        <Pressable onPress={openSidebar} style={styles.headerBtn} hitSlop={10}>
          <Feather name="menu" size={22} color={colors.foreground} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {currentSession?.title ?? "Nexus AI"}
          </Text>
          {currentSession && (
            <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>{subtitle}</Text>
          )}
        </View>

        {/* "+" New chat button — top right */}
        <Pressable
          onPress={handleNewChat}
          style={({ pressed }) => [
            styles.newChatBtn,
            { borderColor: colors.border, backgroundColor: pressed ? colors.muted : "transparent" },
          ]}
          hitSlop={8}
        >
          <Feather name="plus" size={20} color={colors.foreground} />
        </Pressable>
      </View>

      {/* Cooldown banner */}
      {cooldownInfo?.active && <CooldownBanner info={cooldownInfo} />}

      {/* Chat area */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
        {messages.length === 0 ? (
          <View style={{ flex: 1 }}>
            <EmptyState onSend={(msg) => sendMessage(msg, {})} />
            <ChatInput disabled={!!cooldownInfo?.active} />
          </View>
        ) : (
          <>
            <FlatList
              data={displayMessages}
              renderItem={renderItem}
              keyExtractor={(item) => item.id}
              inverted
              keyboardDismissMode="interactive"
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
            <ChatInput disabled={!!cooldownInfo?.active} />
          </>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    zIndex: 10,
  },
  sidebarContainer: {
    position: "absolute",
    top: 0, left: 0, bottom: 0,
    width: SIDEBAR_WIDTH,
    zIndex: 20,
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 12,
  },
  // ── Sidebar ──
  sidebar: { flex: 1 },
  sidebarHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sidebarLogo: { flexDirection: "row", alignItems: "center", gap: 8 },
  sidebarTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  sidebarIconBtn: {
    width: 30, height: 30, borderRadius: 15,
    alignItems: "center", justifyContent: "center",
  },
  sectionLabel: {
    fontSize: 11, fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    marginLeft: 16, marginTop: 18, marginBottom: 8,
  },
  emptyLabel: {
    fontSize: 13, fontFamily: "Inter_400Regular",
    marginLeft: 16, marginBottom: 8,
  },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: 16, marginTop: 16 },
  settingsGroup: { paddingHorizontal: 16 },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 13,
  },
  settingsRowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  settingsIcon: {
    width: 30, height: 30, borderRadius: 8,
    alignItems: "center", justifyContent: "center",
  },
  settingsLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  aboutCard: {
    marginHorizontal: 16, marginTop: 4,
    borderRadius: 16, borderWidth: 1,
    padding: 20, alignItems: "center", gap: 4,
  },
  aboutName: { fontSize: 16, fontFamily: "Inter_700Bold", marginTop: 8 },
  aboutVer: { fontSize: 12, fontFamily: "Inter_400Regular" },
  aboutDesc: {
    fontSize: 12, fontFamily: "Inter_400Regular",
    textAlign: "center", lineHeight: 18, marginTop: 4,
  },
  modelList: { width: "100%", marginTop: 12, gap: 8 },
  modelRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth,
  },
  modelIcon: { width: 28, height: 28, borderRadius: 7, alignItems: "center", justifyContent: "center" },
  modelName: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  modelSub: { fontSize: 11, fontFamily: "Inter_400Regular" },
  // ── Header ──
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  headerBtn: { padding: 2 },
  headerCenter: { flex: 1, alignItems: "center", gap: 1 },
  headerTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  headerSub: { fontSize: 11, fontFamily: "Inter_400Regular" },
  newChatBtn: {
    width: 34, height: 34, borderRadius: 17,
    borderWidth: 1.5,
    alignItems: "center", justifyContent: "center",
  },
  // ── Chat ──
  listContent: { paddingVertical: 12 },
  // ── Empty state ──
  emptyState: {
    flex: 1, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 32, gap: 10,
  },
  emptyTitle: { fontSize: 26, fontFamily: "Inter_700Bold", marginTop: 8 },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  suggestRow: {
    flexDirection: "row", flexWrap: "wrap", gap: 8,
    justifyContent: "center", marginTop: 16,
  },
  suggest: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  suggestText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
