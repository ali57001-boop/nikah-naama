import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Dimensions,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import Colors from "@/constants/colors";

const { width } = Dimensions.get("window");

interface RoleCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onPress: () => void;
  delay: number;
  color: string;
}

function RoleCard({ title, subtitle, icon, onPress, delay, color }: RoleCardProps) {
  const handlePress = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Animated.View entering={Platform.OS !== "web" ? FadeInDown.delay(delay).springify() : undefined}>
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.roleCard,
          { opacity: pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        ]}
      >
        <View style={[styles.roleIconContainer, { backgroundColor: color + "15" }]}>
          {icon}
        </View>
        <View style={styles.roleTextContainer}>
          <Text style={styles.roleTitle}>{title}</Text>
          <Text style={styles.roleSubtitle}>{subtitle}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
      </Pressable>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [tapCount, setTapCount] = useState(0);

  const handleTitlePress = () => {
    const newCount = tapCount + 1;
    setTapCount(newCount);
    if (newCount >= 5) {
      setTapCount(0);
      router.push("/admin-login");
    }
    setTimeout(() => setTapCount(0), 3000);
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0A5632", "#0D6B3F", "#12854E"]}
        style={[styles.header, { paddingTop: topPadding + 40 }]}
      >
        <Animated.View entering={Platform.OS !== "web" ? FadeInDown.delay(100).springify() : undefined}>
          <Text style={styles.bismillah}>بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</Text>
          <Text style={styles.bismillahTranslation}>
            In the name of Allah, the Most Gracious, the Most Merciful
          </Text>
        </Animated.View>
        <Animated.View entering={Platform.OS !== "web" ? FadeInDown.delay(200).springify() : undefined}>
          <Pressable onPress={handleTitlePress}>
            <Text style={styles.appTitle}>Nikah Naama</Text>
          </Pressable>
          <Text style={styles.appSubtitle}>Digital Islamic Marriage Registration</Text>
        </Animated.View>
        <View style={styles.decorativeLine}>
          <View style={styles.lineSegment} />
          <MaterialCommunityIcons name="star-four-points" size={14} color={Colors.accent} />
          <View style={styles.lineSegment} />
        </View>
      </LinearGradient>

      <View style={[styles.content, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16 }]}>
        <Text style={styles.sectionTitle}>Welcome</Text>

        <RoleCard
          title="Masjid Authorities"
          subtitle="Register masjid, perform nikah registrations"
          icon={<MaterialCommunityIcons name="mosque" size={28} color={Colors.accent} />}
          onPress={() => router.push("/masjid-login")}
          delay={300}
          color="#C8A951"
        />

        <RoleCard
          title="Matrimony"
          subtitle="Browse marriage proposals"
          icon={<MaterialCommunityIcons name="heart-plus" size={28} color="#9C27B0" />}
          onPress={() => router.push("/matrimony")}
          delay={400}
          color="#9C27B0"
        />

        <RoleCard
          title="Masjid Jobs"
          subtitle="Vacancies & job seeker profiles"
          icon={<Ionicons name="briefcase" size={28} color="#1976D2" />}
          onPress={() => router.push("/jobs")}
          delay={500}
          color="#1976D2"
        />

        <RoleCard
          title="Donate"
          subtitle="Support your local masjid"
          icon={<Ionicons name="heart-circle" size={28} color="#E65100" />}
          onPress={() => router.push("/donate")}
          delay={600}
          color="#E65100"
        />

        <View style={styles.footerContainer}>
          <View style={styles.decorativeFooterLine}>
            <View style={[styles.lineSegment, { backgroundColor: Colors.border }]} />
            <MaterialCommunityIcons name="star-four-points" size={10} color={Colors.textMuted} />
            <View style={[styles.lineSegment, { backgroundColor: Colors.border }]} />
          </View>
          <Text style={styles.footerText}>Secure & Trusted Platform</Text>
          <Pressable
            onPress={() => router.push("/admin-login")}
            style={({ pressed }) => [styles.adminLink, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Ionicons name="shield-checkmark-outline" size={12} color={Colors.textMuted} />
            <Text style={styles.adminLinkText}>Admin</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  bismillah: {
    fontFamily: "Inter_400Regular",
    fontSize: 22,
    color: Colors.accent,
    textAlign: "center",
    marginBottom: 4,
  },
  bismillahTranslation: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: "rgba(255,255,255,0.6)",
    textAlign: "center",
    marginBottom: 24,
  },
  appTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 32,
    color: Colors.white,
    textAlign: "center",
    letterSpacing: 1,
  },
  appSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    marginTop: 4,
  },
  decorativeLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    gap: 12,
  },
  lineSegment: {
    height: 1,
    width: 60,
    backgroundColor: "rgba(200, 169, 81, 0.4)",
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
    color: Colors.text,
    marginBottom: 16,
  },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  roleIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  roleTextContainer: {
    flex: 1,
    marginLeft: 14,
  },
  roleTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: Colors.text,
  },
  roleSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  footerContainer: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    paddingBottom: 8,
  },
  decorativeFooterLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 8,
  },
  footerText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textMuted,
  },
  adminLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  adminLinkText: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.textMuted,
  },
});
