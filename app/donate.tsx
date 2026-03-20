import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  FlatList,
  RefreshControl,
  TextInput,
  Alert,
  Linking,
  Share,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { getApprovedMasjidsWithDonation, Masjid } from "@/lib/storage";
import { shareDonationReceipt } from "@/lib/whatsapp";

export default function DonateScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedMasjid, setSelectedMasjid] = useState<Masjid | null>(null);
  const [amount, setAmount] = useState("");

  const load = useCallback(async () => {
    const data = await getApprovedMasjidsWithDonation();
    setMasjids(data.sort((a, b) => a.name.localeCompare(b.name)));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filtered = search.trim()
    ? masjids.filter(
        (m) =>
          m.name.toLowerCase().includes(search.toLowerCase()) ||
          m.city.toLowerCase().includes(search.toLowerCase()) ||
          m.masjidId.toLowerCase().includes(search.toLowerCase())
      )
    : masjids;

  const handleDonate = (masjid: Masjid) => {
    setSelectedMasjid(masjid);
    setAmount("");
  };

  const copyUpiId = (upiId: string) => {
    if (Platform.OS === "web") {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(upiId);
      }
    }
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Copied", `UPI ID copied: ${upiId}`);
  };

  const processPayment = () => {
    if (!selectedMasjid || !selectedMasjid.donationUpiId) return;
    if (!amount || isNaN(Number(amount)) || Number(amount) < 1) {
      Alert.alert("Invalid Amount", "Please enter a valid donation amount (minimum ₹1).");
      return;
    }

    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const masjidName = selectedMasjid.name;
    const upiId = selectedMasjid.donationUpiId;
    const donationAmount = amount;

    if (Platform.OS === "web") {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(upiId);
      }
      Alert.alert(
        "Donation Details",
        `UPI ID has been copied to clipboard!\n\nUPI ID: ${upiId}\nAmount: ₹${donationAmount}\nTo: ${masjidName}\n\nOpen any UPI app (GPay, PhonePe, Paytm) and paste the UPI ID to complete payment.`,
        [
          { text: "OK" },
          {
            text: "Share via WhatsApp",
            onPress: () => shareDonationReceipt(masjidName, donationAmount, upiId),
          },
        ]
      );
    } else {
      const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(masjidName)}&am=${donationAmount}&cu=INR&tn=${encodeURIComponent("Donation to " + masjidName)}`;

      Linking.canOpenURL(upiUrl).then((supported) => {
        if (supported) {
          Linking.openURL(upiUrl);
          setTimeout(() => {
            Alert.alert(
              "Share Donation",
              "Would you like to share this donation via WhatsApp?",
              [
                { text: "No", style: "cancel" },
                {
                  text: "Share via WhatsApp",
                  onPress: () => shareDonationReceipt(masjidName, donationAmount, upiId),
                },
              ]
            );
          }, 2000);
        } else {
          Alert.alert(
            "No UPI App Found",
            `UPI ID: ${upiId}\nAmount: ₹${donationAmount}\nTo: ${masjidName}\n\nPlease install a UPI app (GPay, PhonePe, Paytm) or copy the UPI ID and pay manually.`,
            [
              {
                text: "Copy UPI ID",
                onPress: () => copyUpiId(upiId),
              },
              {
                text: "Share via WhatsApp",
                onPress: () => shareDonationReceipt(masjidName, donationAmount, upiId),
              },
            ]
          );
        }
      });
    }

    setSelectedMasjid(null);
    setAmount("");
  };

  const QUICK_AMOUNTS = ["100", "500", "1000", "2500", "5000"];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.white} />
        </Pressable>
        <Text style={styles.headerTitle}>Donate to Masjid</Text>
        <View style={styles.headerBtn} />
      </View>

      <View style={styles.quoteBox}>
        <Text style={styles.quoteArabic}>صَدَقَةٌ</Text>
        <Text style={styles.quoteText}>
          "The believer's shade on the Day of Resurrection will be his charity."
        </Text>
        <Text style={styles.quoteRef}>- Prophet Muhammad (PBUH)</Text>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search masjid by name, city, or ID"
          placeholderTextColor={Colors.textMuted}
        />
        {search ? (
          <Pressable onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
          </Pressable>
        ) : null}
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
            <Text style={styles.emptyText}>
              {masjids.length === 0
                ? "No masjids have set up donation UPI yet"
                : "No masjids match your search"}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.masjidIcon}>
                <MaterialCommunityIcons name="mosque" size={24} color={Colors.primary} />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardName}>{item.name}</Text>
                <Text style={styles.cardLocation}>{item.city}, {item.state}</Text>
                <Text style={styles.cardId}>ID: {item.masjidId}</Text>
              </View>
            </View>

            <View style={styles.upiRow}>
              <View style={styles.upiInfo}>
                <Ionicons name="wallet" size={14} color={Colors.primary} />
                <Text style={styles.upiText} selectable>{item.donationUpiId}</Text>
              </View>
              <View style={styles.upiActions}>
                <Pressable
                  onPress={() => copyUpiId(item.donationUpiId || "")}
                  style={styles.copyMiniBtn}
                >
                  <Ionicons name="copy-outline" size={14} color={Colors.primary} />
                </Pressable>
                <Pressable
                  onPress={() => shareDonationReceipt(item.name, "0", item.donationUpiId || "")}
                  style={styles.whatsappMiniBtn}
                >
                  <Ionicons name="logo-whatsapp" size={16} color="#25D366" />
                </Pressable>
              </View>
            </View>

            {selectedMasjid?.id === item.id ? (
              <View style={styles.donationForm}>
                <Text style={styles.donationLabel}>Enter Donation Amount (₹)</Text>
                <TextInput
                  style={styles.amountInput}
                  value={amount}
                  onChangeText={(t) => setAmount(t.replace(/\D/g, ""))}
                  placeholder="Enter amount"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                  autoFocus
                />
                <View style={styles.quickAmounts}>
                  {QUICK_AMOUNTS.map((amt) => (
                    <Pressable
                      key={amt}
                      onPress={() => setAmount(amt)}
                      style={[styles.quickAmtBtn, amount === amt && styles.quickAmtBtnActive]}
                    >
                      <Text style={[styles.quickAmtText, amount === amt && styles.quickAmtTextActive]}>
                        ₹{amt}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <View style={styles.donationActions}>
                  <Pressable
                    onPress={() => { setSelectedMasjid(null); setAmount(""); }}
                    style={styles.cancelBtn}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={processPayment}
                    style={({ pressed }) => [styles.payBtn, { opacity: pressed ? 0.85 : 1 }]}
                  >
                    <Ionicons name="wallet" size={18} color={Colors.white} />
                    <Text style={styles.payBtnText}>
                      {amount ? `Pay ₹${amount}` : "Pay via UPI"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => handleDonate(item)}
                style={({ pressed }) => [styles.donateBtn, { opacity: pressed ? 0.85 : 1 }]}
              >
                <Ionicons name="heart" size={18} color={Colors.white} />
                <Text style={styles.donateBtnText}>Donate</Text>
              </Pressable>
            )}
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
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: Colors.white },
  quoteBox: {
    backgroundColor: Colors.primaryLight,
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.primary + "20",
  },
  quoteArabic: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.primary,
    marginBottom: 6,
  },
  quoteText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: "center",
    fontStyle: "italic",
    lineHeight: 18,
  },
  quoteRef: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: Colors.primary,
    marginTop: 4,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.text,
    paddingVertical: 12,
  },
  listContent: { paddingHorizontal: 20, paddingTop: 8 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  cardTop: { flexDirection: "row", gap: 12, alignItems: "center" },
  masjidIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1 },
  cardName: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.text },
  cardLocation: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  cardId: { fontFamily: "Inter_500Medium", fontSize: 11, color: Colors.primary, marginTop: 2 },
  donateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 12,
  },
  donateBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.white },
  donationForm: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  donationLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  amountInput: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 22,
    color: Colors.text,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    textAlign: "center",
  },
  quickAmounts: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  quickAmtBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickAmtBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  quickAmtText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.text },
  quickAmtTextActive: { color: Colors.white },
  donationActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  cancelBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  cancelBtnText: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.textSecondary },
  payBtn: {
    flex: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  payBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.white },
  upiRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
  },
  upiInfo: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  upiText: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.primary },
  upiActions: { flexDirection: "row", gap: 6, alignItems: "center" },
  copyMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  whatsappMiniBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#25D366" + "18",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    paddingHorizontal: 40,
  },
});
