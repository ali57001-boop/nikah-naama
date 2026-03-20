import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  ActivityIndicator,
  Image,
  Share,
  Alert,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import Colors from "@/constants/colors";
import { getNikahByCertificateId, NikahRegistration } from "@/lib/storage";
import { shareCertificateViaWhatsApp } from "@/lib/whatsapp";

function generateCertificateHTML(nikah: NikahRegistration): string {
  const dateOfNikah = new Date(nikah.dateOfNikah).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
  const dateOfIssue = new Date(nikah.createdAt).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  body { font-family: 'Georgia', serif; margin: 0; padding: 20px; background: #fff; }
  .cert { border: 3px double #C8A951; padding: 30px; max-width: 700px; margin: 0 auto; position: relative; }
  .cert::before { content: ''; position: absolute; top: 8px; left: 8px; right: 8px; bottom: 8px; border: 1px solid #C8A951; pointer-events: none; }
  .header { text-align: center; margin-bottom: 10px; }
  .bismillah { font-size: 22px; color: #C8A951; margin-bottom: 4px; }
  .masjid-name { font-size: 28px; color: #0D6B3F; font-weight: bold; margin: 10px 0; letter-spacing: 2px; text-transform: uppercase; border-bottom: 2px solid #C8A951; padding-bottom: 8px; }
  .title { font-size: 26px; color: #0D6B3F; font-weight: bold; letter-spacing: 3px; margin: 8px 0 4px; }
  .subtitle { font-size: 14px; color: #0D6B3F; font-weight: bold; letter-spacing: 2px; }
  .cert-id { font-size: 13px; color: #0D6B3F; margin: 6px 0; }
  .divider { border-top: 1px solid rgba(200,169,81,0.4); margin: 14px 40px; text-align: center; }
  .declaration { text-align: center; font-size: 14px; color: #444; line-height: 1.6; margin: 10px 20px; }
  .bold { font-weight: bold; color: #222; }
  .couple { display: flex; gap: 20px; margin: 15px 0; }
  .person-card { flex: 1; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
  .person-header { padding: 6px 12px; font-weight: bold; font-size: 13px; }
  .groom-header { background: #E8F5E9; color: #0D6B3F; }
  .bride-header { background: #FFF0F0; color: #D32F2F; }
  .person-body { padding: 10px 12px; font-size: 12px; }
  .person-body p { margin: 4px 0; }
  .label { color: #888; }
  .mahr { text-align: center; background: #F5ECD0; padding: 12px; border-radius: 8px; margin: 10px 20px; }
  .mahr-label { font-size: 11px; color: #666; }
  .mahr-value { font-size: 22px; font-weight: bold; color: #A68A3E; }
  .details { margin: 10px 20px; font-size: 13px; }
  .detail-row { display: flex; justify-content: space-between; margin: 4px 0; }
  .detail-label { color: #888; }
  .couple-photo-section { text-align: center; margin: 14px 20px; }
  .couple-photo-label { font-size: 11px; color: #888; margin-bottom: 6px; }
  .couple-photo { width: 220px; height: 165px; object-fit: cover; border-radius: 10px; border: 2px solid #C8A951; }
  .signatures { display: flex; flex-wrap: wrap; margin: 15px 20px; gap: 10px; }
  .sig-slot { width: 45%; text-align: center; }
  .sig-line { border-top: 1px solid #ccc; margin-bottom: 4px; margin-top: 40px; }
  .sig-label { font-size: 10px; color: #888; }
  .status { text-align: center; padding: 6px; border-radius: 6px; margin: 8px 20px; font-size: 13px; font-weight: bold; }
  .active { background: #E8F5E9; color: #2E7D32; }
  .divorced { background: #FFEBEE; color: #D32F2F; }
</style>
</head>
<body>
<div class="cert">
  <div class="header">
    <div class="bismillah">&#1576;&#1616;&#1587;&#1618;&#1605;&#1616; &#1575;&#1604;&#1604;&#1617;&#1648;&#1607;&#1616; &#1575;&#1604;&#1585;&#1617;&#1614;&#1581;&#1618;&#1605;&#1648;&#1606;&#1616; &#1575;&#1604;&#1585;&#1617;&#1614;&#1581;&#1616;&#1610;&#1618;&#1605;&#1616;</div>
    <div style="font-size:10px;color:#888;">In the name of Allah, the Most Gracious, the Most Merciful</div>
    <div class="masjid-name">${nikah.masjidName}</div>
    <div class="divider"></div>
    <div class="subtitle">NIKAH NAAMA - Marriage Certificate</div>
    <div class="cert-id">Certificate No. <strong>${nikah.certificateId}</strong></div>
  </div>
  <div class="status ${nikah.status}">${nikah.status === "active" ? "Active Marriage" : "Divorced"}</div>
  <div class="divider"></div>
  <div class="declaration">
    This is to certify that the Nikah (Islamic Marriage) was solemnized on
    <span class="bold">${dateOfNikah}</span> at <span class="bold">${nikah.location}</span>
  </div>
  ${nikah.couplePhoto ? `<div class="couple-photo-section"><div class="couple-photo-label">Wedding Photo</div><img class="couple-photo" src="${nikah.couplePhoto}" alt="Couple Photo"/></div>` : ''}
  <div class="couple">
    <div class="person-card">
      <div class="person-header groom-header">Groom</div>
      <div class="person-body">
        <p><span class="label">Name:</span> ${nikah.groom.name}</p>
        <p><span class="label">Father:</span> ${nikah.groom.fatherName}</p>
        <p><span class="label">Address:</span> ${nikah.groom.address}</p>
      </div>
    </div>
    <div class="person-card">
      <div class="person-header bride-header">Bride</div>
      <div class="person-body">
        <p><span class="label">Name:</span> ${nikah.bride.name}</p>
        <p><span class="label">Father:</span> ${nikah.bride.fatherName}</p>
        <p><span class="label">Address:</span> ${nikah.bride.address}</p>
      </div>
    </div>
  </div>
  <div class="mahr">
    <div class="mahr-label">Mahr (Dower)</div>
    <div class="mahr-value">Rs. ${nikah.mahr}</div>
  </div>
  <div class="divider"></div>
  <div class="details">
    <div class="detail-row"><span class="detail-label">Imam / Qazi</span><span>${nikah.imam}</span></div>
    <div class="detail-row"><span class="detail-label">Witness 1</span><span>${nikah.witness1}</span></div>
    <div class="detail-row"><span class="detail-label">Witness 2</span><span>${nikah.witness2}</span></div>
    <div class="detail-row"><span class="detail-label">Date of Issue</span><span>${dateOfIssue}</span></div>
  </div>
  <div class="divider"></div>
  <div class="signatures">
    <div class="sig-slot"><div class="sig-line"></div><div class="sig-label">Groom</div></div>
    <div class="sig-slot"><div class="sig-line"></div><div class="sig-label">Bride</div></div>
    <div class="sig-slot"><div class="sig-line"></div><div class="sig-label">Witness 1</div></div>
    <div class="sig-slot"><div class="sig-line"></div><div class="sig-label">Witness 2</div></div>
    <div class="sig-slot"><div class="sig-line"></div><div class="sig-label">Imam/Qazi</div></div>
    <div class="sig-slot"><div class="sig-line"></div><div class="sig-label">Masjid Authority</div></div>
  </div>
</div>
</body>
</html>`;
}

export default function CertificateViewScreen() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const { id } = useLocalSearchParams<{ id: string }>();
  const [nikah, setNikah] = useState<NikahRegistration | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (id) {
        const data = await getNikahByCertificateId(id);
        if (data) setNikah(data);
      }
      setLoading(false);
    })();
  }, [id]);

  const handlePrint = async () => {
    if (!nikah) return;
    try {
      const html = generateCertificateHTML(nikah);
      await Print.printAsync({ html });
    } catch {
      Alert.alert("Error", "Could not print the certificate.");
    }
  };

  const handleShare = async () => {
    if (!nikah) return;
    try {
      const html = generateCertificateHTML(nikah);
      const { uri } = await Print.printToFileAsync({ html });
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Share Certificate" });
      } else {
        await Share.share({
          message: `Nikah Certificate\nCertificate No: ${nikah.certificateId}\nGroom: ${nikah.groom.name}\nBride: ${nikah.bride.name}\nDate: ${nikah.dateOfNikah}\nMasjid: ${nikah.masjidName}`,
        });
      }
    } catch {
      try {
        await Share.share({
          message: `Nikah Certificate\nCertificate No: ${nikah.certificateId}\nGroom: ${nikah.groom.name}\nBride: ${nikah.bride.name}\nDate: ${nikah.dateOfNikah}\nMasjid: ${nikah.masjidName}`,
        });
      } catch {
        Alert.alert("Error", "Could not share the certificate.");
      }
    }
  };

  const handleWhatsAppShare = () => {
    if (!nikah) return;
    shareCertificateViaWhatsApp(
      nikah.certificateId,
      nikah.groom.name,
      nikah.bride.name,
      nikah.dateOfNikah,
      nikah.masjidName,
      nikah.imam
    );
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
        <Text style={styles.errorText}>Certificate not found</Text>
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
        <Text style={styles.headerTitle}>Nikah Certificate</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={handleWhatsAppShare} style={styles.headerIconBtn} testID="whatsapp-btn">
            <Ionicons name="logo-whatsapp" size={22} color="#25D366" />
          </Pressable>
          <Pressable onPress={handleShare} style={styles.headerIconBtn} testID="share-btn">
            <Ionicons name="share-outline" size={22} color={Colors.primary} />
          </Pressable>
          <Pressable onPress={handlePrint} style={styles.headerIconBtn} testID="print-btn">
            <Ionicons name="print-outline" size={22} color={Colors.primary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 24 }]}
      >
        <View style={styles.certificate}>
          <View style={styles.certBorderTop} />

          <View style={styles.certHeader}>
            <Text style={styles.bismillah}>&#1576;&#1616;&#1587;&#1618;&#1605;&#1616; &#1575;&#1604;&#1604;&#1617;&#1648;&#1607;&#1616; &#1575;&#1604;&#1585;&#1617;&#1614;&#1581;&#1618;&#1605;&#1648;&#1606;&#1616; &#1575;&#1604;&#1585;&#1617;&#1614;&#1581;&#1616;&#1610;&#1618;&#1605;&#1616;</Text>
            <Text style={styles.bismillahEn}>In the name of Allah, the Most Gracious, the Most Merciful</Text>

            <View style={styles.certDivider}>
              <View style={styles.certDividerLine} />
              <MaterialCommunityIcons name="star-four-points" size={12} color={Colors.accent} />
              <View style={styles.certDividerLine} />
            </View>

            <View style={styles.masjidHeaderContainer}>
              <MaterialCommunityIcons name="mosque" size={24} color={Colors.primary} />
              <Text style={styles.masjidHeaderName}>{nikah.masjidName}</Text>
            </View>

            <View style={styles.certDivider}>
              <View style={styles.certDividerLine} />
              <MaterialCommunityIcons name="star-four-points" size={10} color={Colors.accent} />
              <View style={styles.certDividerLine} />
            </View>

            <Text style={styles.certSubtitleText}>NIKAH NAAMA - Marriage Certificate</Text>
          </View>

          <View style={styles.certIdContainer}>
            <Text style={styles.certIdLabel}>Certificate No.</Text>
            <Text style={styles.certIdValue}>{nikah.certificateId}</Text>
          </View>

          <View style={[styles.statusContainer, {
            backgroundColor: nikah.status === "active" ? Colors.successLight : Colors.errorLight,
          }]}>
            <Ionicons
              name={nikah.status === "active" ? "checkmark-circle" : "alert-circle"}
              size={16}
              color={nikah.status === "active" ? Colors.success : Colors.error}
            />
            <Text style={[styles.statusLabel, {
              color: nikah.status === "active" ? Colors.success : Colors.error,
            }]}>
              {nikah.status === "active" ? "Active Marriage" : "Divorced"}
            </Text>
          </View>

          <View style={styles.certDivider}>
            <View style={styles.certDividerLine} />
            <MaterialCommunityIcons name="star-four-points" size={10} color={Colors.accent} />
            <View style={styles.certDividerLine} />
          </View>

          <Text style={styles.declarationText}>
            This is to certify that the Nikah (Islamic Marriage) was solemnized on{" "}
            <Text style={styles.declarationBold}>{new Date(nikah.dateOfNikah).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })}</Text>
            {" "}at <Text style={styles.declarationBold}>{nikah.location}</Text>
          </Text>

          {!!nikah.couplePhoto && (
            <View style={styles.couplePhotoWrapper}>
              <Image source={{ uri: nikah.couplePhoto }} style={styles.couplePhotoImg} resizeMode="cover" />
              <Text style={styles.couplePhotoCaption}>Wedding Photo</Text>
            </View>
          )}

          {(nikah.groom.photo || nikah.bride.photo) && (
            <View style={styles.couplePhotos}>
              <View style={styles.photoContainer}>
                {nikah.groom.photo ? (
                  <Image source={{ uri: nikah.groom.photo }} style={styles.couplePhoto} />
                ) : (
                  <View style={styles.photoFallback}>
                    <Ionicons name="person" size={28} color={Colors.textMuted} />
                  </View>
                )}
                <Text style={styles.photoLabel}>Groom</Text>
              </View>
              <View style={styles.heartBetween}>
                <Ionicons name="heart" size={18} color={Colors.error} />
              </View>
              <View style={styles.photoContainer}>
                {nikah.bride.photo ? (
                  <Image source={{ uri: nikah.bride.photo }} style={styles.couplePhoto} />
                ) : (
                  <View style={styles.photoFallback}>
                    <Ionicons name="person" size={28} color={Colors.textMuted} />
                  </View>
                )}
                <Text style={styles.photoLabel}>Bride</Text>
              </View>
            </View>
          )}

          <View style={styles.coupleSection}>
            <View style={styles.personCard}>
              <View style={[styles.personCardHeader, { backgroundColor: Colors.primaryLight }]}>
                <Ionicons name="person" size={16} color={Colors.primary} />
                <Text style={[styles.personCardTitle, { color: Colors.primary }]}>Groom</Text>
              </View>
              <View style={styles.personCardBody}>
                <DetailRow label="Name" value={nikah.groom.name} />
                <DetailRow label="Father's Name" value={nikah.groom.fatherName} />
                <DetailRow label="Address" value={nikah.groom.address} />
              </View>
            </View>

            {!(nikah.groom.photo || nikah.bride.photo) && (
              <View style={styles.heartContainer}>
                <Ionicons name="heart" size={20} color={Colors.error} />
              </View>
            )}

            <View style={styles.personCard}>
              <View style={[styles.personCardHeader, { backgroundColor: "#FFF0F0" }]}>
                <Ionicons name="person" size={16} color="#D32F2F" />
                <Text style={[styles.personCardTitle, { color: "#D32F2F" }]}>Bride</Text>
              </View>
              <View style={styles.personCardBody}>
                <DetailRow label="Name" value={nikah.bride.name} />
                <DetailRow label="Father's Name" value={nikah.bride.fatherName} />
                <DetailRow label="Address" value={nikah.bride.address} />
              </View>
            </View>
          </View>

          <View style={styles.mahrContainer}>
            <Text style={styles.mahrLabel}>Mahr (Dower)</Text>
            <Text style={styles.mahrValue}>Rs. {nikah.mahr}</Text>
          </View>

          <View style={styles.certDivider}>
            <View style={styles.certDividerLine} />
            <MaterialCommunityIcons name="star-four-points" size={10} color={Colors.accent} />
            <View style={styles.certDividerLine} />
          </View>

          <View style={styles.detailsSection}>
            <DetailRow label="Imam / Qazi" value={nikah.imam} />
            <DetailRow label="Witness 1" value={nikah.witness1} />
            <DetailRow label="Witness 2" value={nikah.witness2} />
            <DetailRow label="Date of Issue" value={new Date(nikah.createdAt).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })} />
          </View>

          <View style={styles.certDivider}>
            <View style={styles.certDividerLine} />
            <MaterialCommunityIcons name="star-four-points" size={10} color={Colors.accent} />
            <View style={styles.certDividerLine} />
          </View>

          <Text style={styles.signaturesTitle}>Signatures</Text>
          <View style={styles.signaturesGrid}>
            {["Groom", "Bride", "Witness 1", "Witness 2", "Imam/Qazi", "Masjid Authority"].map((label) => (
              <View key={label} style={styles.signatureSlot}>
                <View style={styles.signatureLine} />
                <Text style={styles.signatureLabel}>{label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.certBorderBottom} />
        </View>

        <View style={styles.actionBtnRow}>
          <Pressable onPress={handlePrint} style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.85 : 1 }]}>
            <Ionicons name="print" size={20} color={Colors.white} />
            <Text style={styles.actionBtnText}>Print Certificate</Text>
          </Pressable>
          <Pressable onPress={handleShare} style={({ pressed }) => [styles.actionBtn, styles.shareBtn, { opacity: pressed ? 0.85 : 1 }]}>
            <Ionicons name="share-social" size={20} color={Colors.white} />
            <Text style={styles.actionBtnText}>Share as PDF</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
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
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20, color: Colors.text, flex: 1, textAlign: "center" },
  headerActions: { flexDirection: "row", gap: 4 },
  headerIconBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: Colors.primaryLight },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16 },
  certificate: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.accent + "40",
    shadowColor: Colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 4,
  },
  certBorderTop: { height: 6, backgroundColor: Colors.accent },
  certBorderBottom: { height: 6, backgroundColor: Colors.accent },
  certHeader: { alignItems: "center", paddingTop: 24, paddingHorizontal: 20 },
  bismillah: { fontSize: 20, color: Colors.accent, textAlign: "center" },
  bismillahEn: { fontFamily: "Inter_400Regular", fontSize: 10, color: Colors.textMuted, textAlign: "center", marginTop: 4 },
  masjidHeaderContainer: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.primary + "30",
    width: "100%",
  },
  masjidHeaderName: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: Colors.primary,
    textAlign: "center",
    letterSpacing: 1,
    textTransform: "uppercase" as const,
  },
  certDivider: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginVertical: 14, paddingHorizontal: 20, gap: 8 },
  certDividerLine: { flex: 1, height: 1, backgroundColor: Colors.accent + "30" },
  certTitle: { fontFamily: "Inter_700Bold", fontSize: 22, color: Colors.primary, letterSpacing: 2, marginTop: 8 },
  certSubtitle: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  certSubtitleText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.primary, letterSpacing: 1.5, marginTop: 4 },
  certIdContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
    paddingHorizontal: 20,
  },
  certIdLabel: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textSecondary },
  certIdValue: { fontFamily: "Inter_700Bold", fontSize: 14, color: Colors.primary },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 12,
    marginHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 10,
  },
  statusLabel: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  declarationText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: "center",
    paddingHorizontal: 24,
    lineHeight: 20,
  },
  declarationBold: { fontFamily: "Inter_600SemiBold", color: Colors.text },
  couplePhotos: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    marginVertical: 16,
    paddingHorizontal: 20,
  },
  photoContainer: { alignItems: "center", gap: 6 },
  couplePhoto: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: Colors.accent,
  },
  photoFallback: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.background,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  photoLabel: { fontFamily: "Inter_500Medium", fontSize: 11, color: Colors.textSecondary },
  couplePhotoWrapper: {
    alignItems: "center",
    marginVertical: 14,
    paddingHorizontal: 20,
  },
  couplePhotoImg: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.accent,
  },
  couplePhotoCaption: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
    textAlign: "center",
  },
  heartBetween: { paddingBottom: 20 },
  coupleSection: { paddingHorizontal: 16, marginTop: 4 },
  personCard: {
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: 8,
  },
  personCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  personCardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  personCardBody: { padding: 14, gap: 6 },
  heartContainer: { alignItems: "center", paddingVertical: 4 },
  mahrContainer: {
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 4,
    paddingVertical: 14,
    backgroundColor: Colors.accentLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.accent + "30",
  },
  mahrLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: Colors.textSecondary },
  mahrValue: { fontFamily: "Inter_700Bold", fontSize: 20, color: Colors.accentDark, marginTop: 2 },
  detailsSection: { paddingHorizontal: 20, gap: 8 },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  detailLabel: { fontFamily: "Inter_400Regular", fontSize: 12, color: Colors.textMuted, flex: 1 },
  detailValue: { fontFamily: "Inter_500Medium", fontSize: 13, color: Colors.text, flex: 2, textAlign: "right" },
  signaturesTitle: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: Colors.textSecondary, textAlign: "center" },
  signaturesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  signatureSlot: {
    width: "46%",
    alignItems: "center",
    paddingVertical: 8,
  },
  signatureLine: { width: "80%", height: 1, backgroundColor: Colors.border, marginBottom: 6 },
  signatureLabel: { fontFamily: "Inter_400Regular", fontSize: 10, color: Colors.textMuted },
  actionBtnRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
  },
  shareBtn: { backgroundColor: Colors.accent },
  actionBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14, color: Colors.white },
});
