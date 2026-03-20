import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  FlatList,
  RefreshControl,
  Alert,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
import {
  getOpenJobs,
  getActiveProfiles,
  deleteJob,
  isAdminLoggedIn,
  getMasjidSession,
  JobVacancy,
  JOB_ROLES,
  JobRole,
} from "@/lib/storage";

type TabType = "vacancies" | "seekers";

const ROLE_ICONS: Record<JobRole, string> = {
  Aalim: "book",
  Hafiz: "book-open-variant",
  Qari: "microphone-variant",
  Mufti: "scale-balance",
  Muezzin: "bullhorn",
};

export default function JobsScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [tab, setTab] = useState<TabType>("vacancies");
  const [jobs, setJobs] = useState<JobVacancy[]>([]);
  const [profileCount, setProfileCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [roleFilter, setRoleFilter] = useState<"all" | JobRole>("all");
  const [isAuth, setIsAuth] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isMasjid, setIsMasjid] = useState(false);
  const [myMasjidId, setMyMasjidId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [jobData, profileData, admin, masjidSession] = await Promise.all([
      getOpenJobs(),
      getActiveProfiles(),
      isAdminLoggedIn(),
      getMasjidSession(),
    ]);
    setJobs(jobData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    setProfileCount(profileData.length);
    setIsAdmin(admin);
    setIsAuth(admin || !!masjidSession);
    setIsMasjid(!!masjidSession);
    setMyMasjidId(masjidSession?.masjidId ?? null);
  }, []);

  const isOwner = (job: JobVacancy) =>
    isAdmin || (!!myMasjidId && job.masjidId === myMasjidId);

  const handleEditJob = (job: JobVacancy) => {
    router.push({ pathname: "/job-post", params: { jobId: job.id } });
  };

  const handleDeleteJob = (job: JobVacancy) => {
    Alert.alert(
      "Delete Vacancy",
      `Delete the ${job.role} vacancy at ${job.masjidName}? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteJob(job.id);
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            load();
          },
        },
      ]
    );
  };

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filteredJobs = roleFilter === "all" ? jobs : jobs.filter(j => j.role === roleFilter);

  const handleApply = (job: JobVacancy) => {
    Alert.alert(
      "Apply for Position",
      `Position: ${job.role} at ${job.masjidName}\n\nCreate your job seeker profile so masjid authorities can find and contact you directly.\n\nAlternatively, contact the masjid to express interest.`,
      [
        { text: "Create Profile", onPress: () => router.push("/job-profile-create") },
        { text: "OK" },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Masjid Jobs</Text>
        {isAuth && tab === "vacancies" ? (
          <Pressable onPress={() => router.push("/job-post")} style={styles.headerBtn}>
            <Ionicons name="add-circle" size={26} color="#1976D2" />
          </Pressable>
        ) : (
          <View style={styles.headerBtn} />
        )}
      </View>

      <View style={styles.tabRow}>
        <Pressable
          onPress={() => setTab("vacancies")}
          style={[styles.tabBtn, tab === "vacancies" && styles.tabBtnActive]}
        >
          <Ionicons name="briefcase" size={18} color={tab === "vacancies" ? Colors.white : "#1976D2"} />
          <Text style={[styles.tabText, tab === "vacancies" && styles.tabTextActive]}>
            Vacancies ({jobs.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab("seekers")}
          style={[styles.tabBtn, tab === "seekers" && styles.tabBtnActive]}
        >
          <Ionicons name="people" size={18} color={tab === "seekers" ? Colors.white : "#1976D2"} />
          <Text style={[styles.tabText, tab === "seekers" && styles.tabTextActive]}>
            Job Seekers ({profileCount})
          </Text>
        </Pressable>
      </View>

      {tab === "vacancies" ? (
        <>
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
            data={filteredJobs}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.listContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16 }]}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#1976D2" />}
            scrollEnabled={!!filteredJobs.length}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="briefcase-outline" size={48} color={Colors.textMuted} />
                <Text style={styles.emptyText}>No job vacancies posted yet</Text>
                {isAuth && <Text style={styles.emptySubtext}>Tap + to post a vacancy</Text>}
              </View>
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.roleIconBox}>
                    <MaterialCommunityIcons
                      name={ROLE_ICONS[item.role] as any}
                      size={24}
                      color="#1976D2"
                    />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardRole}>{item.role}</Text>
                    <Text style={styles.cardMasjid}>{item.masjidName}</Text>
                    <Text style={styles.cardLocation}>{item.masjidCity}, {item.masjidState}</Text>
                  </View>
                </View>

                {item.description ? (
                  <Text style={styles.descText} numberOfLines={3}>{item.description}</Text>
                ) : null}

                <View style={styles.detailsRow}>
                  {item.salary ? (
                    <View style={styles.detailChip}>
                      <Ionicons name="cash-outline" size={14} color={Colors.success} />
                      <Text style={styles.detailText}>{item.salary}</Text>
                    </View>
                  ) : null}
                  {item.accommodation ? (
                    <View style={styles.detailChip}>
                      <Ionicons name="home-outline" size={14} color="#1976D2" />
                      <Text style={styles.detailText}>{item.accommodation}</Text>
                    </View>
                  ) : null}
                  {item.experience ? (
                    <View style={styles.detailChip}>
                      <Ionicons name="time-outline" size={14} color={Colors.warning} />
                      <Text style={styles.detailText}>{item.experience}</Text>
                    </View>
                  ) : null}
                </View>

                {isOwner(item) && (
                  <View style={styles.ownerActions}>
                    <Pressable
                      onPress={() => handleEditJob(item)}
                      style={({ pressed }) => [styles.editBtn, { opacity: pressed ? 0.75 : 1 }]}
                    >
                      <Ionicons name="pencil" size={15} color="#1976D2" />
                      <Text style={styles.editBtnText}>Edit</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleDeleteJob(item)}
                      style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.75 : 1 }]}
                    >
                      <Ionicons name="trash-outline" size={15} color={Colors.error} />
                      <Text style={styles.deleteBtnText}>Delete</Text>
                    </Pressable>
                  </View>
                )}

                <View style={styles.cardFooter}>
                  <Text style={styles.postedDate}>
                    {new Date(item.createdAt).toLocaleDateString()}
                  </Text>
                  {!isOwner(item) && (
                    <Pressable
                      onPress={() => handleApply(item)}
                      style={({ pressed }) => [styles.applyBtn, { opacity: pressed ? 0.85 : 1 }]}
                    >
                      <Ionicons name="send" size={16} color={Colors.white} />
                      <Text style={styles.applyBtnText}>Apply</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            )}
          />
        </>
      ) : (
        <View style={styles.seekersContainer}>
          <View style={styles.seekersContent}>
            <Ionicons name="people" size={48} color={Colors.textMuted} />
            <Text style={styles.seekersTitle}>{profileCount} Active Job Seekers</Text>
            <Text style={styles.seekersDesc}>
              Browse profiles of qualified Aalim, Hafiz, Qari, Mufti, and Muezzin looking for positions at masjids.
            </Text>
            <Pressable
              onPress={() => router.push("/job-profiles")}
              style={({ pressed }) => [styles.viewProfilesBtn, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Ionicons name="list" size={20} color={Colors.white} />
              <Text style={styles.viewProfilesBtnText}>View All Profiles</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/job-profile-create")}
              style={({ pressed }) => [styles.createProfileBtn, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Ionicons name="person-add" size={20} color="#1976D2" />
              <Text style={styles.createProfileBtnText}>Create Your Profile</Text>
            </Pressable>
          </View>
        </View>
      )}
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
  tabRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 10,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: "#BBDEFB",
  },
  tabBtnActive: { backgroundColor: "#1976D2", borderColor: "#1976D2" },
  tabText: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#1976D2" },
  tabTextActive: { color: Colors.white },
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
  roleIconBox: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: "#E3F2FD",
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1 },
  cardRole: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.text },
  cardMasjid: { fontFamily: "Inter_500Medium", fontSize: 13, color: "#1976D2", marginTop: 1 },
  cardLocation: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  descText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 10,
    lineHeight: 18,
  },
  detailsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  detailChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  detailText: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.text },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  postedDate: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textMuted },
  applyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#1976D2",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  applyBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.white },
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
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 10 },
  emptyText: { fontFamily: "Inter_500Medium", fontSize: 15, color: Colors.textMuted },
  emptySubtext: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textMuted },
  seekersContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
  seekersContent: { alignItems: "center", gap: 12 },
  seekersTitle: { fontFamily: "Inter_600SemiBold", fontSize: 18, color: Colors.text },
  seekersDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  viewProfilesBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#1976D2",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  viewProfilesBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.white },
  createProfileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: "#1976D2",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  createProfileBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: "#1976D2" },
});
