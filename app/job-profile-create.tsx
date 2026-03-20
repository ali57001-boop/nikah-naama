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
import { addProfile, updateProfile, getMasjidSession, JOB_ROLES, JobRole, apiRequest } from "@/lib/storage";

export default function JobProfileCreateScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const { profileId } = useLocalSearchParams<{ profileId?: string }>();
  const isEditMode = !!profileId;
  const [loading, setLoading] = useState(false);
  const [myMasjidId, setMyMasjidId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    age: "",
    role: "Aalim" as JobRole,
    qualification: "",
    experience: "",
    currentCity: "",
    currentState: "",
    phone: "",
    email: "",
    about: "",
    photo: "",
  });

  useEffect(() => {
    (async () => {
      const session = await getMasjidSession();
      if (session) setMyMasjidId(session.masjidId);
      if (profileId) {
        try {
          const res = await apiRequest("GET", "/api/profiles/all");
          const all = await res.json();
          const found = all.find((p: any) => p.id === profileId);
          if (found) {
            setForm({
              name: found.name,
              age: found.age,
              role: found.role,
              qualification: found.qualification,
              experience: found.experience,
              currentCity: found.currentCity,
              currentState: found.currentState,
              phone: found.phone,
              email: found.email,
              about: found.about,
              photo: found.photo || "",
            });
          }
        } catch {}
      }
    })();
  }, [profileId]);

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
    if (!form.name || !form.age || !form.qualification || !form.currentCity || !form.currentState || !form.phone) {
      Alert.alert("Required", "Please fill all required fields.");
      return;
    }

    setLoading(true);
    try {
      if (isEditMode && profileId) {
        await updateProfile(profileId, {
          name: form.name,
          age: form.age,
          role: form.role,
          qualification: form.qualification,
          experience: form.experience,
          currentCity: form.currentCity,
          currentState: form.currentState,
          phone: form.phone,
          email: form.email,
          about: form.about,
          photo: form.photo || undefined,
        });
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Updated", "The job profile has been updated.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        const profile = await addProfile({
          name: form.name,
          age: form.age,
          role: form.role,
          qualification: form.qualification,
          experience: form.experience,
          currentCity: form.currentCity,
          currentState: form.currentState,
          phone: form.phone,
          email: form.email,
          about: form.about,
          photo: form.photo || undefined,
          masjidId: myMasjidId || undefined,
        });
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          "Profile Created",
          `Your job seeker profile has been created.\n\nProfile ID: ${profile.profileId}\n\nMasjid authorities can now find your profile when looking for candidates.`,
          [{ text: "OK", onPress: () => router.back() }]
        );
      }
    } catch {
      Alert.alert("Error", isEditMode ? "Failed to update profile." : "Failed to create profile. Please try again.");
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
        <Text style={styles.headerTitle}>{isEditMode ? "Edit Profile" : "Create Profile"}</Text>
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

        <Text style={styles.sectionTitle}>I am looking for a position as</Text>
        <View style={styles.roleGrid}>
          {JOB_ROLES.map((role) => (
            <Pressable
              key={role}
              onPress={() => update("role", role)}
              style={[styles.roleChip, form.role === role && styles.roleChipActive]}
            >
              <Text style={[styles.roleChipText, form.role === role && styles.roleChipTextActive]}>
                {role}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Personal Details</Text>
        <FieldInput label="Full Name *" value={form.name} onChangeText={(t) => update("name", t)} placeholder="Your full name" />
        <View style={styles.row}>
          <View style={styles.halfInput}>
            <FieldInput label="Age *" value={form.age} onChangeText={(t) => update("age", t.replace(/\D/g, "").slice(0, 2))} placeholder="Age" keyboardType="numeric" />
          </View>
          <View style={styles.halfInput}>
            <FieldInput label="City *" value={form.currentCity} onChangeText={(t) => update("currentCity", t)} placeholder="City" />
          </View>
        </View>
        <FieldInput label="State *" value={form.currentState} onChangeText={(t) => update("currentState", t)} placeholder="State" />

        <Text style={styles.sectionTitle}>Qualifications</Text>
        <FieldInput label="Qualification *" value={form.qualification} onChangeText={(t) => update("qualification", t)} placeholder="e.g., Aalim Course, Hifz completed" />
        <FieldInput label="Experience" value={form.experience} onChangeText={(t) => update("experience", t)} placeholder="e.g., 3 years at Masjid Al-Noor" />
        <FieldInput label="About Yourself" value={form.about} onChangeText={(t) => update("about", t)} placeholder="Brief description of your skills and background" multiline />

        <Text style={styles.sectionTitle}>Contact Information</Text>
        <FieldInput label="Phone *" value={form.phone} onChangeText={(t) => update("phone", t.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit phone" keyboardType="phone-pad" />
        <FieldInput label="Email" value={form.email} onChangeText={(t) => update("email", t)} placeholder="Email (optional)" keyboardType="email-address" autoCapitalize="none" />

        <Pressable
          onPress={handleSubmit}
          disabled={loading}
          style={({ pressed }) => [styles.submitBtn, { opacity: pressed || loading ? 0.85 : 1 }]}
        >
          {loading ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <>
              <Ionicons name="person-add" size={20} color={Colors.white} />
              <Text style={styles.submitBtnText}>{isEditMode ? "Update Profile" : "Create Profile"}</Text>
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
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.text,
    marginBottom: 10,
    marginTop: 4,
  },
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  roleChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: "#BBDEFB",
  },
  roleChipActive: { backgroundColor: "#1976D2", borderColor: "#1976D2" },
  roleChipText: { fontFamily: "Inter_500Medium", fontSize: 14, color: "#1976D2" },
  roleChipTextActive: { color: Colors.white },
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
  submitBtn: {
    backgroundColor: "#1976D2",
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
