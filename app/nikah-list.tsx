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
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { getMasjidSession, getNikahsByMasjid, markDivorce, NikahRegistration } from "@/lib/storage";

export default function NikahListScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [nikahs, setNikahs] = useState<NikahRegistration[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const session = await getMasjidSession();
    if (!session) return;
    const data = await getNikahsByMasjid(session.masjidId);
    setNikahs(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleMarkDivorce = (nikah: NikahRegistration) => {
    Alert.alert(
      "Mark Divorce",
      `Mark divorce for ${nikah.groom.name} & ${nikah.bride.name}?\n\nThis will allow both parties to remarry.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm Divorce",
          style: "destructive",
          onPress: async () => {
            await markDivorce(nikah.id);
            if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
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
        <Text style={styles.headerTitle}>Nikah Registrations</Text>
        <View style={styles.headerBtn} />
      </View>

      <FlatList
        data={nikahs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        scrollEnabled={!!nikahs.length}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No nikah registrations yet</Text>
            <Pressable
              onPress={() => router.push("/nikah-register")}
              style={styles.emptyButton}
            >
              <Text style={styles.emptyButtonText}>Register New Nikah</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push({ pathname: "/certificate/[id]", params: { id: item.certificateId } })}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.certId}>{item.certificateId}</Text>
              <View style={[styles.statusBadge, {
                backgroundColor: item.status === "active" ? Colors.successLight : Colors.errorLight
              }]}>
                <Text style={[styles.statusText, {
                  color: item.status === "active" ? Colors.success : Colors.error
                }]}>{item.status}</Text>
              </View>
            </View>

            <View style={styles.coupleInfo}>
              <View style={styles.personCol}>
                <Text style={styles.personLabel}>Groom</Text>
                <Text style={styles.personName}>{item.groom.name}</Text>
                <Text style={styles.personDetail}>S/o {item.groom.fatherName}</Text>
              </View>
              <Ionicons name="heart" size={16} color={Colors.error} />
              <View style={[styles.personCol, { alignItems: "flex-end" }]}>
                <Text style={styles.personLabel}>Bride</Text>
                <Text style={styles.personName}>{item.bride.name}</Text>
                <Text style={styles.personDetail}>D/o {item.bride.fatherName}</Text>
              </View>
            </View>

            <View style={styles.cardMeta}>
              <Text style={styles.metaText}>{new Date(item.dateOfNikah).toLocaleDateString()}</Text>
              <Text style={styles.metaText}>Mahr: Rs. {item.mahr}</Text>
            </View>

            {item.status === "active" && (
              <Pressable
                onPress={() => handleMarkDivorce(item)}
                style={styles.divorceBtn}
              >
                <Ionicons name="alert-circle" size={16} color={Colors.error} />
                <Text style={styles.divorceBtnText}>Mark Divorce</Text>
              </Pressable>
            )}
          </Pressable>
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
  listContent: { padding: 20 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  certId: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.primary },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  statusText: { fontFamily: "Inter_500Medium", fontSize: 11, textTransform: "capitalize" },
  coupleInfo: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  personCol: { flex: 1 },
  personLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textMuted, marginBottom: 2 },
  personName: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.text },
  personDetail: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  cardMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 10,
  },
  metaText: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary },
  divorceBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.errorLight,
    borderWidth: 1,
    borderColor: Colors.error + "25",
  },
  divorceBtnText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.error },
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 15, color: Colors.textMuted },
  emptyButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 8,
  },
  emptyButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.white },
});
