import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import { ImageViewer } from "./ImageViewer";
import type { ImageResult } from "@/contexts/ChatContext";

interface Props {
  images: ImageResult[];
  title?: string;
}

export function ImageGrid({ images, title }: Props) {
  const colors = useColors();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const openImage = (i: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewerIndex(i);
  };

  return (
    <View style={styles.wrapper}>
      {title && (
        <Text style={[styles.title, { color: colors.mutedForeground }]}>{title}</Text>
      )}
      <View style={styles.grid}>
        {images.map((img, i) => (
          <Pressable
            key={i}
            style={({ pressed }) => [
              styles.cell,
              { opacity: pressed ? 0.88 : 1, borderRadius: colors.radius },
            ]}
            onPress={() => openImage(i)}
          >
            <Image
              source={{ uri: img.url }}
              style={[styles.image, { borderRadius: colors.radius }]}
              contentFit="cover"
              placeholder={{ thumbhash: undefined }}
              transition={300}
            />
            <View style={[styles.tapHint, { borderRadius: colors.radius }]}>
              <Feather name="maximize-2" size={13} color="rgba(255,255,255,0.8)" />
            </View>
          </Pressable>
        ))}
      </View>

      {viewerIndex !== null && (
        <ImageViewer
          images={images}
          initialIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 10,
  },
  title: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.4,
    marginBottom: 8,
    marginLeft: 2,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  cell: {
    width: "48.5%",
    aspectRatio: 1,
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  tapHint: {
    position: "absolute",
    bottom: 6,
    right: 6,
    backgroundColor: "rgba(0,0,0,0.4)",
    padding: 5,
    borderRadius: 6,
  },
});
