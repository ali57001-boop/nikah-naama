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
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import {
  getActiveProfiles,
  deleteProfile,
  isAdminLoggedIn,
  getMasjidSession,
  JobProfile,
  JOB_ROLES,
  JobRole,
} from "@/lib/storage";

const ROLE_ICONS: Record<JobRole, string> = {
  Aalim: "book",
  Hafiz: "book-open-variant",
  Qari: "microphone-variant",
  Mufti: "scale-balance",
  Muezzin: "bullhorn",
};

export default function JobProfilesScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [profiles, setProfiles] = useState<JobProfile[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [roleFilter, setRoleFilter] = useState<"all" | JobRole>("all");
  const [isAuth, setIsAuth] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myMasjidId, setMyMasjidId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const data = await getActiveProfiles();
    setProfiles(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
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

  const filtered = roleFilter === "all" ? profiles : profiles.filter(p => p.role === roleFilter);

  const isOwner = (profile: JobProfile) =>
    isAdmin || (!!myMasjidId && profile.masjidId === myMasjidId);

  const handleEditProfile = (profile: JobProfile) => {
    router.push({ pathname: "/job-profile-create", params: { profileId: profile.id } });
  };

  const handleDeleteProfile = (profile: JobProfile) => {
    Alert.alert(
      "Delete Profile",
      `Delete the profile for ${profile.name}? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteProfile(profile.id);
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            load();
          },
        },
      ]
    );
  };

  const handleContact = (profile: JobProfile) => {
    if (!isAuth) {
      Alert.alert(
        "Login Required",
        "Only masjid authorities and admin can view contact details of job seekers. Please login first.",
        [{ text: "OK" }]
      );
      return;
    }
    Alert.alert(
      `Contact ${profile.name}`,
      `Role: ${profile.role}\n\nPhone: ${profile.phone}${profile.email ? `\nEmail: ${profile.email}` : ""}\n\nProfile ID: ${profile.profileId}`,
      [{ text: "OK" }]
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Job Seekers</Text>
        <Pressable onPress={() => router.push("/job-profile-create")} style={styles.headerBtn}>
          <Ionicons name="person-add" size={22} color="#1976D2" />
        </Pressable>
      </View>

      <View style={styles.filterRow}>
        <Pressable
          onPress={() => setRoleFilter("all")}
          style={[styles.filterChip, roleFilter === "all" && styles.filterChipActive]}
        >
          <Text style={[styles.filterText, roleFilter === "all" && styles.filterTextActive]}>All</Text>
        </Pressable>
        {JOB_ROLES.map((role) => (
          <Pressable
            key={role}
            onPress={() => setRoleFilter(role)}
            style={[styles.filterChip, roleFilter === role && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, roleFilter === role && styles.filterTextActive]}>{role}</Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1976D2" />}
        scrollEnabled={!!filtered.length}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No job seeker profiles yet</Text>
            <Pressable
              onPress={() => router.push("/job-profile-create")}
              style={({ pressed }) => [styles.createBtn, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Text style={styles.createBtnText}>Create Your Profile</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              {item.photo ? (
                <Image source={{ uri: item.photo }} style={styles.cardPhoto} />
              ) : (
                <View style={styles.cardPhotoPlaceholder}>
                  <Ionicons name="person" size={24} color="#1976D2" />
                </View>
              )}
              <View style={styles.cardInfo}>
                <Text style={styles.cardName}>{item.name}</Text>
                <Text style={styles.cardMeta}>{item.age} years | {item.currentCity}, {item.currentState}</Text>
                <View style={styles.roleBadge}>
                  <MaterialCommunityIcons name={ROLE_ICONS[item.role] as any} size={14} color="#1976D2" />
                  <Text style={styles.roleBadgeText}>{item.role}</Text>
                </View>
              </View>
            </View>

            <View style={styles.qualRow}>
              <Ionicons name="school-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.qualText}>{item.qualification}</Text>
            </View>
            {item.experience ? (
              <View style={styles.qualRow}>
                <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
                <Text style={styles.qualText}>{item.experience}</Text>
              </View>
            ) : null}
            {item.about ? (
              <Text style={styles.aboutText} numberOfLines={3}>{item.about}</Text>
            ) : null}

            {isOwner(item) && (
              <View style={styles.ownerActions}>
                <Pressable
                  onPress={() => handleEditProfile(item)}
                  style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.75 : 1 }]}
                >
                  <Ionicons name="pencil" size={15} color="#1976D2" />
                  <Text style={styles.editBtnText}>Edit</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleDeleteProfile(item)}
                  style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.75 : 1 }]}
                >
                  <Ionicons name="trash-outline" size={15} color={Colors.error} />
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.cardFooter}>
              <Text style={styles.profileId}>{item.profileId}</Text>
              {!isOwner(item) && (
                <Pressable
                  onPress={() => handleContact(item)}
                  style={({ pressed }) => [styles.contactBtn, { opacity: pressed ? 0.85 : 1 }]}
                >
                  <Ionicons name="call" size={16} color={Colors.white} />
                  <Text style={styles.contactBtnText}>Contact</Text>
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
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 6,
    flexWrap: "wrap",
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: "#1976D2", borderColor: "#1976D2" },
  filterText: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.textSecondary },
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
  cardTop: { flexDirection: "row", gap: 12, alignItems: "center" },
  cardPhoto: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: Colors.border },
  cardPhotoPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#E3F2FD",
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1 },
  cardName: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.text },
  cardMeta: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  roleBadgeText: { fontFamily: "Inter_500Medium", fontSize: 11, color: "#1976D2" },
  qualRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  qualText: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textSecondary, flex: 1 },
  aboutText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 8,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  profileId: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textMuted },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#1976D2",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  contactBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.white },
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
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  editBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#1976D2" },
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
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: { fontFamily: "Inter_500Medium", fontSize: 15, color: Colors.textMuted },
  createBtn: {
    backgroundColor: "#1976D2",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  createBtnText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.white },
});
