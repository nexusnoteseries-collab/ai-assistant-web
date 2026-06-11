import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import React, { useRef, useState } from "react";
import {
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ImageResult } from "@/contexts/ChatContext";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

interface Props {
  images: ImageResult[];
  initialIndex: number;
  onClose: () => void;
}

export function ImageViewer({ images, initialIndex, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const scrollRef = useRef<ScrollView>(null);

  const current = images[currentIndex];

  const handleShare = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (Platform.OS === "web") {
        await Linking.openURL(current.url);
      } else {
        await Share.share({ url: current.url, message: current.alt });
      }
    } catch {
      // ignore
    }
  };

  const handleSave = async () => {
    setSaveStatus("saving");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      // Open image URL in browser for saving on web/native
      await Linking.openURL(current.url);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
    } catch {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 2500);
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <Modal visible animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        {/* Top controls */}
        <View style={[styles.topBar, { paddingTop: topPad + 8 }]}>
          <TouchableOpacity onPress={onClose} style={styles.iconBtn} activeOpacity={0.7}>
            <Feather name="x" size={22} color="#fff" />
          </TouchableOpacity>

          <Text style={styles.counter}>
            {currentIndex + 1} / {images.length}
          </Text>

          <View style={styles.topRight}>
            <TouchableOpacity onPress={handleShare} style={styles.iconBtn} activeOpacity={0.7}>
              <Feather name="share-2" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSave} style={styles.iconBtn} activeOpacity={0.7}>
              <Feather
                name={saveStatus === "saved" ? "check" : "download"}
                size={20}
                color={saveStatus === "saved" ? "#4ade80" : "#fff"}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Image */}
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: current.url }}
            style={styles.image}
            contentFit="contain"
            transition={200}
          />
        </View>

        {/* Caption */}
        {current.alt && (
          <View style={[styles.caption, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.captionText} numberOfLines={2}>
              {current.alt}
            </Text>
          </View>
        )}

        {/* Thumbnail strip */}
        {images.length > 1 && (
          <ScrollView
            horizontal
            ref={scrollRef}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.thumbnailRow, { paddingBottom: insets.bottom + 8 }]}
          >
            {images.map((img, i) => (
              <Pressable
                key={i}
                onPress={() => setCurrentIndex(i)}
                style={[
                  styles.thumb,
                  { borderColor: i === currentIndex ? "#fff" : "transparent" },
                ]}
              >
                <Image
                  source={{ uri: img.url }}
                  style={styles.thumbImg}
                  contentFit="cover"
                  transition={200}
                />
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Save feedback */}
        {saveStatus === "saved" && (
          <View style={styles.saveFeedback}>
            <Feather name="check-circle" size={16} color="#fff" />
            <Text style={styles.saveFeedbackText}>Membuka gambar di browser...</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.96)",
    justifyContent: "space-between",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 20,
  },
  counter: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  topRight: {
    flexDirection: "row",
    gap: 8,
  },
  imageContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: SCREEN_W,
    height: SCREEN_H * 0.65,
  },
  caption: {
    paddingHorizontal: 20,
    paddingTop: 10,
    alignItems: "center",
  },
  captionText: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  thumbnailRow: {
    paddingHorizontal: 16,
    gap: 6,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 8,
    borderWidth: 2,
    overflow: "hidden",
  },
  thumbImg: {
    width: "100%",
    height: "100%",
  },
  saveFeedback: {
    position: "absolute",
    bottom: 80,
    alignSelf: "center",
    backgroundColor: "rgba(0,200,100,0.85)",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  saveFeedbackText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
});
