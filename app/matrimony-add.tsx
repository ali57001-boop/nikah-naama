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
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import Colors from "@/constants/colors";
import { addProposal, updateProposal, isAdminLoggedIn, getMasjidSession, getMasjidById, apiRequest } from "@/lib/storage";

export default function MatrimonyAddScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const { proposalId } = useLocalSearchParams<{ proposalId?: string }>();
  const isEditMode = !!proposalId;
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [masjidInfo, setMasjidInfo] = useState<{ id: string; masjidId: string; name: string } | null>(null);

  const [form, setForm] = useState({
    name: "",
    age: "",
    gender: "male" as "male" | "female",
    education: "",
    occupation: "",
    city: "",
    state: "",
    about: "",
    fatherName: "",
    contactPhone: "",
    contactEmail: "",
    photo: "",
  });

  useEffect(() => {
    (async () => {
      const admin = await isAdminLoggedIn();
      setIsAdmin(admin);
      if (!admin) {
        const session = await getMasjidSession();
        if (session) {
          const m = await getMasjidById(session.id);
          if (m) setMasjidInfo({ id: m.id, masjidId: m.masjidId, name: m.name });
        }
      }
      if (proposalId) {
        try {
          const res = await apiRequest("GET", `/api/matrimony/all`);
          const all = await res.json();
          const found = all.find((p: any) => p.id === proposalId);
          if (found) {
            setForm({
              name: found.name,
              age: found.age,
              gender: found.gender,
              education: found.education,
              occupation: found.occupation,
              city: found.city,
              state: found.state,
              about: found.about,
              fatherName: found.fatherName,
              contactPhone: found.contactPhone,
              contactEmail: found.contactEmail,
              photo: found.photo || "",
            });
          }
        } catch {}
      }
    })();
  }, [proposalId]);

  const pickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Please allow gallery access.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
      setForm((prev) => ({ ...prev, photo: uri }));
    }
  };

  const handleSubmit = async () => {
    if (!form.name || !form.age || !form.education || !form.city || !form.state || !form.fatherName || !form.contactPhone) {
      Alert.alert("Required", "Please fill all required fields.");
      return;
    }

    setLoading(true);
    try {
      if (isEditMode && proposalId) {
        await updateProposal(proposalId, {
          name: form.name,
          age: form.age,
          gender: form.gender,
          education: form.education,
          occupation: form.occupation,
          city: form.city,
          state: form.state,
          about: form.about,
          fatherName: form.fatherName,
          contactPhone: form.contactPhone,
          contactEmail: form.contactEmail,
          photo: form.photo || undefined,
        });
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Updated", "The marriage proposal has been updated.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        await addProposal({
          name: form.name,
          age: form.age,
          gender: form.gender,
          education: form.education,
          occupation: form.occupation,
          city: form.city,
          state: form.state,
          about: form.about,
          fatherName: form.fatherName,
          contactPhone: form.contactPhone,
          contactEmail: form.contactEmail,
          photo: form.photo || undefined,
          postedBy: isAdmin ? "admin" : "masjid",
          masjidId: masjidInfo?.masjidId,
          masjidName: masjidInfo?.name,
        });
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Proposal Added", "The marriage proposal has been published successfully.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      }
    } catch {
      Alert.alert("Error", isEditMode ? "Failed to update proposal." : "Failed to add proposal. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <Pressable onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{isEditMode ? "Edit Proposal" : "Add Proposal"}</Text>
        <View style={styles.headerBtn} />
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}
        bottomOffset={60}
      >
        <View style={styles.photoSection}>
          <Pressable onPress={pickPhoto} style={({ pressed }) => [styles.photoBtn, { opacity: pressed ? 0.85 : 1 }]}>
            {form.photo ? (
              <Image source={{ uri: form.photo }} style={styles.photoImg} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Ionicons name="camera" size={28} color={Colors.textMuted} />
                <Text style={styles.photoPlaceholderText}>Add Photo</Text>
              </View>
            )}
          </Pressable>
          {form.photo ? (
            <Pressable onPress={() => setForm((prev) => ({ ...prev, photo: "" }))} style={styles.removePhotoBtn}>
              <Ionicons name="close-circle" size={22} color={Colors.error} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.genderRow}>
          <Pressable
            onPress={() => update("gender", "male")}
            style={[styles.genderBtn, form.gender === "male" && styles.genderBtnMaleActive]}
          >
            <Ionicons name="male" size={18} color={form.gender === "male" ? Colors.white : Colors.primary} />
            <Text style={[styles.genderBtnText, form.gender === "male" && styles.genderBtnTextActive]}>Groom</Text>
          </Pressable>
          <Pressable
            onPress={() => update("gender", "female")}
            style={[styles.genderBtn, form.gender === "female" && styles.genderBtnFemaleActive]}
          >
            <Ionicons name="female" size={18} color={form.gender === "female" ? Colors.white : "#D32F2F"} />
            <Text style={[styles.genderBtnText, form.gender === "female" && { color: Colors.white }]}>Bride</Text>
          </Pressable>
        </View>

        <FieldInput label="Full Name *" value={form.name} onChangeText={(t) => update("name", t)} placeholder="Candidate's full name" />
        <FieldInput label="Father's Name *" value={form.fatherName} onChangeText={(t) => update("fatherName", t)} placeholder="Father's name" />
        <View style={styles.row}>
          <View style={styles.halfInput}>
            <FieldInput label="Age *" value={form.age} onChangeText={(t) => update("age", t.replace(/\D/g, "").slice(0, 2))} placeholder="Age" keyboardType="numeric" />
          </View>
          <View style={styles.halfInput}>
            <FieldInput label="City *" value={form.city} onChangeText={(t) => update("city", t)} placeholder="City" />
          </View>
        </View>
        <FieldInput label="State *" value={form.state} onChangeText={(t) => update("state", t)} placeholder="State" />
        <FieldInput label="Education *" value={form.education} onChangeText={(t) => update("education", t)} placeholder="e.g., B.Com, MBA, Diploma" />
        <FieldInput label="Occupation" value={form.occupation} onChangeText={(t) => update("occupation", t)} placeholder="e.g., Business, Engineer" />
        <FieldInput label="About" value={form.about} onChangeText={(t) => update("about", t)} placeholder="Brief description about the candidate" multiline />

        <View style={styles.contactSection}>
          <Ionicons name="lock-closed" size={14} color={Colors.warning} />
          <Text style={styles.contactNote}>Contact info is private. Shared only after verification.</Text>
        </View>

        <FieldInput label="Contact Phone *" value={form.contactPhone} onChangeText={(t) => update("contactPhone", t.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit phone" keyboardType="phone-pad" />
        <FieldInput label="Contact Email" value={form.contactEmail} onChangeText={(t) => update("contactEmail", t)} placeholder="Email (optional)" keyboardType="email-address" autoCapitalize="none" />

        <Pressable
          onPress={handleSubmit}
          disabled={loading}
          style={({ pressed }) => [styles.submitBtn, { opacity: pressed || loading ? 0.85 : 1 }]}
        >
          {loading ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <>
              <Ionicons name="heart" size={20} color={Colors.white} />
              <Text style={styles.submitBtnText}>{isEditMode ? "Update Proposal" : "Publish Proposal"}</Text>
            </>
          )}
        </Pressable>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function FieldInput({
  label, value, onChangeText, placeholder, keyboardType, multiline, autoCapitalize,
}: {
  label: string; value: string; onChangeText: (t: string) => void; placeholder: string;
  keyboardType?: TextInput["props"]["keyboardType"]; multiline?: boolean;
  autoCapitalize?: TextInput["props"]["autoCapitalize"];
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && { minHeight: 70, textAlignVertical: "top" }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboardType}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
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
  scrollView: { flex: 1 },
  scrollContent: { padding: 20 },
  photoSection: { alignItems: "center", marginBottom: 20, position: "relative" },
  photoBtn: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
  },
  photoImg: { width: "100%", height: "100%" },
  photoPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.surface },
  photoPlaceholderText: { fontFamily: "Inter_400Regular", fontSize: 10, color: Colors.textMuted, marginTop: 2 },
  removePhotoBtn: { position: "absolute", top: 0, right: "35%", marginRight: -10 },
  genderRow: { flexDirection: "row", gap: 12, marginBottom: 16 },
  genderBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  genderBtnMaleActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  genderBtnFemaleActive: { backgroundColor: "#D32F2F", borderColor: "#D32F2F" },
  genderBtnText: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.text },
  genderBtnTextActive: { color: Colors.white },
  inputGroup: { marginBottom: 14 },
  inputLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary, marginBottom: 6 },
  input: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  row: { flexDirection: "row", gap: 12 },
  halfInput: { flex: 1 },
  contactSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.warningLight,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 14,
    marginTop: 4,
  },
  contactNote: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.warning, flex: 1 },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  submitBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.white },
});
