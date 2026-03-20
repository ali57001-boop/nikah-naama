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
  ActionSheetIOS,
  Modal,
  Linking,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import Colors from "@/constants/colors";
import { getMasjidSession, getMasjidById, checkDuplicateAadhaar, registerNikah, getSettings, AppSettings, Masjid } from "@/lib/storage";

function DatePickerModal({
  visible,
  onClose,
  onSelect,
  currentDate,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (date: string) => void;
  currentDate: string;
}) {
  const today = new Date();
  const [year, setYear] = useState(currentDate ? currentDate.split("-")[0] : String(today.getFullYear()));
  const [month, setMonth] = useState(currentDate ? currentDate.split("-")[1] : String(today.getMonth() + 1).padStart(2, "0"));
  const [day, setDay] = useState(currentDate ? currentDate.split("-")[2] : String(today.getDate()).padStart(2, "0"));

  const years = Array.from({ length: 10 }, (_, i) => String(today.getFullYear() - 5 + i));
  const months = [
    { val: "01", label: "January" }, { val: "02", label: "February" }, { val: "03", label: "March" },
    { val: "04", label: "April" }, { val: "05", label: "May" }, { val: "06", label: "June" },
    { val: "07", label: "July" }, { val: "08", label: "August" }, { val: "09", label: "September" },
    { val: "10", label: "October" }, { val: "11", label: "November" }, { val: "12", label: "December" },
  ];
  const daysInMonth = new Date(Number(year), Number(month), 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => String(i + 1).padStart(2, "0"));

  const handleConfirm = () => {
    const d = Number(day) > daysInMonth ? String(daysInMonth).padStart(2, "0") : day;
    onSelect(`${year}-${month}-${d}`);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={dpStyles.overlay} onPress={onClose}>
        <Pressable style={dpStyles.container} onPress={() => {}}>
          <Text style={dpStyles.title}>Select Date of Nikah</Text>

          <View style={dpStyles.pickerRow}>
            <View style={dpStyles.pickerCol}>
              <Text style={dpStyles.pickerLabel}>Year</Text>
              <View style={dpStyles.scrollCol}>
                {years.map((y) => (
                  <Pressable
                    key={y}
                    onPress={() => setYear(y)}
                    style={[dpStyles.pickerItem, y === year && dpStyles.pickerItemActive]}
                  >
                    <Text style={[dpStyles.pickerText, y === year && dpStyles.pickerTextActive]}>{y}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={[dpStyles.pickerCol, { flex: 1.5 }]}>
              <Text style={dpStyles.pickerLabel}>Month</Text>
              <View style={dpStyles.scrollCol}>
                {months.map((m) => (
                  <Pressable
                    key={m.val}
                    onPress={() => setMonth(m.val)}
                    style={[dpStyles.pickerItem, m.val === month && dpStyles.pickerItemActive]}
                  >
                    <Text style={[dpStyles.pickerText, m.val === month && dpStyles.pickerTextActive]}>{m.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={dpStyles.pickerCol}>
              <Text style={dpStyles.pickerLabel}>Day</Text>
              <View style={dpStyles.scrollCol}>
                {days.map((d) => (
                  <Pressable
                    key={d}
                    onPress={() => setDay(d)}
                    style={[dpStyles.pickerItem, d === day && dpStyles.pickerItemActive]}
                  >
                    <Text style={[dpStyles.pickerText, d === day && dpStyles.pickerTextActive]}>{d}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View style={dpStyles.previewRow}>
            <Ionicons name="calendar" size={18} color={Colors.primary} />
            <Text style={dpStyles.previewText}>
              {new Date(`${year}-${month}-${Number(day) > daysInMonth ? daysInMonth : day}`).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}
            </Text>
          </View>

          <View style={dpStyles.btnRow}>
            <Pressable onPress={onClose} style={dpStyles.cancelBtn}>
              <Text style={dpStyles.cancelBtnText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleConfirm} style={dpStyles.confirmBtn}>
              <Text style={dpStyles.confirmBtnText}>Confirm</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function NikahRegisterScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [masjid, setMasjid] = useState<Masjid | null>(null);

  const [groom, setGroom] = useState({ name: "", fatherName: "", aadhaar: "", address: "", photo: "" });
  const [bride, setBride] = useState({ name: "", fatherName: "", aadhaar: "", address: "", photo: "" });
  const [details, setDetails] = useState({
    imam: "",
    witness1: "",
    witness2: "",
    mahr: "",
    dateOfNikah: "",
    location: "",
  });
  const [couplePhoto, setCouplePhoto] = useState("");
  const [paymentScreenshot, setPaymentScreenshot] = useState("");
  const [transactionId, setTransactionId] = useState("");

  useEffect(() => {
    (async () => {
      const [s, session] = await Promise.all([getSettings(), getMasjidSession()]);
      setSettings(s);
      if (session) {
        const m = await getMasjidById(session.id);
        if (m) setMasjid(m);
      }
    })();
  }, []);

  const pickPhoto = async (type: "groom" | "bride", source: "camera" | "gallery") => {
    if (source === "camera") {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please allow camera access to take a photo.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        if (type === "groom") setGroom((prev) => ({ ...prev, photo: uri }));
        else setBride((prev) => ({ ...prev, photo: uri }));
      }
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please allow gallery access to select a photo.");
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
        if (type === "groom") setGroom((prev) => ({ ...prev, photo: uri }));
        else setBride((prev) => ({ ...prev, photo: uri }));
      }
    }
  };

  const showPhotoOptions = (type: "groom" | "bride") => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ["Cancel", "Take Photo", "Choose from Gallery"], cancelButtonIndex: 0 },
        (buttonIndex) => {
          if (buttonIndex === 1) pickPhoto(type, "camera");
          else if (buttonIndex === 2) pickPhoto(type, "gallery");
        }
      );
    } else {
      Alert.alert("Upload Photo", "Choose an option", [
        { text: "Camera", onPress: () => pickPhoto(type, "camera") },
        { text: "Gallery", onPress: () => pickPhoto(type, "gallery") },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const validateStep0 = () => {
    if (!groom.name || !groom.fatherName || !groom.aadhaar || !groom.address) {
      Alert.alert("Required", "Please fill all groom details");
      return false;
    }
    if (groom.aadhaar.length !== 12) {
      Alert.alert("Invalid", "Groom's Aadhaar must be 12 digits");
      return false;
    }
    return true;
  };

  const validateStep1 = () => {
    if (!bride.name || !bride.fatherName || !bride.aadhaar || !bride.address) {
      Alert.alert("Required", "Please fill all bride details");
      return false;
    }
    if (bride.aadhaar.length !== 12) {
      Alert.alert("Invalid", "Bride's Aadhaar must be 12 digits");
      return false;
    }
    if (bride.aadhaar === groom.aadhaar) {
      Alert.alert("Invalid", "Groom and bride cannot have the same Aadhaar number");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!details.imam || !details.witness1 || !details.witness2 || !details.mahr || !details.dateOfNikah || !details.location) {
      Alert.alert("Required", "Please fill all nikah details");
      return false;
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

  const pickCouplePhoto = async (source: "camera" | "gallery") => {
    if (source === "camera") {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please allow camera access.");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setCouplePhoto(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      }
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Required", "Please allow gallery access.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setCouplePhoto(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
      }
    }
  };

  const showCouplePhotoOptions = () => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ["Cancel", "Take Photo", "Choose from Gallery"], cancelButtonIndex: 0 },
        (buttonIndex) => {
          if (buttonIndex === 1) pickCouplePhoto("camera");
          else if (buttonIndex === 2) pickCouplePhoto("gallery");
        }
      );
    } else {
      Alert.alert("Couple Photo", "Choose an option", [
        { text: "Camera", onPress: () => pickCouplePhoto("camera") },
        { text: "Gallery", onPress: () => pickCouplePhoto("gallery") },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const pickPaymentScreenshot = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Please allow access to your photos.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPaymentScreenshot(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
    }
  };

  const openUPIApp = () => {
    const upiId = masjid?.donationUpiId || settings?.upiId || "";
    const fee = settings?.nikahFee || "200";
    if (!upiId) {
      Alert.alert("No UPI ID", "This masjid has not set up a UPI ID yet. Please pay directly.");
      return;
    }
    const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(masjid?.name || "Nikah Naama")}&am=${fee}&cu=INR&tn=Nikah%20Registration%20Fee`;
    Linking.canOpenURL(upiUrl).then((supported) => {
      if (supported) {
        Linking.openURL(upiUrl);
      } else {
        Alert.alert("No UPI App Found", `Pay to UPI ID: ${upiId}\nAmount: ₹${fee}\n\nInstall GPay, PhonePe, or Paytm to pay directly.`);
      }
    });
  };

  const handleNext = () => {
    if (step === 0 && validateStep0()) setStep(1);
    else if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const handleSubmit = async () => {
    if (!validatePayment()) return;

    setLoading(true);
    try {
      const groomDup = await checkDuplicateAadhaar(groom.aadhaar);
      if (groomDup) {
        Alert.alert("Duplicate Marriage", "Groom already has an active nikah registration. Divorce must be marked before remarriage.");
        setLoading(false);
        return;
      }
      const brideDup = await checkDuplicateAadhaar(bride.aadhaar);
      if (brideDup) {
        Alert.alert("Duplicate Marriage", "Bride already has an active nikah registration. Divorce must be marked before remarriage.");
        setLoading(false);
        return;
      }

      const session = await getMasjidSession();
      if (!session) {
        Alert.alert("Error", "Session expired. Please login again.");
        router.replace("/masjid-login");
        return;
      }
      const currentMasjid = masjid || await getMasjidById(session.id);
      if (!currentMasjid) {
        Alert.alert("Error", "Masjid not found.");
        return;
      }

      const result = await registerNikah({
        masjidId: currentMasjid.masjidId,
        masjidName: currentMasjid.name,
        groom,
        bride,
        ...details,
        couplePhoto: couplePhoto || undefined,
        paymentScreenshot,
        paymentTransactionId: transactionId.trim(),
        nikahFee: settings?.nikahFee || "200",
      });

      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "Nikah Registered",
        `Certificate ID: ${result.certificateId}\n\nShare this ID with the couple. They can use it to view their certificate.`,
        [{ text: "View Certificate", onPress: () => router.replace({ pathname: "/certificate/[id]", params: { id: result.certificateId } }) },
         { text: "Done", onPress: () => router.back() }]
      );
    } catch {
      Alert.alert("Error", "Failed to register nikah. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const stepTitles = ["Groom Details", "Bride Details", "Nikah Details", "Payment"];

  const renderPhotoUpload = (type: "groom" | "bride") => {
    const photo = type === "groom" ? groom.photo : bride.photo;
    return (
      <View style={styles.photoSection}>
        <Text style={styles.inputLabel}>Photo (Optional)</Text>
        <View style={styles.photoRow}>
          <Pressable
            onPress={() => showPhotoOptions(type)}
            style={({ pressed }) => [styles.photoUploadBtn, { opacity: pressed ? 0.85 : 1 }]}
          >
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photoPreview} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Ionicons name="camera" size={28} color={Colors.textMuted} />
                <Text style={styles.photoPlaceholderText}>Add Photo</Text>
              </View>
            )}
          </Pressable>
          {photo ? (
            <Pressable
              onPress={() => {
                if (type === "groom") setGroom((prev) => ({ ...prev, photo: "" }));
                else setBride((prev) => ({ ...prev, photo: "" }));
              }}
              style={styles.photoRemoveBtn}
            >
              <Ionicons name="close-circle" size={22} color={Colors.error} />
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  };

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
    } catch {
      return dateStr;
    }
  };

  return (
    <View style={styles.container}>
      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={(date) => setDetails({ ...details, dateOfNikah: date })}
        currentDate={details.dateOfNikah}
      />

      <View style={[styles.header, { paddingTop: topPadding + 16 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => step === 0 ? router.back() : setStep(step - 1)} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Register Nikah</Text>
          <View style={styles.headerBtn} />
        </View>
        <View style={styles.stepIndicator}>
          {[0, 1, 2, 3].map((s) => (
            <React.Fragment key={s}>
              {s > 0 && <View style={[styles.stepLine, step >= s && styles.stepLineActive]} />}
              <View style={[styles.stepDot, step >= s && styles.stepDotActive]} />
            </React.Fragment>
          ))}
        </View>
        <Text style={styles.stepLabel}>Step {step + 1}: {stepTitles[step]}</Text>
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}
        bottomOffset={60}
      >
        {step === 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Ionicons name="person" size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>Groom Information</Text>
            </View>
            {renderPhotoUpload("groom")}
            <NikahFormInput label="Full Name" value={groom.name} onChangeText={(t) => setGroom({ ...groom, name: t })} placeholder="Groom's full name" />
            <NikahFormInput label="Father's Name" value={groom.fatherName} onChangeText={(t) => setGroom({ ...groom, fatherName: t })} placeholder="Father's full name" />
            <NikahFormInput label="Aadhaar Number" value={groom.aadhaar} onChangeText={(t) => setGroom({ ...groom, aadhaar: t.replace(/\D/g, "").slice(0, 12) })} placeholder="12-digit Aadhaar" keyboardType="numeric" />
            <NikahFormInput label="Address" value={groom.address} onChangeText={(t) => setGroom({ ...groom, address: t })} placeholder="Full address" multiline />
            <Pressable onPress={handleNext} style={({ pressed }) => [styles.primaryButton, { opacity: pressed ? 0.85 : 1 }]}>
              <Text style={styles.primaryButtonText}>Next: Bride Details</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </Pressable>
          </>
        )}

        {step === 1 && (
          <>
            <View style={styles.sectionHeader}>
              <Ionicons name="person" size={20} color="#D32F2F" />
              <Text style={styles.sectionTitle}>Bride Information</Text>
            </View>
            {renderPhotoUpload("bride")}
            <NikahFormInput label="Full Name" value={bride.name} onChangeText={(t) => setBride({ ...bride, name: t })} placeholder="Bride's full name" />
            <NikahFormInput label="Father's Name" value={bride.fatherName} onChangeText={(t) => setBride({ ...bride, fatherName: t })} placeholder="Father's full name" />
            <NikahFormInput label="Aadhaar Number" value={bride.aadhaar} onChangeText={(t) => setBride({ ...bride, aadhaar: t.replace(/\D/g, "").slice(0, 12) })} placeholder="12-digit Aadhaar" keyboardType="numeric" />
            <NikahFormInput label="Address" value={bride.address} onChangeText={(t) => setBride({ ...bride, address: t })} placeholder="Full address" multiline />
            <Pressable onPress={handleNext} style={({ pressed }) => [styles.primaryButton, { opacity: pressed ? 0.85 : 1 }]}>
              <Text style={styles.primaryButtonText}>Next: Nikah Details</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </Pressable>
          </>
        )}

        {step === 2 && (
          <>
            <View style={styles.sectionHeader}>
              <Ionicons name="document-text" size={20} color={Colors.accent} />
              <Text style={styles.sectionTitle}>Nikah Details</Text>
            </View>
            <NikahFormInput label="Imam / Qazi Name" value={details.imam} onChangeText={(t) => setDetails({ ...details, imam: t })} placeholder="Name of Imam who performed nikah" />
            <NikahFormInput label="Witness 1 Name" value={details.witness1} onChangeText={(t) => setDetails({ ...details, witness1: t })} placeholder="First witness name" />
            <NikahFormInput label="Witness 2 Name" value={details.witness2} onChangeText={(t) => setDetails({ ...details, witness2: t })} placeholder="Second witness name" />
            <NikahFormInput label="Mahr Amount (Rs.)" value={details.mahr} onChangeText={(t) => setDetails({ ...details, mahr: t })} placeholder="Mahr amount" keyboardType="numeric" />

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Date of Nikah</Text>
              <Pressable onPress={() => setShowDatePicker(true)} style={[styles.datePickerBtn]}>
                <Ionicons name="calendar" size={18} color={Colors.primary} />
                <Text style={[styles.datePickerText, !details.dateOfNikah && { color: Colors.textMuted }]}>
                  {details.dateOfNikah ? formatDateDisplay(details.dateOfNikah) : "Select date"}
                </Text>
                <Ionicons name="chevron-down" size={16} color={Colors.textMuted} />
              </Pressable>
            </View>

            <NikahFormInput label="Location" value={details.location} onChangeText={(t) => setDetails({ ...details, location: t })} placeholder="Where nikah was performed" />

            <View style={styles.couplePhotoSection}>
              <Text style={styles.inputLabel}>Wedding / Couple Photo (Optional)</Text>
              <Text style={styles.couplePhotoHint}>Upload a joint photo of the couple for the certificate</Text>
              <Pressable
                onPress={showCouplePhotoOptions}
                style={({ pressed }) => [styles.couplePhotoUploadArea, { opacity: pressed ? 0.85 : 1 }]}
              >
                {couplePhoto ? (
                  <Image source={{ uri: couplePhoto }} style={styles.couplePhotoPreview} resizeMode="cover" />
                ) : (
                  <View style={styles.couplePhotoPlaceholder}>
                    <Ionicons name="people" size={36} color={Colors.textMuted} />
                    <Text style={styles.couplePhotoPlaceholderText}>Tap to upload couple photo</Text>
                  </View>
                )}
              </Pressable>
              {couplePhoto ? (
                <Pressable onPress={() => setCouplePhoto("")} style={styles.photoRemoveBtn}>
                  <Ionicons name="trash-outline" size={16} color={Colors.error} />
                  <Text style={styles.removeText}>Remove Photo</Text>
                </Pressable>
              ) : null}
            </View>

            <Pressable onPress={handleNext} style={({ pressed }) => [styles.primaryButton, { opacity: pressed ? 0.85 : 1 }]}>
              <Text style={styles.primaryButtonText}>Next: Payment</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </Pressable>
          </>
        )}

        {step === 3 && (
          <>
            <View style={styles.paymentCard}>
              <View style={styles.paymentHeader}>
                <MaterialCommunityIcons name="cash-check" size={24} color={Colors.accent} />
                <Text style={styles.paymentTitle}>Nikah Registration Fee</Text>
              </View>

              <View style={styles.feeBox}>
                <Text style={styles.feeLabel}>Amount</Text>
                <Text style={styles.feeAmount}>₹{settings?.nikahFee || "200"}</Text>
                <Text style={styles.feeSub}>Pay to the Masjid</Text>
              </View>

              <View style={styles.upiRow}>
                <Ionicons name="wallet-outline" size={16} color={Colors.textSecondary} />
                <Text style={styles.upiLabel}>UPI ID: </Text>
                <Text style={styles.upiValue}>
                  {masjid?.donationUpiId || settings?.upiId || "Contact Masjid"}
                </Text>
              </View>

              {Platform.OS !== "web" && (
                <Pressable onPress={openUPIApp} style={({ pressed }) => [styles.upiPayBtn, { opacity: pressed ? 0.85 : 1 }]}>
                  <MaterialCommunityIcons name="cellphone-nfc" size={20} color={Colors.white} />
                  <Text style={styles.upiPayBtnText}>Pay via UPI App (GPay / PhonePe)</Text>
                </Pressable>
              )}

              <View style={styles.divider} />

              <Text style={styles.uploadLabel}>Upload Payment Screenshot *</Text>
              <Pressable onPress={pickPaymentScreenshot} style={({ pressed }) => [styles.uploadArea, { opacity: pressed ? 0.85 : 1 }]}>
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

              <NikahFormInput
                label="UPI Transaction ID / Reference Number *"
                value={transactionId}
                onChangeText={setTransactionId}
                placeholder="Enter transaction ID after payment"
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
                  <Text style={styles.primaryButtonText}>Register Nikah</Text>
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

function NikahFormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  keyboardType?: TextInput["props"]["keyboardType"];
  multiline?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && { minHeight: 60, textAlignVertical: "top" }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.textMuted}
        keyboardType={keyboardType}
        multiline={multiline}
      />
    </View>
  );
}

const dpStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  container: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 20,
    width: "100%",
    maxWidth: 400,
    maxHeight: "80%",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: Colors.text,
    textAlign: "center",
    marginBottom: 16,
  },
  pickerRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  pickerCol: { flex: 1 },
  pickerLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: 6,
  },
  scrollCol: { maxHeight: 200, borderRadius: 10, backgroundColor: Colors.background, overflow: "hidden" },
  pickerItem: { paddingVertical: 8, paddingHorizontal: 8, alignItems: "center" },
  pickerItemActive: { backgroundColor: Colors.primary, borderRadius: 8 },
  pickerText: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.text },
  pickerTextActive: { color: Colors.white, fontFamily: "Inter_600SemiBold" },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    backgroundColor: Colors.primaryLight,
    borderRadius: 10,
    marginBottom: 16,
  },
  previewText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.primary },
  btnRow: { flexDirection: "row", gap: 12 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.background,
    alignItems: "center",
  },
  cancelBtnText: { fontFamily: "Inter_500Medium", fontSize: 15, color: Colors.textSecondary },
  confirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
  },
  confirmBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15, color: Colors.white },
});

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
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 },
  sectionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.text },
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
  datePickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  datePickerText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.text,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
  },
  submitButton: { backgroundColor: Colors.accent },
  primaryButtonText: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: Colors.white },
  photoSection: { marginBottom: 16 },
  photoRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  photoUploadBtn: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
  },
  photoPreview: { width: "100%", height: "100%" },
  photoPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: Colors.surface },
  photoPlaceholderText: { fontFamily: "Inter_400Regular", fontSize: 10, color: Colors.textMuted, marginTop: 2 },
  photoRemoveBtn: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6 },
  removeText: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.error },
  couplePhotoSection: { marginBottom: 16 },
  couplePhotoHint: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textMuted, marginBottom: 8, marginTop: 2 },
  couplePhotoUploadArea: {
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    borderRadius: 12,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: Colors.surface,
  },
  couplePhotoPreview: { width: "100%", height: "100%" },
  couplePhotoPlaceholder: { alignItems: "center", gap: 8 },
  couplePhotoPlaceholderText: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textMuted },
  paymentCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.accent + "40",
    marginBottom: 8,
  },
  paymentHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16 },
  paymentTitle: { fontFamily: "Inter_700Bold", fontSize: 18, color: Colors.text },
  feeBox: {
    alignItems: "center",
    backgroundColor: Colors.accentLight || "#FFF8E7",
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.accent + "30",
  },
  feeLabel: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary },
  feeAmount: { fontFamily: "Inter_700Bold", fontSize: 32, color: Colors.accent, marginTop: 2 },
  feeSub: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textMuted, marginTop: 4 },
  upiRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 14, flexWrap: "wrap" },
  upiLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary },
  upiValue: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: Colors.primary },
  upiPayBtn: {
    backgroundColor: "#5F259F",
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 16,
  },
  upiPayBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.white },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 16 },
  uploadLabel: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.textSecondary, marginBottom: 8 },
  uploadArea: {
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: "dashed",
    borderRadius: 12,
    minHeight: 140,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 8,
  },
  screenshotPreview: { width: "100%", height: 160 },
  uploadPlaceholder: { alignItems: "center", gap: 8, padding: 20 },
  uploadPlaceholderText: { fontFamily: "Inter_400Regular", fontSize: 13, color: Colors.textMuted },
  removeBtn: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 12, alignSelf: "flex-end" },
  removeBtnText: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.error },
});
