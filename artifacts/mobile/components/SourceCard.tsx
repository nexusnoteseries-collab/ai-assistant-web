import { Feather } from "@expo/vector-icons";
import React from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { SearchSource } from "@/contexts/ChatContext";

interface Props {
  sources: SearchSource[];
}

export function SourceCards({ sources }: Props) {
  const colors = useColors();

  if (!sources || sources.length === 0) return null;

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.heading, { color: colors.mutedForeground }]}>
        Sumber
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {sources.map((src, i) => (
          <Pressable
            key={i}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
            onPress={() => {
              if (src.url) Linking.openURL(src.url);
            }}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.iconWrap, { backgroundColor: colors.accent }]}>
                <Feather name="globe" size={12} color={colors.primary} />
              </View>
              <Text
                style={[styles.domain, { color: colors.mutedForeground }]}
                numberOfLines={1}
              >
                {src.url
                  ? new URL(src.url.startsWith("http") ? src.url : `https://${src.url}`).hostname.replace("www.", "")
                  : "web"}
              </Text>
            </View>
            <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={2}>
              {src.title}
            </Text>
            <Text style={[styles.snippet, { color: colors.mutedForeground }]} numberOfLines={2}>
              {src.snippet}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 8,
  },
  heading: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 8,
    marginLeft: 2,
  },
  scroll: {
    gap: 8,
    paddingRight: 4,
  },
  card: {
    width: 180,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  iconWrap: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  domain: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  title: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    lineHeight: 16,
  },
  snippet: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    lineHeight: 15,
  },
});
