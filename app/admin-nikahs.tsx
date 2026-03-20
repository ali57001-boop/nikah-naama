import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  FlatList,
  RefreshControl,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { getAllNikahs, NikahRegistration } from "@/lib/storage";

export default function AdminNikahsScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [nikahs, setNikahs] = useState<NikahRegistration[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await getAllNikahs();
    setNikahs(data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>All Nikah Registrations</Text>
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
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => router.push({ pathname: "/certificate/[id]", params: { id: item.certificateId } })}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.certId}>{item.certificateId}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    router.push({ pathname: "/admin-edit-nikah", params: { nikahId: item.id } });
                  }}
                  style={styles.editBtn}
                >
                  <Ionicons name="create-outline" size={16} color={Colors.primary} />
                </Pressable>
                <View style={[styles.statusBadge, {
                  backgroundColor: item.status === "active" ? Colors.successLight : Colors.errorLight
                }]}>
                  <Text style={[styles.statusText, {
                    color: item.status === "active" ? Colors.success : Colors.error
                  }]}>{item.status}</Text>
                </View>
              </View>
            </View>
            <View style={styles.coupleRow}>
              <View style={styles.personCol}>
                <Text style={styles.personLabel}>Groom</Text>
                <Text style={styles.personName}>{item.groom.name}</Text>
              </View>
              <Ionicons name="heart" size={16} color={Colors.error} />
              <View style={[styles.personCol, { alignItems: "flex-end" }]}>
                <Text style={styles.personLabel}>Bride</Text>
                <Text style={styles.personName}>{item.bride.name}</Text>
              </View>
            </View>
            <View style={styles.cardFooter}>
              <Text style={styles.cardMeta}>{item.masjidName}</Text>
              <Text style={styles.cardMeta}>{new Date(item.dateOfNikah).toLocaleDateString()}</Text>
            </View>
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
  coupleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  personCol: { flex: 1 },
  personLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textMuted, marginBottom: 2 },
  personName: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.text },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: Colors.borderLight, paddingTop: 10 },
  cardMeta: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary },
  editBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 15, color: Colors.textMuted },
});
