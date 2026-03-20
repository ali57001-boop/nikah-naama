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
import { masjidLogin } from "@/lib/storage";

export default function MasjidLoginScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [masjidId, setMasjidId] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!masjidId.trim() || !password.trim()) {
      Alert.alert("Required", "Please enter Masjid ID and password");
      return;
    }
    setLoading(true);
    try {
      const masjid = await masjidLogin(masjidId.trim().toUpperCase(), password.trim());
      if (masjid) {
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace("/masjid-dashboard");
      } else {
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert("Invalid", "Incorrect credentials or masjid not approved yet.");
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
            <MaterialCommunityIcons name="mosque" size={40} color={Colors.accent} />
          </View>
          <Text style={styles.headerTitle}>Masjid Login</Text>
          <Text style={styles.headerSubtitle}>Enter your credentials to continue</Text>
        </View>
      </LinearGradient>

      <KeyboardAwareScrollViewCompat
        style={styles.formContainer}
        contentContainerStyle={[styles.formContent, { paddingBottom: insets.bottom + 20 }]}
        bottomOffset={20}
      >
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Masjid ID</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="id-card" size={20} color={Colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g., MSJ123456"
              placeholderTextColor={Colors.textMuted}
              value={masjidId}
              onChangeText={setMasjidId}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Password</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed" size={20} color={Colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter password"
              placeholderTextColor={Colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
              <Ionicons name={showPassword ? "eye-off" : "eye"} size={20} color={Colors.textMuted} />
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={handleLogin}
          disabled={loading}
          style={({ pressed }) => [
            styles.loginButton,
            { opacity: pressed || loading ? 0.85 : 1 },
          ]}
        >
          <LinearGradient colors={["#0D6B3F", "#0A5632"]} style={styles.loginButtonGradient}>
            {loading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text style={styles.loginButtonText}>Sign In</Text>
            )}
          </LinearGradient>
        </Pressable>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>New Masjid?</Text>
          <View style={styles.dividerLine} />
        </View>

        <Pressable
          onPress={() => router.push("/masjid-register")}
          style={({ pressed }) => [
            styles.registerButton,
            { opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={styles.registerButtonText}>Register Your Masjid</Text>
        </Pressable>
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
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 24, color: Colors.white },
  headerSubtitle: { fontFamily: "Inter_400Regular", fontSize: 14, color: "rgba(255,255,255,0.7)", marginTop: 4 },
  formContainer: { flex: 1 },
  formContent: { padding: 24 },
  inputGroup: { marginBottom: 16 },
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
  eyeButton: { padding: 4 },
  loginButton: { borderRadius: 14, overflow: "hidden", marginTop: 8 },
  loginButtonGradient: { paddingVertical: 16, alignItems: "center", justifyContent: "center" },
  loginButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.white },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 24, gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textMuted },
  registerButton: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    paddingVertical: 16,
    alignItems: "center",
  },
  registerButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.primary },
});
