import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  Platform,
  ActivityIndicator,
  Image,
  Linking,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import Colors from "@/constants/colors";
import { registerMasjid, getSettings, CommitteeMember, AppSettings } from "@/lib/storage";
import { shareRegistrationConfirmation } from "@/lib/whatsapp";

const COMMITTEE_ROLES = [
  "President",
  "Secretary",
  "Treasurer",
  "Committee Member 1",
  "Committee Member 2",
  "Committee Member 3",
  "Committee Member 4",
];

interface MasjidInfo {
  name: string;
  address: string;
  city: string;
  state: string;
  pin: string;
  phone: string;
  email: string;
  donationUpiId: string;
}

export default function MasjidRegisterScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const [masjidInfo, setMasjidInfo] = useState<MasjidInfo>({
    name: "",
    address: "",
    city: "",
    state: "",
    pin: "",
    phone: "",
    email: "",
    donationUpiId: "",
  });

  const [committee, setCommittee] = useState<CommitteeMember[]>(
    COMMITTEE_ROLES.map((role) => ({ role, name: "", aadhaar: "", phone: "", email: "" }))
  );

  const [paymentScreenshot, setPaymentScreenshot] = useState<string>("");
  const [transactionId, setTransactionId] = useState("");

  useEffect(() => {
    (async () => {
      const s = await getSettings();
      setSettings(s);
    })();
  }, []);

  const updateCommittee = (index: number, field: keyof CommitteeMember, value: string) => {
    const updated = [...committee];
    updated[index] = { ...updated[index], [field]: value };
    setCommittee(updated);
  };

  const validateStep0 = () => {
    const { name, address, city, state, pin, phone, email } = masjidInfo;
    if (!name || !address || !city || !state || !pin || !phone || !email) {
      Alert.alert("Required", "Please fill in all masjid details");
      return false;
    }
    if (pin.length !== 6) {
      Alert.alert("Invalid", "PIN code must be 6 digits");
      return false;
    }
    if (phone.length !== 10) {
      Alert.alert("Invalid", "Phone number must be 10 digits");
      return false;
    }
    return true;
  };

  const validateCommittee = () => {
    for (const member of committee) {
      if (!member.name || !member.aadhaar || !member.phone || !member.email) {
        Alert.alert("Required", `Please fill all details for ${member.role}`);
        return false;
      }
      if (member.aadhaar.length !== 12) {
        Alert.alert("Invalid", `Aadhaar number for ${member.role} must be 12 digits`);
        return false;
      }
    }
    return true;
  };

  const validatePayment = () => {
    if (!paymentScreenshot) {
      Alert.alert("Required", "Please upload payment screenshot");
      return false;
    }
    if (!transactionId.trim()) {
      Alert.alert("Required", "Please enter the UPI transaction ID");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 0 && validateStep0()) {
      setStep(1);
    } else if (step === 1 && validateCommittee()) {
      setStep(2);
    }
  };

  const pickPaymentScreenshot = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Please allow access to your photos to upload payment screenshot.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      if (asset.base64) {
        setPaymentScreenshot(`data:image/jpeg;base64,${asset.base64}`);
      } else {
        setPaymentScreenshot(asset.uri);
      }
    }
  };

  const openUPIApp = () => {
    if (!settings) return;
    const amt = settings.registrationFee;
    const upiId = settings.upiId;
    const upiUrl = `upi://pay?pa=${upiId}&pn=Nikah%20Naama&am=${amt}&cu=INR&tn=Masjid%20Registration%20Fee`;

    Linking.canOpenURL(upiUrl).then((supported) => {
      if (supported) {
        Linking.openURL(upiUrl);
      } else {
        Alert.alert(
          "No UPI App Found",
          `UPI ID: ${upiId}\nAmount: ₹${amt}\n\nPlease install a UPI app (GPay, PhonePe, Paytm) or copy the UPI ID above and pay manually.`,
          [{ text: "OK" }]
        );
      }
    });
  };

  const handleSubmit = async () => {
    if (!validatePayment()) return;

    setLoading(true);
    try {
      const result = await registerMasjid({
        ...masjidInfo,
        committee,
        paymentScreenshot,
        paymentTransactionId: transactionId.trim(),
      });
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "Registration Submitted",
        `Your masjid registration has been submitted for admin approval.\n\nMasjid ID: ${result.masjidId}\n\nShare confirmation via WhatsApp?`,
        [
          { text: "Skip", onPress: () => router.replace("/") },
          {
            text: "Share via WhatsApp",
            onPress: () => {
              shareRegistrationConfirmation(result.masjidId, masjidInfo.name, masjidInfo.phone);
              setTimeout(() => router.replace("/"), 500);
            },
          },
        ]
      );
    } catch {
      Alert.alert("Error", "Failed to register. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const stepLabels = [
    "Step 1: Masjid Information",
    "Step 2: Committee Members (7)",
    "Step 3: Registration Payment",
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => step === 0 ? router.back() : setStep(step - 1)} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Register Masjid</Text>
          <View style={styles.headerBtn} />
        </View>
        <View style={styles.stepIndicator}>
          {[0, 1, 2].map((s) => (
            <React.Fragment key={s}>
              {s > 0 && <View style={[styles.stepLine, step >= s && styles.stepLineActive]} />}
              <View style={[styles.stepDot, step >= s && styles.stepDotActive]} />
            </React.Fragment>
          ))}
        </View>
        <Text style={styles.stepLabel}>{stepLabels[step]}</Text>
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}
        bottomOffset={60}
      >
        {step === 0 ? (
          <>
            <FormInput
              label="Masjid Name"
              value={masjidInfo.name}
              onChangeText={(t) => setMasjidInfo({ ...masjidInfo, name: t })}
              placeholder="Enter masjid name"
              icon="business"
            />
            <FormInput
              label="Address"
              value={masjidInfo.address}
              onChangeText={(t) => setMasjidInfo({ ...masjidInfo, address: t })}
              placeholder="Full address"
              icon="location"
              multiline
            />
            <View style={styles.row}>
              <View style={styles.halfInput}>
                <FormInput
                  label="City"
                  value={masjidInfo.city}
                  onChangeText={(t) => setMasjidInfo({ ...masjidInfo, city: t })}
                  placeholder="City"
                  icon="navigate"
                />
              </View>
              <View style={styles.halfInput}>
                <FormInput
                  label="State"
                  value={masjidInfo.state}
                  onChangeText={(t) => setMasjidInfo({ ...masjidInfo, state: t })}
                  placeholder="State"
                  icon="map"
                />
              </View>
            </View>
            <FormInput
              label="PIN Code"
              value={masjidInfo.pin}
              onChangeText={(t) => setMasjidInfo({ ...masjidInfo, pin: t.replace(/\D/g, "").slice(0, 6) })}
              placeholder="6-digit PIN"
              icon="keypad"
              keyboardType="numeric"
            />
            <FormInput
              label="Phone Number"
              value={masjidInfo.phone}
              onChangeText={(t) => setMasjidInfo({ ...masjidInfo, phone: t.replace(/\D/g, "").slice(0, 10) })}
              placeholder="10-digit phone"
              icon="call"
              keyboardType="phone-pad"
            />
            <FormInput
              label="Email"
              value={masjidInfo.email}
              onChangeText={(t) => setMasjidInfo({ ...masjidInfo, email: t })}
              placeholder="contact@masjid.com"
              icon="mail"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <FormInput
              label="Donation UPI ID (Optional)"
              value={masjidInfo.donationUpiId}
              onChangeText={(t) => setMasjidInfo({ ...masjidInfo, donationUpiId: t })}
              placeholder="e.g., masjid@upi or 98xxx@ybl"
              icon="wallet"
              autoCapitalize="none"
            />
            <View style={styles.upiNote}>
              <Ionicons name="information-circle" size={16} color={Colors.primary} />
              <Text style={styles.upiNoteText}>
                Provide your UPI ID to receive donations from the public. This will be verified by admin and cannot be changed by users.
              </Text>
            </View>

            <Pressable
              onPress={handleNext}
              style={({ pressed }) => [styles.primaryButton, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Text style={styles.primaryButtonText}>Next: Committee Members</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </Pressable>
          </>
        ) : step === 1 ? (
          <>
            {committee.map((member, index) => (
              <View key={index} style={styles.memberCard}>
                <View style={styles.memberHeader}>
                  <MaterialCommunityIcons name="account-circle" size={20} color={Colors.primary} />
                  <Text style={styles.memberRole}>{member.role}</Text>
                </View>
                <FormInput
                  label="Full Name"
                  value={member.name}
                  onChangeText={(t) => updateCommittee(index, "name", t)}
                  placeholder="Full name"
                  compact
                />
                <FormInput
                  label="Aadhaar Number"
                  value={member.aadhaar}
                  onChangeText={(t) => updateCommittee(index, "aadhaar", t.replace(/\D/g, "").slice(0, 12))}
                  placeholder="12-digit Aadhaar"
                  keyboardType="numeric"
                  compact
                />
                <View style={styles.row}>
                  <View style={styles.halfInput}>
                    <FormInput
                      label="Phone"
                      value={member.phone}
                      onChangeText={(t) => updateCommittee(index, "phone", t.replace(/\D/g, "").slice(0, 10))}
                      placeholder="Phone"
                      keyboardType="phone-pad"
                      compact
                    />
                  </View>
                  <View style={styles.halfInput}>
                    <FormInput
                      label="Email"
                      value={member.email}
                      onChangeText={(t) => updateCommittee(index, "email", t)}
                      placeholder="Email"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      compact
                    />
                  </View>
                </View>
              </View>
            ))}

            <Pressable
              onPress={handleNext}
              style={({ pressed }) => [styles.primaryButton, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Text style={styles.primaryButtonText}>Next: Payment</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </Pressable>
          </>
        ) : (
          <>
            <View style={styles.paymentCard}>
              <View style={styles.paymentHeader}>
                <MaterialCommunityIcons name="cash-check" size={24} color={Colors.accent} />
                <Text style={styles.paymentTitle}>Registration Fee</Text>
              </View>

              <View style={styles.feeContainer}>
                <Text style={styles.feeLabel}>Amount to Pay</Text>
                <Text style={styles.feeAmount}>₹{settings?.registrationFee || "500"}</Text>
              </View>

              <View style={styles.upiInfoContainer}>
                <Text style={styles.upiLabel}>UPI ID</Text>
                <View style={styles.upiIdRow}>
                  <Text style={styles.upiIdText}>{settings?.upiId || "9844398214@ybl"}</Text>
                  <Pressable
                    onPress={() => {
                      const upiId = settings?.upiId || "9844398214@ybl";
                      if (Platform.OS === "web") {
                        if (typeof navigator !== "undefined" && navigator.clipboard) {
                          navigator.clipboard.writeText(upiId);
                        }
                      }
                      Alert.alert("Copied", "UPI ID copied to clipboard");
                    }}
                  >
                    <Ionicons name="copy-outline" size={18} color={Colors.primary} />
                  </Pressable>
                </View>
              </View>

              {Platform.OS !== "web" && (
                <Pressable
                  onPress={openUPIApp}
                  style={({ pressed }) => [styles.upiPayButton, { opacity: pressed ? 0.85 : 1 }]}
                >
                  <MaterialCommunityIcons name="cellphone-nfc" size={20} color={Colors.white} />
                  <Text style={styles.upiPayButtonText}>Pay via UPI App</Text>
                </Pressable>
              )}

              <View style={styles.divider} />

              <Text style={styles.uploadLabel}>Upload Payment Screenshot</Text>
              <Pressable
                onPress={pickPaymentScreenshot}
                style={({ pressed }) => [styles.uploadArea, { opacity: pressed ? 0.85 : 1 }]}
              >
                {paymentScreenshot ? (
                  <Image source={{ uri: paymentScreenshot }} style={styles.screenshotPreview} resizeMode="contain" />
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <Ionicons name="cloud-upload-outline" size={36} color={Colors.textMuted} />
                    <Text style={styles.uploadPlaceholderText}>Tap to upload screenshot</Text>
                  </View>
                )}
              </Pressable>

              {paymentScreenshot ? (
                <Pressable onPress={() => setPaymentScreenshot("")} style={styles.removeBtn}>
                  <Ionicons name="trash-outline" size={16} color={Colors.error} />
                  <Text style={styles.removeBtnText}>Remove</Text>
                </Pressable>
              ) : null}

              <FormInput
                label="UPI Transaction ID / Reference Number"
                value={transactionId}
                onChangeText={setTransactionId}
                placeholder="Enter transaction ID"
                icon="receipt"
              />
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              style={({ pressed }) => [styles.primaryButton, styles.submitButton, { opacity: pressed || loading ? 0.85 : 1 }]}
            >
              {loading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>Submit Registration</Text>
                  <Ionicons name="checkmark-circle" size={20} color={Colors.white} />
                </>
              )}
            </Pressable>
          </>
        )}
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  keyboardType,
  autoCapitalize,
  multiline,
  compact,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  icon?: string;
  keyboardType?: TextInput["props"]["keyboardType"];
  autoCapitalize?: TextInput["props"]["autoCapitalize"];
  multiline?: boolean;
  compact?: boolean;
}) {
  return (
    <View style={[styles.inputGroup, compact && { marginBottom: 10 }]}>
      <Text style={[styles.inputLabel, compact && { fontSize: 12 }]}>{label}</Text>
      <View style={styles.inputWrapper}>
        {icon && <Ionicons name={icon as any} size={compact ? 16 : 18} color={Colors.textMuted} style={styles.inputIcon} />}
        <TextInput
          style={[styles.input, compact && { paddingVertical: 10, fontSize: 14 }, multiline && { minHeight: 60, textAlignVertical: "top" }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
        />
      </View>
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
  },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: Colors.text },
  stepIndicator: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 16 },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.border },
  stepDotActive: { backgroundColor: Colors.primary },
  stepLine: { width: 40, height: 2, backgroundColor: Colors.border, marginHorizontal: 6 },
  stepLineActive: { backgroundColor: Colors.primary },
  stepLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary, textAlign: "center", marginTop: 8 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary, marginBottom: 6 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
  },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 15, color: Colors.text, paddingVertical: 14 },
  row: { flexDirection: "row", gap: 12 },
  halfInput: { flex: 1 },
  memberCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  memberHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  memberRole: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.primary },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  submitButton: { backgroundColor: Colors.accent },
  primaryButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.white },
  paymentCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.accent + "40",
  },
  paymentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  paymentTitle: { fontFamily: "Inter_700Bold", fontSize: 18, color: Colors.text },
  feeContainer: {
    alignItems: "center",
    backgroundColor: Colors.accentLight,
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.accent + "30",
  },
  feeLabel: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary },
  feeAmount: { fontFamily: "Inter_700Bold", fontSize: 28, color: Colors.accentDark, marginTop: 4 },
  upiInfoContainer: { marginBottom: 12 },
  upiLabel: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.textSecondary, marginBottom: 4 },
  upiIdRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.background,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  upiIdText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.primary },
  upiPayButton: {
    backgroundColor: "#5F259F",
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 16,
  },
  upiPayButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.white },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 16 },
  uploadLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary, marginBottom: 8 },
  uploadArea: {
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    borderRadius: 12,
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 8,
  },
  uploadPlaceholder: { alignItems: "center", gap: 8, padding: 20 },
  uploadPlaceholderText: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textMuted },
  screenshotPreview: { width: "100%", height: 200 },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-end",
    marginBottom: 12,
  },
  removeBtnText: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.error },
  upiNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 16,
    marginTop: -4,
  },
  upiNoteText: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.primary, flex: 1, lineHeight: 17 },
});
