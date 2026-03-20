import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { getMasjidById, isAdminLoggedIn, updateMasjidDonationUpi, Masjid } from "@/lib/storage";

export default function MasjidDetailScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const { id } = useLocalSearchParams<{ id: string }>();
  const [masjid, setMasjid] = useState<Masjid | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [editingUpi, setEditingUpi] = useState(false);
  const [upiValue, setUpiValue] = useState("");

  useEffect(() => {
    (async () => {
      if (id) {
        const data = await getMasjidById(id);
        if (data) {
          setMasjid(data);
          setUpiValue(data.donationUpiId || "");
        }
      }
      const admin = await isAdminLoggedIn();
      setIsAdmin(admin);
      setLoading(false);
    })();
  }, [id]);

  const handleSaveUpi = async () => {
    if (!masjid) return;
    const updated = await updateMasjidDonationUpi(masjid.id, upiValue.trim());
    if (updated) {
      setMasjid(updated);
      setEditingUpi(false);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "UPI Updated",
        upiValue.trim()
          ? `Donation UPI ID set to: ${upiValue.trim()}\n\nThis masjid will now appear in the Donate section.`
          : "Donation UPI ID has been removed. This masjid will not appear in the Donate section."
      );
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!masjid) {
    return (
      <View style={[styles.container, styles.centered]}>
        <MaterialCommunityIcons name="mosque" size={48} color={Colors.textMuted} />
        <Text style={styles.errorText}>Masjid not found</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const statusColor = masjid.status === "approved" ? Colors.success : masjid.status === "pending" ? Colors.warning : Colors.error;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Masjid Details</Text>
        <View style={styles.headerBtn} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}
      >
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons name="mosque" size={28} color={Colors.primary} />
            <View style={styles.cardHeaderText}>
              <Text style={styles.masjidName}>{masjid.name}</Text>
              <Text style={styles.masjidId}>ID: {masjid.masjidId}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusColor + "18" }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>{masjid.status}</Text>
            </View>
          </View>

          <View style={styles.detailsGroup}>
            <DetailItem icon="location" label="Address" value={`${masjid.address}, ${masjid.city}, ${masjid.state} - ${masjid.pin}`} />
            <DetailItem icon="call" label="Phone" value={masjid.phone} />
            <DetailItem icon="mail" label="Email" value={masjid.email} />
            <DetailItem icon="key" label="Password" value={masjid.password} />
            <DetailItem icon="calendar" label="Registered" value={new Date(masjid.createdAt).toLocaleDateString()} />
            {masjid.subscriptionExpiry && (
              <DetailItem icon="time" label="Subscription Expiry" value={new Date(masjid.subscriptionExpiry).toLocaleDateString()} />
            )}
          </View>
        </View>

        <View style={styles.donationCard}>
          <View style={styles.donationHeader}>
            <Ionicons name="wallet" size={22} color="#E65100" />
            <Text style={styles.donationTitle}>Donation UPI</Text>
            {isAdmin && !editingUpi && (
              <Pressable
                onPress={() => setEditingUpi(true)}
                style={styles.editUpiBtn}
              >
                <Ionicons name="pencil" size={16} color="#E65100" />
                <Text style={styles.editUpiBtnText}>
                  {masjid.donationUpiId ? "Edit" : "Set UPI"}
                </Text>
              </Pressable>
            )}
          </View>

          {editingUpi && isAdmin ? (
            <View style={styles.upiEditForm}>
              <Text style={styles.upiEditLabel}>Enter Donation UPI ID</Text>
              <TextInput
                style={styles.upiEditInput}
                value={upiValue}
                onChangeText={setUpiValue}
                placeholder="e.g., masjid@upi or 98xxx@ybl"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                autoFocus
              />
              <Text style={styles.upiEditHint}>
                This UPI ID will be used to receive donations from users. Leave empty to disable donations for this masjid.
              </Text>
              <View style={styles.upiEditActions}>
                <Pressable
                  onPress={() => { setEditingUpi(false); setUpiValue(masjid.donationUpiId || ""); }}
                  style={styles.upiCancelBtn}
                >
                  <Text style={styles.upiCancelText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleSaveUpi}
                  style={({ pressed }) => [styles.upiSaveBtn, { opacity: pressed ? 0.85 : 1 }]}
                >
                  <Ionicons name="checkmark" size={18} color={Colors.white} />
                  <Text style={styles.upiSaveText}>Save UPI</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.upiDisplay}>
              {masjid.donationUpiId ? (
                <>
                  <Text style={styles.upiIdValue}>{masjid.donationUpiId}</Text>
                  <View style={styles.upiActiveBadge}>
                    <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
                    <Text style={styles.upiActiveText}>Active</Text>
                  </View>
                </>
              ) : (
                <Text style={styles.upiNotSet}>
                  {isAdmin ? "No donation UPI set. Tap Edit to configure." : "Not configured"}
                </Text>
              )}
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>Committee Members ({masjid.committee.length})</Text>
        {masjid.committee.map((member, index) => (
          <View key={index} style={styles.memberCard}>
            <View style={styles.memberHeader}>
              <MaterialCommunityIcons name="account-circle" size={20} color={Colors.primary} />
              <Text style={styles.memberRole}>{member.role}</Text>
            </View>
            <View style={styles.memberDetails}>
              <Text style={styles.memberName}>{member.name}</Text>
              <Text style={styles.memberInfo}>Aadhaar: {member.aadhaar}</Text>
              <Text style={styles.memberInfo}>{member.phone} | {member.email}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function DetailItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.detailItem}>
      <Ionicons name={icon as any} size={18} color={Colors.textMuted} />
      <View style={styles.detailText}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  centered: { alignItems: "center", justifyContent: "center", gap: 12 },
  errorText: { fontFamily: "Inter_500Medium", fontSize: 16, color: Colors.textMuted },
  backBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10 },
  backBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.white },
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
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: 16,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  cardHeaderText: { flex: 1, marginLeft: 12 },
  masjidName: { fontFamily: "Inter_700Bold", fontSize: 18, color: Colors.text },
  masjidId: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.primary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontFamily: "Inter_500Medium", fontSize: 12, textTransform: "capitalize" as const },
  detailsGroup: { gap: 12 },
  detailItem: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  detailText: { flex: 1 },
  detailLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textMuted },
  detailValue: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.text, marginTop: 1 },
  donationCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E65100" + "20",
    marginBottom: 20,
  },
  donationHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  donationTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.text, flex: 1 },
  editUpiBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFF3E0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  editUpiBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: "#E65100" },
  upiDisplay: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  upiIdValue: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.text },
  upiActiveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  upiActiveText: { fontFamily: "Inter_500Medium", fontSize: 11, color: Colors.success },
  upiNotSet: { fontFamily: "Inter_400Regular", fontSize: 14, color: Colors.textMuted },
  upiEditForm: { gap: 10 },
  upiEditLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary },
  upiEditInput: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  upiEditHint: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },
  upiEditActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  upiCancelBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  upiCancelText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary },
  upiSaveBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#E65100",
  },
  upiSaveText: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: Colors.white },
  sectionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.text, marginBottom: 12 },
  memberCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  memberHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  memberRole: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: Colors.primary },
  memberDetails: { paddingLeft: 28 },
  memberName: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.text },
  memberInfo: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
});
