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
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import Colors from "@/constants/colors";
import {
  addJob,
  updateJob,
  isAdminLoggedIn,
  getMasjidSession,
  getMasjidById,
  JOB_ROLES,
  JobRole,
  apiRequest,
} from "@/lib/storage";

export default function JobPostScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const { jobId } = useLocalSearchParams<{ jobId?: string }>();
  const isEditMode = !!jobId;
  const [loading, setLoading] = useState(false);
  const [masjidInfo, setMasjidInfo] = useState<{
    masjidId: string;
    name: string;
    city: string;
    state: string;
  } | null>(null);

  const [form, setForm] = useState({
    role: "Aalim" as JobRole,
    description: "",
    salary: "",
    accommodation: "",
    experience: "",
    contactPhone: "",
    contactEmail: "",
    masjidName: "",
    masjidCity: "",
    masjidState: "",
  });

  useEffect(() => {
    (async () => {
      const admin = await isAdminLoggedIn();
      if (!admin) {
        const session = await getMasjidSession();
        if (!session) {
          Alert.alert("Access Denied", "Only admin or masjid authorities can post job vacancies.", [
            { text: "OK", onPress: () => router.back() },
          ]);
          return;
        }
        const m = await getMasjidById(session.id);
        if (m) {
          setMasjidInfo({
            masjidId: m.masjidId,
            name: m.name,
            city: m.city,
            state: m.state,
          });
          if (!isEditMode) {
            setForm((prev) => ({
              ...prev,
              masjidName: m.name,
              masjidCity: m.city,
              masjidState: m.state,
              contactPhone: m.phone,
              contactEmail: m.email,
            }));
          }
        }
      }
      if (jobId) {
        try {
          const res = await apiRequest("GET", "/api/jobs/all");
          const all = await res.json();
          const found = all.find((j: any) => j.id === jobId);
          if (found) {
            setForm({
              role: found.role,
              description: found.description,
              salary: found.salary,
              accommodation: found.accommodation,
              experience: found.experience,
              contactPhone: found.contactPhone,
              contactEmail: found.contactEmail,
              masjidName: found.masjidName,
              masjidCity: found.masjidCity,
              masjidState: found.masjidState,
            });
          }
        } catch {}
      }
    })();
  }, [jobId]);

  const handleSubmit = async () => {
    if (!form.masjidName || !form.masjidCity || !form.masjidState || !form.contactPhone) {
      Alert.alert("Required", "Please fill masjid details and contact phone.");
      return;
    }

    setLoading(true);
    try {
      if (isEditMode && jobId) {
        await updateJob(jobId, {
          role: form.role,
          description: form.description,
          salary: form.salary,
          accommodation: form.accommodation,
          experience: form.experience,
          contactPhone: form.contactPhone,
          contactEmail: form.contactEmail,
        });
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Updated", `${form.role} vacancy has been updated.`, [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        await addJob({
          role: form.role,
          masjidId: masjidInfo?.masjidId || "admin",
          masjidName: form.masjidName,
          masjidCity: form.masjidCity,
          masjidState: form.masjidState,
          description: form.description,
          salary: form.salary,
          accommodation: form.accommodation,
          experience: form.experience,
          contactPhone: form.contactPhone,
          contactEmail: form.contactEmail,
        });
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Vacancy Posted", `${form.role} vacancy at ${form.masjidName} has been posted successfully.`, [
          { text: "OK", onPress: () => router.back() },
        ]);
      }
    } catch {
      Alert.alert("Error", isEditMode ? "Failed to update vacancy." : "Failed to post vacancy. Please try again.");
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
        <Text style={styles.headerTitle}>{isEditMode ? "Edit Vacancy" : "Post Vacancy"}</Text>
        <View style={styles.headerBtn} />
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}
        bottomOffset={60}
      >
        <Text style={styles.sectionTitle}>Select Role</Text>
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

        <Text style={styles.sectionTitle}>Masjid Details</Text>
        <FieldInput
          label="Masjid Name *"
          value={form.masjidName}
          onChangeText={(t) => update("masjidName", t)}
          placeholder="Name of the masjid"
          editable={!masjidInfo}
        />
        <View style={styles.row}>
          <View style={styles.halfInput}>
            <FieldInput
              label="City *"
              value={form.masjidCity}
              onChangeText={(t) => update("masjidCity", t)}
              placeholder="City"
              editable={!masjidInfo}
            />
          </View>
          <View style={styles.halfInput}>
            <FieldInput
              label="State *"
              value={form.masjidState}
              onChangeText={(t) => update("masjidState", t)}
              placeholder="State"
              editable={!masjidInfo}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Vacancy Details</Text>
        <FieldInput
          label="Job Description"
          value={form.description}
          onChangeText={(t) => update("description", t)}
          placeholder="Responsibilities and requirements"
          multiline
        />
        <View style={styles.row}>
          <View style={styles.halfInput}>
            <FieldInput
              label="Salary / Stipend"
              value={form.salary}
              onChangeText={(t) => update("salary", t)}
              placeholder="e.g., ₹15,000/month"
            />
          </View>
          <View style={styles.halfInput}>
            <FieldInput
              label="Experience"
              value={form.experience}
              onChangeText={(t) => update("experience", t)}
              placeholder="e.g., 2+ years"
            />
          </View>
        </View>
        <FieldInput
          label="Accommodation"
          value={form.accommodation}
          onChangeText={(t) => update("accommodation", t)}
          placeholder="e.g., Provided, Not available"
        />

        <Text style={styles.sectionTitle}>Contact Information</Text>
        <FieldInput
          label="Phone *"
          value={form.contactPhone}
          onChangeText={(t) => update("contactPhone", t.replace(/\D/g, "").slice(0, 10))}
          placeholder="10-digit phone"
          keyboardType="phone-pad"
        />
        <FieldInput
          label="Email"
          value={form.contactEmail}
          onChangeText={(t) => update("contactEmail", t)}
          placeholder="Email (optional)"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Pressable
          onPress={handleSubmit}
          disabled={loading}
          style={({ pressed }) => [styles.submitBtn, { opacity: pressed || loading ? 0.85 : 1 }]}
        >
          {loading ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <>
              <Ionicons name="megaphone" size={20} color={Colors.white} />
              <Text style={styles.submitBtnText}>{isEditMode ? "Update Vacancy" : "Post Vacancy"}</Text>
            </>
          )}
        </Pressable>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function FieldInput({
  label, value, onChangeText, placeholder, keyboardType, multiline, autoCapitalize, editable = true,
}: {
  label: string; value: string; onChangeText: (t: string) => void; placeholder: string;
  keyboardType?: TextInput["props"]["keyboardType"]; multiline?: boolean;
  autoCapitalize?: TextInput["props"]["autoCapitalize"]; editable?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && { minHeight: 70, textAlignVertical: "top" },
          !editable && { backgroundColor: Colors.surfaceElevated, color: Colors.textMuted },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboardType}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
        editable={editable}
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
