import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import React, { useState } from "react";
import {
  Linking,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Markdown from "react-native-markdown-display";
import { useColors } from "@/hooks/useColors";
import { SourceCards } from "./SourceCard";
import { TypingIndicator } from "./TypingIndicator";
import { ImageGrid } from "./ImageGrid";
import type { Message } from "@/contexts/ChatContext";

// Collapsible thinking section — DeepSeek style "Berpikir selama X detik"
function ThinkingBubble({ content, duration }: { content: string; duration?: number }) {
  const [open, setOpen] = useState(false);
  const colors = useColors();

  const label = duration != null
    ? `Berpikir selama ${duration} detik`
    : "Proses berpikir";

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => setOpen((v) => !v)}
      style={[
        styles.thinkWrap,
        { backgroundColor: colors.primary + "0d", borderColor: colors.primary + "28" },
      ]}
    >
      <View style={styles.thinkHeader}>
        <Feather name="cpu" size={13} color={colors.primary} />
        <Text style={[styles.thinkLabel, { color: colors.primary }]}>{label}</Text>
        <Feather
          name={open ? "chevron-up" : "chevron-down"}
          size={13}
          color={colors.primary}
        />
      </View>
      {open && (
        <Text style={[styles.thinkContent, { color: colors.mutedForeground }]}>
          {content}
        </Text>
      )}
    </TouchableOpacity>
  );
}

interface Props {
  message: Message;
  streamingContent?: string;
  isStreaming?: boolean;
  onRegenerate?: () => void;
}

export function MessageBubble({ message, streamingContent, isStreaming, onRegenerate }: Props) {
  const colors = useColors();
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState<"up" | "down" | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const displayContent = isStreaming ? (streamingContent ?? "") : message.content;
  const isUser = message.role === "user";
  const hasImages = message.images && message.images.length > 0;

  const handleCopy = async () => {
    await Clipboard.setStringAsync(displayContent);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    try { await Share.share({ message: displayContent }); } catch { /* ignore */ }
  };

  const handleSpeak = () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    Speech.speak(displayContent, {
      language: "id-ID",
      rate: 0.95,
      onDone: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
    });
  };

  const mdStyles = {
    body: {
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
      fontSize: 15,
      lineHeight: 23,
    },
    heading1: {
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      fontSize: 18,
      marginTop: 12,
      marginBottom: 4,
    },
    heading2: {
      color: colors.foreground,
      fontFamily: "Inter_700Bold",
      fontSize: 16,
      marginTop: 10,
      marginBottom: 3,
    },
    heading3: {
      color: colors.foreground,
      fontFamily: "Inter_600SemiBold",
      fontSize: 15,
      marginTop: 8,
      marginBottom: 2,
    },
    strong: { fontFamily: "Inter_700Bold", color: colors.foreground },
    em: { fontStyle: "italic" as const },
    code_inline: {
      fontFamily: "monospace",
      backgroundColor: colors.codeBackground,
      color: colors.primary,
      borderRadius: 4,
      paddingHorizontal: 4,
      fontSize: 13,
    },
    code_block: {
      backgroundColor: colors.codeBackground,
      borderRadius: 10,
      padding: 12,
      fontFamily: "monospace",
      fontSize: 13,
      color: colors.codeForeground,
      marginVertical: 6,
    },
    fence: {
      backgroundColor: colors.codeBackground,
      borderRadius: 10,
      padding: 12,
      fontFamily: "monospace",
      fontSize: 13,
      color: colors.codeForeground,
      marginVertical: 6,
    },
    blockquote: {
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
      paddingLeft: 12,
      marginLeft: 0,
      opacity: 0.85,
    },
    bullet_list: { marginVertical: 2 },
    ordered_list: { marginVertical: 2 },
    list_item: { flexDirection: "row" as const, marginBottom: 3 },
    paragraph: { marginBottom: 4 },
    link: {
      color: "#3b82f6",
      textDecorationLine: "underline" as const,
    },
    table: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      marginVertical: 6,
    },
    tr: { borderBottomWidth: 1, borderBottomColor: colors.border },
    th: {
      backgroundColor: colors.muted,
      padding: 7,
      fontFamily: "Inter_600SemiBold",
      color: colors.foreground,
    },
    td: { padding: 7, color: colors.foreground },
  };

  if (message.isLoading && !isStreaming) {
    return <TypingIndicator />;
  }

  // USER BUBBLE
  if (isUser) {
    return (
      <View style={styles.userRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          onLongPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            handleCopy();
          }}
          style={[styles.userBubble, { backgroundColor: colors.userBubble }]}
        >
          <Text style={[styles.userText, { color: colors.userBubbleText }]}>
            {message.content}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // AI MESSAGE
  return (
    <TouchableOpacity
      activeOpacity={1}
      onLongPress={() => {
        if (onRegenerate) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onRegenerate();
        }
      }}
      style={styles.aiRow}
    >
      {/* Thinking section — always visible once set (even during streaming) */}
      {message.thinking ? (
        <ThinkingBubble content={message.thinking} duration={message.thinkDuration} />
      ) : null}

      {/* Main content */}
      {displayContent ? (
        <Markdown
          style={mdStyles}
          onLinkPress={(url) => {
            Linking.openURL(url);
            return false;
          }}
        >
          {displayContent}
        </Markdown>
      ) : (
        !message.thinking && (
          <Text style={{ color: colors.mutedForeground, fontSize: 14, fontFamily: "Inter_400Regular" }}>
            ...
          </Text>
        )
      )}

      {/* Image grid */}
      {!isStreaming && hasImages && (
        <ImageGrid
          images={message.images!}
          title={
            message.messageType === "image_generation"
              ? `${message.images!.length} gambar AI`
              : `${message.images!.length} gambar ditemukan`
          }
        />
      )}

      {/* Source cards */}
      {!isStreaming && message.sources && message.sources.length > 0 && (
        <SourceCards sources={message.sources} />
      )}

      {/* Action row */}
      {!isStreaming && displayContent.length > 0 && (
        <View style={styles.actionRow}>
          <Pressable
            onPress={handleCopy}
            style={({ pressed }) => [styles.actionIcon, { opacity: pressed ? 0.5 : 1 }]}
            hitSlop={8}
          >
            <Feather
              name={copied ? "check" : "copy"}
              size={15}
              color={copied ? "#22c55e" : colors.mutedForeground}
            />
          </Pressable>

          <Pressable
            onPress={() => { setLiked(liked === "up" ? null : "up"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            style={({ pressed }) => [styles.actionIcon, { opacity: pressed ? 0.5 : 1 }]}
            hitSlop={8}
          >
            <Feather name="thumbs-up" size={15} color={liked === "up" ? colors.primary : colors.mutedForeground} />
          </Pressable>

          <Pressable
            onPress={() => { setLiked(liked === "down" ? null : "down"); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            style={({ pressed }) => [styles.actionIcon, { opacity: pressed ? 0.5 : 1 }]}
            hitSlop={8}
          >
            <Feather name="thumbs-down" size={15} color={liked === "down" ? colors.destructive : colors.mutedForeground} />
          </Pressable>

          <Pressable
            onPress={handleShare}
            style={({ pressed }) => [styles.actionIcon, { opacity: pressed ? 0.5 : 1 }]}
            hitSlop={8}
          >
            <Feather name="share-2" size={15} color={colors.mutedForeground} />
          </Pressable>

          <Pressable
            onPress={handleSpeak}
            style={({ pressed }) => [styles.actionIcon, { opacity: pressed ? 0.5 : 1 }]}
            hitSlop={8}
          >
            <Feather
              name={isSpeaking ? "volume-x" : "volume-2"}
              size={15}
              color={isSpeaking ? colors.primary : colors.mutedForeground}
            />
          </Pressable>

          <View style={{ flex: 1 }} />

          {onRegenerate && (
            <Pressable
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onRegenerate(); }}
              style={({ pressed }) => [styles.actionIcon, { opacity: pressed ? 0.5 : 1 }]}
              hitSlop={8}
            >
              <Feather name="refresh-cw" size={15} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  userRow: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    alignItems: "flex-end",
  },
  userBubble: {
    maxWidth: "80%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderBottomRightRadius: 5,
  },
  userText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  aiRow: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 4,
  },
  thinkWrap: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  thinkHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  thinkLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  thinkContent: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
    marginTop: 8,
    fontStyle: "italic",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginTop: 6,
    paddingBottom: 4,
  },
  actionIcon: {
    padding: 5,
    borderRadius: 6,
  },
});
