import React, { useState } from "react";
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
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import Colors from "@/constants/colors";
import { getNikahByCertificateId } from "@/lib/storage";

export default function CertificateSearchScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [certificateId, setCertificateId] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!certificateId.trim()) {
      Alert.alert("Required", "Please enter the certificate ID");
      return;
    }
    setLoading(true);
    try {
      const nikah = await getNikahByCertificateId(certificateId.trim().toUpperCase());
      if (nikah) {
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.push({ pathname: "/certificate/[id]", params: { id: nikah.certificateId } });
      } else {
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert("Not Found", "No certificate found with this ID. Please check and try again.");
      }
    } catch {
      Alert.alert("Error", "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#0A5632", "#0D6B3F", "#12854E"]}
        style={[styles.header, { paddingTop: topPadding + 16 }]}
      >
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Colors.white} />
        </Pressable>
        <View style={styles.headerContent}>
          <View style={styles.iconContainer}>
            <Ionicons name="search" size={36} color={Colors.accent} />
          </View>
          <Text style={styles.headerTitle}>Find Your Certificate</Text>
          <Text style={styles.headerSubtitle}>
            Enter the unique certificate ID provided at the time of nikah registration
          </Text>
        </View>
      </LinearGradient>

      <KeyboardAwareScrollViewCompat
        style={styles.formContainer}
        contentContainerStyle={[styles.formContent, { paddingBottom: insets.bottom + 20 }]}
        bottomOffset={20}
      >
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Certificate ID</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="document-text" size={20} color={Colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g., NK1234567890"
              placeholderTextColor={Colors.textMuted}
              value={certificateId}
              onChangeText={setCertificateId}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </View>
        </View>

        <Pressable
          onPress={handleSearch}
          disabled={loading}
          style={({ pressed }) => [
            styles.searchButton,
            { opacity: pressed || loading ? 0.85 : 1 },
          ]}
        >
          <LinearGradient colors={["#0D6B3F", "#0A5632"]} style={styles.searchButtonGradient}>
            {loading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <>
                <Ionicons name="search" size={20} color={Colors.white} />
                <Text style={styles.searchButtonText}>Search Certificate</Text>
              </>
            )}
          </LinearGradient>
        </Pressable>

        <View style={styles.infoCard}>
          <MaterialCommunityIcons name="information" size={20} color={Colors.primary} />
          <Text style={styles.infoText}>
            The certificate ID starts with "NK" followed by 10 digits. It was provided to the couple at the time of nikah registration by the masjid authority.
          </Text>
        </View>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  backButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerContent: { alignItems: "center", marginTop: 8 },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 22, color: Colors.white, textAlign: "center" },
  headerSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    marginTop: 6,
    paddingHorizontal: 20,
    lineHeight: 20,
  },
  formContainer: { flex: 1 },
  formContent: { padding: 24 },
  inputGroup: { marginBottom: 20 },
  inputLabel: { fontFamily: "Inter_500Medium", fontSize: 14, color: Colors.text, marginBottom: 8 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 16, color: Colors.text, paddingVertical: 16 },
  searchButton: { borderRadius: 14, overflow: "hidden" },
  searchButtonGradient: {
    flexDirection: "row",
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  searchButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.white },
  infoCard: {
    flexDirection: "row",
    backgroundColor: Colors.primaryLight,
    borderRadius: 14,
    padding: 16,
    marginTop: 24,
    gap: 12,
    alignItems: "flex-start",
  },
  infoText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
