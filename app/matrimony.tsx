import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  FlatList,
  RefreshControl,
  Image,
  Alert,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import {
  getActiveProposals,
  deleteProposal,
  isAdminLoggedIn,
  getMasjidSession,
  MatrimonyProposal,
} from "@/lib/storage";

export default function MatrimonyScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [proposals, setProposals] = useState<MatrimonyProposal[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"all" | "male" | "female">("all");
  const [isAuth, setIsAuth] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myMasjidId, setMyMasjidId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const data = await getActiveProposals();
    setProposals(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    const admin = await isAdminLoggedIn();
    const masjid = await getMasjidSession();
    setIsAdmin(admin);
    setIsAuth(admin || !!masjid);
    setMyMasjidId(masjid?.masjidId ?? null);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filtered = filter === "all" ? proposals : proposals.filter(p => p.gender === filter);

  const isOwner = (item: MatrimonyProposal) =>
    isAdmin || (!!myMasjidId && item.masjidId === myMasjidId);

  const handleInterest = (proposal: MatrimonyProposal) => {
    Alert.alert(
      "Express Interest",
      "To protect privacy, contact information is shared only after verification by the masjid authorities or admin.\n\nPlease contact the masjid or admin to express your interest and they will share the details after verification.",
      [{ text: "OK" }]
    );
  };

  const handleEdit = (item: MatrimonyProposal) => {
    router.push({ pathname: "/matrimony-add", params: { proposalId: item.id } });
  };

  const handleDelete = (item: MatrimonyProposal) => {
    Alert.alert(
      "Delete Proposal",
      `Delete the proposal for ${item.name}? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteProposal(item.id);
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            load();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Matrimony</Text>
        {isAuth ? (
          <Pressable onPress={() => router.push("/matrimony-add")} style={styles.headerBtn}>
            <Ionicons name="add-circle" size={26} color={Colors.primary} />
          </Pressable>
        ) : (
          <View style={styles.headerBtn} />
        )}
      </View>

      <View style={styles.filterRow}>
        {(["all", "male", "female"] as const).map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.filterChip, filter === f && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === "all" ? "All" : f === "male" ? "Groom" : "Bride"}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        scrollEnabled={!!filtered.length}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="heart-plus-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No marriage proposals yet</Text>
            {isAuth && <Text style={styles.emptySubtext}>Tap + to add a proposal</Text>}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              {item.photo ? (
                <Image source={{ uri: item.photo }} style={styles.cardPhoto} />
              ) : (
                <View style={[styles.cardPhotoPlaceholder, { backgroundColor: item.gender === "male" ? Colors.primaryLight : "#FFF0F0" }]}>
                  <Ionicons name="person" size={24} color={item.gender === "male" ? Colors.primary : "#D32F2F"} />
                </View>
              )}
              <View style={styles.cardInfo}>
                <Text style={styles.cardName}>{item.name}</Text>
                <Text style={styles.cardMeta}>{item.age} years | {item.city}, {item.state}</Text>
                <Text style={styles.cardMeta}>{item.education}</Text>
                <Text style={styles.cardMeta}>{item.occupation}</Text>
              </View>
              <View style={[styles.genderBadge, { backgroundColor: item.gender === "male" ? Colors.primaryLight : "#FFF0F0" }]}>
                <Text style={[styles.genderText, { color: item.gender === "male" ? Colors.primary : "#D32F2F" }]}>
                  {item.gender === "male" ? "Groom" : "Bride"}
                </Text>
              </View>
            </View>

            {item.about ? (
              <Text style={styles.aboutText} numberOfLines={3}>{item.about}</Text>
            ) : null}

            {isOwner(item) && (
              <View style={styles.ownerActions}>
                <Pressable
                  onPress={() => handleEdit(item)}
                  style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.75 : 1 }]}
                >
                  <Ionicons name="pencil" size={15} color={Colors.primary} />
                  <Text style={styles.editBtnText}>Edit</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleDelete(item)}
                  style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.75 : 1 }]}
                >
                  <Ionicons name="trash-outline" size={15} color={Colors.error} />
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.cardFooter}>
              <View style={styles.postedBy}>
                <MaterialCommunityIcons name={item.postedBy === "admin" ? "shield-check" : "mosque"} size={14} color={Colors.textMuted} />
                <Text style={styles.postedByText}>
                  {item.postedBy === "admin" ? "Admin" : item.masjidName || "Masjid"}
                </Text>
              </View>
              {!isOwner(item) && (
                <Pressable
                  onPress={() => handleInterest(item)}
                  style={({ pressed }) => [styles.interestBtn, { opacity: pressed ? 0.85 : 1 }]}
                >
                  <Ionicons name="heart-outline" size={16} color={Colors.white} />
                  <Text style={styles.interestBtnText}>Express Interest</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: Colors.text },
  filterRow: { flexDirection: "row", paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary },
  filterTextActive: { color: Colors.white },
  listContent: { paddingHorizontal: 20 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  cardTop: { flexDirection: "row", gap: 12 },
  cardPhoto: { width: 60, height: 60, borderRadius: 30, borderWidth: 1, borderColor: Colors.border },
  cardPhotoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1 },
  cardName: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.text },
  cardMeta: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  genderBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, alignSelf: "flex-start" },
  genderText: { fontFamily: "Inter_500Medium", fontSize: 11 },
  aboutText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 10,
    lineHeight: 18,
  },
  ownerActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  editBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.primary },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.errorLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  deleteBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.error },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  postedBy: { flexDirection: "row", alignItems: "center", gap: 4 },
  postedByText: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textMuted },
  interestBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  interestBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.white },
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 10 },
  emptyText: { fontFamily: "Inter_500Medium", fontSize: 15, color: Colors.textMuted },
  emptySubtext: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textMuted },
});
