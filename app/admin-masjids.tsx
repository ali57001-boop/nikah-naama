import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  FlatList,
  Alert,
  RefreshControl,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { getAllMasjids, approveMasjid, rejectMasjid, Masjid } from "@/lib/storage";
import { shareCredentialsViaWhatsApp } from "@/lib/whatsapp";

export default function AdminMasjidsScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");

  const loadMasjids = useCallback(async () => {
    const data = await getAllMasjids();
    setMasjids(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  }, []);

  useFocusEffect(useCallback(() => { loadMasjids(); }, [loadMasjids]));

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMasjids();
    setRefreshing(false);
  };

  const handleApprove = (masjid: Masjid) => {
    Alert.alert(
      "Approve Masjid",
      `Approve "${masjid.name}"? This will activate their account.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          onPress: async () => {
            await approveMasjid(masjid.id);
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert(
              "Approved",
              `Masjid ID: ${masjid.masjidId}\nPassword: ${masjid.password}\n\nShare credentials via WhatsApp?`,
              [
                { text: "Later", style: "cancel" },
                {
                  text: "Share via WhatsApp",
                  onPress: () => shareCredentialsViaWhatsApp(masjid.name, masjid.masjidId, masjid.password, masjid.phone || undefined),
                },
              ]
            );
            loadMasjids();
          },
        },
      ]
    );
  };

  const handleReject = (masjid: Masjid) => {
    Alert.alert("Reject Masjid", `Reject "${masjid.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reject",
        style: "destructive",
        onPress: async () => {
          await rejectMasjid(masjid.id);
          loadMasjids();
        },
      },
    ]);
  };

  const filtered = masjids.filter(m => filter === "all" || m.status === filter);

  const statusColor = (status: string) => {
    switch (status) {
      case "pending": return Colors.warning;
      case "approved": return Colors.success;
      case "rejected": return Colors.error;
      default: return Colors.textMuted;
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Manage Masjids</Text>
          <View style={styles.headerBtn} />
        </View>
        <View style={styles.filterRow}>
          {(["all", "pending", "approved", "rejected"] as const).map(f => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        scrollEnabled={!!filtered.length}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="mosque" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No masjids found</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push({ pathname: "/masjid-detail/[id]", params: { id: item.id } })}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <MaterialCommunityIcons name="mosque" size={20} color={Colors.primary} />
                <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusColor(item.status) + "18" }]}>
                <Text style={[styles.statusText, { color: statusColor(item.status) }]}>{item.status}</Text>
              </View>
            </View>
            <Text style={styles.cardId}>ID: {item.masjidId}</Text>
            <Text style={styles.cardDetail}>{item.city}, {item.state}</Text>
            <Text style={styles.cardDetail}>{item.phone}</Text>

            {item.status === "pending" && (
              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => handleApprove(item)}
                  style={[styles.actionBtn, styles.approveBtn]}
                >
                  <Ionicons name="checkmark" size={18} color={Colors.white} />
                  <Text style={styles.actionBtnText}>Approve</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleReject(item)}
                  style={[styles.actionBtn, styles.rejectBtn]}
                >
                  <Ionicons name="close" size={18} color={Colors.error} />
                  <Text style={[styles.actionBtnText, { color: Colors.error }]}>Reject</Text>
                </Pressable>
              </View>
            )}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 12, backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: Colors.text },
  filterRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  filterBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: Colors.surfaceElevated },
  filterBtnActive: { backgroundColor: Colors.primary },
  filterText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary },
  filterTextActive: { color: Colors.white },
  listContent: { padding: 20 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 },
  cardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.text, flex: 1 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  statusText: { fontFamily: "Inter_500Medium", fontSize: 11, textTransform: "capitalize" },
  cardId: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.primary, marginBottom: 4 },
  cardDetail: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textSecondary, marginBottom: 2 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  approveBtn: { backgroundColor: Colors.primary },
  rejectBtn: { backgroundColor: Colors.errorLight, borderWidth: 1, borderColor: Colors.error + "30" },
  actionBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.white },
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 15, color: Colors.textMuted },
});
