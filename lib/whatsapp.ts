import { Linking, Platform, Alert } from "react-native";

function openWhatsApp(phone: string, message: string) {
  const cleanPhone = phone.replace(/\D/g, "");
  const encodedMsg = encodeURIComponent(message);
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodedMsg}`;

  if (Platform.OS === "web") {
    try {
      const w = window.open(waUrl, "_blank");
      if (!w) {
        window.location.href = waUrl;
      }
    } catch {
      window.location.href = waUrl;
    }
  } else {
    Linking.openURL(`whatsapp://send?phone=${cleanPhone}&text=${encodedMsg}`).catch(() => {
      Linking.openURL(waUrl).catch(() => {
        Alert.alert("WhatsApp Not Found", "Please install WhatsApp to share via WhatsApp.");
      });
    });
  }
}

function shareViaWhatsApp(message: string) {
  const encodedMsg = encodeURIComponent(message);
  const waUrl = `https://wa.me/?text=${encodedMsg}`;

  if (Platform.OS === "web") {
    try {
      const w = window.open(waUrl, "_blank");
      if (!w) {
        window.location.href = waUrl;
      }
    } catch {
      window.location.href = waUrl;
    }
  } else {
    Linking.openURL(`whatsapp://send?text=${encodedMsg}`).catch(() => {
      Linking.openURL(waUrl).catch(() => {
        Alert.alert("WhatsApp Not Found", "Please install WhatsApp to share via WhatsApp.");
      });
    });
  }
}

export function shareCredentialsViaWhatsApp(
  masjidName: string,
  masjidId: string,
  password: string,
  phone?: string
) {
  const message =
    `*Nikah Naama - Masjid Registration Approved* ✅\n\n` +
    `Assalamu Alaikum,\n\n` +
    `Your masjid *${masjidName}* has been approved.\n\n` +
    `🔑 *Login Credentials:*\n` +
    `Masjid ID: *${masjidId}*\n` +
    `Password: *${password}*\n\n` +
    `Please keep these credentials safe and use them to login to Nikah Naama app.\n\n` +
    `JazakAllah Khair`;

  if (phone) {
    openWhatsApp(phone, message);
  } else {
    shareViaWhatsApp(message);
  }
}

export function shareCertificateViaWhatsApp(
  certificateId: string,
  groomName: string,
  brideName: string,
  dateOfNikah: string,
  masjidName: string,
  imamName: string
) {
  const formattedDate = new Date(dateOfNikah).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const message =
    `*Nikah Naama - Marriage Certificate* 📜\n\n` +
    `بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ\n\n` +
    `🕌 *${masjidName}*\n\n` +
    `Certificate No: *${certificateId}*\n\n` +
    `🤵 Groom: *${groomName}*\n` +
    `👰 Bride: *${brideName}*\n` +
    `📅 Date of Nikah: *${formattedDate}*\n` +
    `👳 Imam/Qazi: *${imamName}*\n\n` +
    `This nikah has been registered and certified through Nikah Naama.\n\n` +
    `Masha Allah! May Allah bless this union. 🤲`;

  shareViaWhatsApp(message);
}

export function shareRegistrationConfirmation(
  masjidId: string,
  masjidName: string,
  phone?: string
) {
  const message =
    `*Nikah Naama - Registration Received* 📋\n\n` +
    `Assalamu Alaikum,\n\n` +
    `Your masjid *${masjidName}* registration has been submitted.\n\n` +
    `Masjid ID: *${masjidId}*\n\n` +
    `Your registration is pending admin approval. You will receive login credentials once approved.\n\n` +
    `JazakAllah Khair`;

  if (phone) {
    openWhatsApp(phone, message);
  } else {
    shareViaWhatsApp(message);
  }
}

export function shareDonationReceipt(
  masjidName: string,
  amount: string,
  upiId: string
) {
  const message =
    `*Nikah Naama - Donation* 🤲\n\n` +
    `Alhamdulillah! Thank you for your generous donation.\n\n` +
    `🕌 Masjid: *${masjidName}*\n` +
    `💰 Amount: *₹${amount}*\n` +
    `📱 UPI ID: *${upiId}*\n\n` +
    `"The believer's shade on the Day of Resurrection will be his charity."\n` +
    `- Prophet Muhammad (PBUH)\n\n` +
    `May Allah accept your sadaqah. Ameen.`;

  shareViaWhatsApp(message);
}

export { shareViaWhatsApp, openWhatsApp };
