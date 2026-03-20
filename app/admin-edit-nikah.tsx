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
  Modal,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import Colors from "@/constants/colors";
import { getNikahById, updateNikah, isAdminLoggedIn, NikahRegistration } from "@/lib/storage";

export default function AdminEditNikahScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const { nikahId } = useLocalSearchParams<{ nikahId: string }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [nikah, setNikah] = useState<NikahRegistration | null>(null);

  const [groom, setGroom] = useState({ name: "", fatherName: "", aadhaar: "", address: "" });
  const [bride, setBride] = useState({ name: "", fatherName: "", aadhaar: "", address: "" });
  const [details, setDetails] = useState({ imam: "", witness1: "", witness2: "", mahr: "", dateOfNikah: "", location: "" });

  useEffect(() => {
    (async () => {
      const isAdmin = await isAdminLoggedIn();
      if (!isAdmin) {
        Alert.alert("Unauthorized", "Only admin can edit nikah records.");
        router.back();
        return;
      }
      if (nikahId) {
        const data = await getNikahById(nikahId);
        if (data) {
          setNikah(data);
          setGroom({ name: data.groom.name, fatherName: data.groom.fatherName, aadhaar: data.groom.aadhaar, address: data.groom.address });
          setBride({ name: data.bride.name, fatherName: data.bride.fatherName, aadhaar: data.bride.aadhaar, address: data.bride.address });
          setDetails({ imam: data.imam, witness1: data.witness1, witness2: data.witness2, mahr: data.mahr, dateOfNikah: data.dateOfNikah, location: data.location });
        }
      }
      setLoading(false);
    })();
  }, [nikahId]);

  const handleSave = async () => {
    if (!nikah) return;
    if (!groom.name || !bride.name || !details.imam || !details.dateOfNikah) {
      Alert.alert("Required", "Please fill all required fields.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateNikah(nikah.id, {
        groom: { ...nikah.groom, ...groom },
        bride: { ...nikah.bride, ...bride },
        ...details,
      });
      if (updated) {
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Updated", "Nikah record has been updated successfully.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      }
    } catch {
      Alert.alert("Error", "Failed to update nikah record.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!nikah) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Ionicons name="alert-circle-outline" size={48} color={Colors.textMuted} />
        <Text style={styles.errorText}>Nikah record not found</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Nikah</Text>
        <View style={styles.headerBtn} />
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}
        bottomOffset={60}
      >
        <View style={styles.certIdBadge}>
          <Text style={styles.certIdText}>{nikah.certificateId}</Text>
        </View>

        <Text style={styles.sectionLabel}>Groom Details</Text>
        <EditInput label="Name" value={groom.name} onChangeText={(t) => setGroom({ ...groom, name: t })} />
        <EditInput label="Father's Name" value={groom.fatherName} onChangeText={(t) => setGroom({ ...groom, fatherName: t })} />
        <EditInput label="Aadhaar" value={groom.aadhaar} onChangeText={(t) => setGroom({ ...groom, aadhaar: t.replace(/\D/g, "").slice(0, 12) })} keyboardType="numeric" />
        <EditInput label="Address" value={groom.address} onChangeText={(t) => setGroom({ ...groom, address: t })} multiline />

        <Text style={styles.sectionLabel}>Bride Details</Text>
        <EditInput label="Name" value={bride.name} onChangeText={(t) => setBride({ ...bride, name: t })} />
        <EditInput label="Father's Name" value={bride.fatherName} onChangeText={(t) => setBride({ ...bride, fatherName: t })} />
        <EditInput label="Aadhaar" value={bride.aadhaar} onChangeText={(t) => setBride({ ...bride, aadhaar: t.replace(/\D/g, "").slice(0, 12) })} keyboardType="numeric" />
        <EditInput label="Address" value={bride.address} onChangeText={(t) => setBride({ ...bride, address: t })} multiline />

        <Text style={styles.sectionLabel}>Nikah Details</Text>
        <EditInput label="Imam / Qazi" value={details.imam} onChangeText={(t) => setDetails({ ...details, imam: t })} />
        <EditInput label="Witness 1" value={details.witness1} onChangeText={(t) => setDetails({ ...details, witness1: t })} />
        <EditInput label="Witness 2" value={details.witness2} onChangeText={(t) => setDetails({ ...details, witness2: t })} />
        <EditInput label="Mahr (Rs.)" value={details.mahr} onChangeText={(t) => setDetails({ ...details, mahr: t })} keyboardType="numeric" />
        <EditInput label="Date of Nikah" value={details.dateOfNikah} onChangeText={(t) => setDetails({ ...details, dateOfNikah: t })} />
        <EditInput label="Location" value={details.location} onChangeText={(t) => setDetails({ ...details, location: t })} />

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [styles.saveButton, { opacity: pressed || saving ? 0.85 : 1 }]}
        >
          {saving ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={20} color={Colors.white} />
              <Text style={styles.saveButtonText}>Save Changes</Text>
            </>
          )}
        </Pressable>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function EditInput({
  label, value, onChangeText, keyboardType, multiline,
}: {
  label: string; value: string; onChangeText: (t: string) => void;
  keyboardType?: TextInput["props"]["keyboardType"]; multiline?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && { minHeight: 60, textAlignVertical: "top" }]}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboardType}
        multiline={multiline}
      />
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
  certIdBadge: {
    alignSelf: "center",
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 16,
  },
  certIdText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.primary },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.primary,
    marginTop: 8,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.primaryLight,
    paddingBottom: 6,
  },
  inputGroup: { marginBottom: 12 },
  inputLabel: { fontFamily: "Inter_500Medium", fontSize: 12, color: Colors.textSecondary, marginBottom: 4 },
  input: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.text,
    backgroundColor: Colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
  },
  saveButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.white },
});
