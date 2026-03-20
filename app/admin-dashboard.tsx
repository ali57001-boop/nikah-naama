import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  RefreshControl,
  Alert,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { getStats, adminLogout } from "@/lib/storage";
import { shareViaWhatsApp } from "@/lib/whatsapp";
import { getApiUrl } from "@/lib/query-client";

export default function AdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [stats, setStats] = useState({
    totalMasjids: 0,
    pendingMasjids: 0,
    approvedMasjids: 0,
    totalNikahs: 0,
    activeNikahs: 0,
    divorcedNikahs: 0,
    totalProposals: 0,
    totalJobs: 0,
    totalProfiles: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    const s = await getStats();
    setStats(s);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const handleShareApp = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    let appLink = "";
    try {
      const base = getApiUrl();
      appLink = base.endsWith("/") ? base : base + "/";
    } catch {
      appLink = "https://nikahnaama.replit.app/";
    }
    const message =
      `*Nikah Naama* 🕌\n\n` +
      `Assalamu Alaikum,\n\n` +
      `Use *Nikah Naama* - Digital Islamic Marriage Registration System.\n\n` +
      `📋 Register your Masjid\n` +
      `💍 Nikah Registration & Certificates\n` +
      `💑 Matrimony Proposals\n` +
      `📢 Masjid Job Vacancies\n` +
      `🤲 Donate to Masjids\n\n` +
      `📱 Open the app: ${appLink}\n\n` +
      `JazakAllah Khair`;
    shareViaWhatsApp(message);
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await adminLogout();
          router.replace("/");
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0A5632", "#0D6B3F"]}
        style={[styles.header, { paddingTop: topPadding + 16 }]}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.replace("/")} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.white} />
          </Pressable>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <Pressable onPress={handleLogout} style={styles.headerBtn}>
            <Ionicons name="log-out-outline" size={24} color={Colors.white} />
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        <View style={styles.statsRow}>
          <StatCard
            label="Total Masjids"
            value={stats.totalMasjids}
            icon={<MaterialCommunityIcons name="mosque" size={22} color={Colors.primary} />}
            bg={Colors.primaryLight}
          />
          <StatCard
            label="Pending"
            value={stats.pendingMasjids}
            icon={<Ionicons name="time" size={22} color={Colors.warning} />}
            bg={Colors.warningLight}
          />
        </View>
        <View style={styles.statsRow}>
          <StatCard
            label="Total Nikahs"
            value={stats.totalNikahs}
            icon={<Ionicons name="heart" size={22} color="#D32F2F" />}
            bg={Colors.errorLight}
          />
          <StatCard
            label="Active Nikahs"
            value={stats.activeNikahs}
            icon={<Ionicons name="checkmark-circle" size={22} color={Colors.success} />}
            bg={Colors.successLight}
          />
        </View>

        <Pressable
          onPress={handleShareApp}
          style={({ pressed }) => [
            styles.shareAppBtn,
            { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
          ]}
        >
          <Ionicons name="logo-whatsapp" size={22} color={Colors.white} />
          <Text style={styles.shareAppText}>Share App Link via WhatsApp</Text>
          <Ionicons name="share-outline" size={20} color={Colors.white} />
        </Pressable>

        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <ActionCard
          title="Manage Masjids"
          subtitle={`${stats.pendingMasjids} pending approval`}
          icon={<MaterialCommunityIcons name="mosque" size={24} color={Colors.primary} />}
          onPress={() => router.push("/admin-masjids")}
          badge={stats.pendingMasjids > 0 ? stats.pendingMasjids : undefined}
        />
        <ActionCard
          title="View All Nikahs"
          subtitle={`${stats.totalNikahs} total registrations`}
          icon={<Ionicons name="document-text" size={24} color={Colors.accent} />}
          onPress={() => router.push("/admin-nikahs")}
        />
        <ActionCard
          title="Matrimony"
          subtitle={`${stats.totalProposals} active proposals`}
          icon={<Ionicons name="heart-half" size={24} color="#D32F2F" />}
          onPress={() => router.push("/matrimony")}
        />
        <ActionCard
          title="Masjid Jobs"
          subtitle={`${stats.totalJobs} open vacancies, ${stats.totalProfiles} profiles`}
          icon={<Ionicons name="briefcase" size={24} color="#1976D2" />}
          onPress={() => router.push("/jobs")}
        />
        <ActionCard
          title="Donations"
          subtitle="View masjid donation UPI settings"
          icon={<Ionicons name="heart-circle" size={24} color="#E65100" />}
          onPress={() => router.push("/donate")}
        />
        <ActionCard
          title="App Settings"
          subtitle="UPI ID, fees, admin password"
          icon={<Ionicons name="settings" size={24} color={Colors.textSecondary} />}
          onPress={() => router.push("/admin-settings")}
        />
      </ScrollView>
    </View>
  );
}

function StatCard({ label, value, icon, bg }: { label: string; value: number; icon: React.ReactNode; bg: string }) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}>
      {icon}
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ActionCard({
  title,
  subtitle,
  icon,
  onPress,
  badge,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  onPress: () => void;
  badge?: number;
}) {
  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [
        styles.actionCard,
        { opacity: pressed ? 0.92 : 1 },
      ]}
    >
      <View style={styles.actionIcon}>{icon}</View>
      <View style={styles.actionText}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionSubtitle}>{subtitle}</Text>
      </View>
      {badge !== undefined && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: Colors.white,
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: "flex-start",
    gap: 4,
  },
  statValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.text,
    marginTop: 4,
  },
  statLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  shareAppBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#25D366",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 8,
    marginBottom: 4,
    gap: 10,
  },
  shareAppText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.white,
    flex: 1,
  },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 18,
    color: Colors.text,
    marginTop: 12,
    marginBottom: 12,
  },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: { flex: 1, marginLeft: 14 },
  actionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.text,
  },
  actionSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    backgroundColor: Colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    marginRight: 8,
  },
  badgeText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: Colors.white,
  },
});
