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
import { getMasjidSession, getMasjidById, getNikahsByMasjid, masjidLogout, Masjid, NikahRegistration } from "@/lib/storage";

export default function MasjidDashboardScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [masjid, setMasjid] = useState<Masjid | null>(null);
  const [nikahs, setNikahs] = useState<NikahRegistration[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const session = await getMasjidSession();
    if (!session) {
      router.replace("/masjid-login");
      return;
    }
    const m = await getMasjidById(session.id);
    if (m) setMasjid(m);
    const n = await getNikahsByMasjid(session.masjidId);
    setNikahs(n);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await masjidLogout();
          router.replace("/");
        },
      },
    ]);
  };

  const activeNikahs = nikahs.filter(n => n.status === "active").length;
  const divorcedNikahs = nikahs.filter(n => n.status === "divorced").length;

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
          <Text style={styles.headerTitle} numberOfLines={1}>{masjid?.name || "Masjid Dashboard"}</Text>
          <Pressable onPress={handleLogout} style={styles.headerBtn}>
            <Ionicons name="log-out-outline" size={24} color={Colors.white} />
          </Pressable>
        </View>
        {masjid && (
          <Text style={styles.headerSubtitle}>ID: {masjid.masjidId}</Text>
        )}
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
      >
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: Colors.primaryLight }]}>
            <Text style={styles.statValue}>{nikahs.length}</Text>
            <Text style={styles.statLabel}>Total Nikahs</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: Colors.successLight }]}>
            <Text style={styles.statValue}>{activeNikahs}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: Colors.warningLight }]}>
            <Text style={styles.statValue}>{divorcedNikahs}</Text>
            <Text style={styles.statLabel}>Divorced</Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/nikah-register");
          }}
          style={({ pressed }) => [styles.registerNikahBtn, { opacity: pressed ? 0.9 : 1 }]}
        >
          <LinearGradient
            colors={["#0D6B3F", "#0A5632"]}
            style={styles.registerNikahGradient}
          >
            <Ionicons name="add-circle" size={24} color={Colors.white} />
            <Text style={styles.registerNikahText}>Register New Nikah</Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => router.push("/nikah-list")}
          style={({ pressed }) => [styles.actionCard, { opacity: pressed ? 0.9 : 1 }]}
        >
          <Ionicons name="document-text" size={24} color={Colors.accent} />
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>View All Nikahs</Text>
            <Text style={styles.actionSubtitle}>{nikahs.length} registrations</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/matrimony")}
          style={({ pressed }) => [styles.actionCard, { opacity: pressed ? 0.9 : 1 }]}
        >
          <Ionicons name="heart-half" size={24} color="#D32F2F" />
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>Matrimony</Text>
            <Text style={styles.actionSubtitle}>Marriage proposals</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/jobs")}
          style={({ pressed }) => [styles.actionCard, { opacity: pressed ? 0.9 : 1 }]}
        >
          <Ionicons name="briefcase" size={24} color="#1976D2" />
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>Post Job Vacancies</Text>
            <Text style={styles.actionSubtitle}>Aalim, Hafiz, Qari, Mufti, Muezzin</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={() => router.push("/donate")}
          style={({ pressed }) => [styles.actionCard, { opacity: pressed ? 0.9 : 1 }]}
        >
          <Ionicons name="heart-circle" size={24} color="#E65100" />
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>Donations</Text>
            <Text style={styles.actionSubtitle}>
              {masjid?.donationUpiId ? `UPI: ${masjid.donationUpiId}` : "Set up donation UPI via admin"}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
        </Pressable>

        {nikahs.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Registrations</Text>
            {nikahs.slice(-3).reverse().map((nikah) => (
              <Pressable
                key={nikah.id}
                style={styles.nikahCard}
                onPress={() => router.push({ pathname: "/certificate/[id]", params: { id: nikah.certificateId } })}
              >
                <View style={styles.nikahCardHeader}>
                  <Text style={styles.nikahCertId}>{nikah.certificateId}</Text>
                  <View style={[styles.statusBadge, {
                    backgroundColor: nikah.status === "active" ? Colors.successLight : Colors.errorLight
                  }]}>
                    <Text style={[styles.statusText, {
                      color: nikah.status === "active" ? Colors.success : Colors.error
                    }]}>{nikah.status}</Text>
                  </View>
                </View>
                <Text style={styles.nikahNames}>{nikah.groom.name} & {nikah.bride.name}</Text>
                <Text style={styles.nikahDate}>{new Date(nikah.dateOfNikah).toLocaleDateString()}</Text>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 18, color: Colors.white, flex: 1, textAlign: "center" },
  headerSubtitle: { fontFamily: "Inter_500Medium", fontSize: 13, color: "rgba(255,255,255,0.7)", textAlign: "center", marginTop: 4 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  statCard: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center" },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 24, color: Colors.text },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  registerNikahBtn: { borderRadius: 16, overflow: "hidden", marginBottom: 12 },
  registerNikahGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
  },
  registerNikahText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.white },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: 14,
  },
  actionText: { flex: 1 },
  actionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.text },
  actionSubtitle: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  sectionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.text, marginBottom: 12 },
  nikahCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  nikahCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  nikahCertId: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: Colors.primary },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  statusText: { fontFamily: "Inter_500Medium", fontSize: 11, textTransform: "capitalize" },
  nikahNames: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.text },
  nikahDate: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
});
