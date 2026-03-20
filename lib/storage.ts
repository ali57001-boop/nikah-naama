import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from './query-client';

const KEYS = {
  ADMIN_SESSION: 'admin_session',
  MASJID_SESSION: 'masjid_session',
};

export interface CommitteeMember {
  role: string;
  name: string;
  aadhaar: string;
  phone: string;
  email: string;
}

export interface Masjid {
  id: string;
  masjidId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pin: string;
  phone: string;
  email: string;
  donationUpiId?: string;
  committee: CommitteeMember[];
  status: 'pending' | 'approved' | 'rejected';
  password: string;
  subscriptionExpiry: string;
  paymentVerified: boolean;
  paymentScreenshot?: string;
  paymentTransactionId?: string;
  createdAt: string;
}

export interface NikahRegistration {
  id: string;
  certificateId: string;
  masjidId: string;
  masjidName: string;
  groom: {
    name: string;
    fatherName: string;
    aadhaar: string;
    address: string;
    photo?: string;
  };
  bride: {
    name: string;
    fatherName: string;
    aadhaar: string;
    address: string;
    photo?: string;
  };
  imam: string;
  witness1: string;
  witness2: string;
  mahr: string;
  dateOfNikah: string;
  location: string;
  status: 'active' | 'divorced';
  couplePhoto?: string;
  paymentScreenshot?: string;
  paymentTransactionId?: string;
  nikahFee?: string;
  createdAt: string;
}

export interface MatrimonyProposal {
  id: string;
  proposalId: string;
  name: string;
  age: string;
  gender: 'male' | 'female';
  education: string;
  occupation: string;
  city: string;
  state: string;
  about: string;
  fatherName: string;
  contactPhone: string;
  contactEmail: string;
  photo?: string;
  postedBy: 'admin' | 'masjid';
  masjidId?: string;
  masjidName?: string;
  status: 'active' | 'closed';
  createdAt: string;
}

export type JobRole = 'Aalim' | 'Hafiz' | 'Qari' | 'Mufti' | 'Muezzin';

export const JOB_ROLES: JobRole[] = ['Aalim', 'Hafiz', 'Qari', 'Mufti', 'Muezzin'];

export interface JobVacancy {
  id: string;
  jobId: string;
  role: JobRole;
  masjidId: string;
  masjidName: string;
  masjidCity: string;
  masjidState: string;
  description: string;
  salary: string;
  accommodation: string;
  experience: string;
  contactPhone: string;
  contactEmail: string;
  status: 'open' | 'closed';
  createdAt: string;
}

export interface JobProfile {
  id: string;
  profileId: string;
  name: string;
  age: string;
  role: JobRole;
  qualification: string;
  experience: string;
  currentCity: string;
  currentState: string;
  phone: string;
  email: string;
  about: string;
  photo?: string;
  masjidId?: string | null;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface AppSettings {
  upiId: string;
  registrationFee: string;
  renewalFee: string;
  nikahFee: string;
  adminPassword: string;
}

export async function getSettings(): Promise<AppSettings> {
  const res = await apiRequest("GET", "/api/settings");
  return await res.json();
}

export async function updateSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
  const res = await apiRequest("PUT", "/api/settings", settings);
  return await res.json();
}

export async function adminLogin(password: string): Promise<boolean> {
  const res = await apiRequest("POST", "/api/admin/login", { password });
  const data = await res.json();
  if (data.success) {
    await AsyncStorage.setItem(KEYS.ADMIN_SESSION, 'true');
    return true;
  }
  return false;
}

export async function isAdminLoggedIn(): Promise<boolean> {
  const session = await AsyncStorage.getItem(KEYS.ADMIN_SESSION);
  return session === 'true';
}

export async function adminLogout(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.ADMIN_SESSION);
}

export async function getAllMasjids(): Promise<Masjid[]> {
  const res = await apiRequest("GET", "/api/masjids");
  return await res.json();
}

export async function getMasjidById(id: string): Promise<Masjid | undefined> {
  try {
    const res = await apiRequest("GET", `/api/masjids/${id}`);
    return await res.json();
  } catch {
    return undefined;
  }
}

export async function registerMasjid(masjid: Omit<Masjid, 'id' | 'masjidId' | 'status' | 'password' | 'subscriptionExpiry' | 'paymentVerified' | 'createdAt'>): Promise<Masjid> {
  const res = await apiRequest("POST", "/api/masjids/register", masjid);
  return await res.json();
}

export async function approveMasjid(id: string): Promise<Masjid | null> {
  try {
    const res = await apiRequest("PUT", `/api/masjids/${id}/approve`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function rejectMasjid(id: string): Promise<Masjid | null> {
  try {
    const res = await apiRequest("PUT", `/api/masjids/${id}/reject`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function getApprovedMasjidsWithDonation(): Promise<Masjid[]> {
  const res = await apiRequest("GET", "/api/masjids/donations");
  return await res.json();
}

export async function updateMasjidDonationUpi(id: string, upiId: string): Promise<Masjid | null> {
  try {
    const res = await apiRequest("PUT", `/api/masjids/${id}/donation-upi`, { upiId });
    return await res.json();
  } catch {
    return null;
  }
}

export async function masjidLogin(masjidId: string, password: string): Promise<Masjid | null> {
  const res = await apiRequest("POST", "/api/masjids/login", { masjidId, password });
  const data = await res.json();
  if (data.success) {
    await AsyncStorage.setItem(KEYS.MASJID_SESSION, JSON.stringify({ id: data.masjid.id, masjidId: data.masjid.masjidId }));
    return data.masjid;
  }
  return null;
}

export async function getMasjidSession(): Promise<{ id: string; masjidId: string } | null> {
  const data = await AsyncStorage.getItem(KEYS.MASJID_SESSION);
  return data ? JSON.parse(data) : null;
}

export async function masjidLogout(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.MASJID_SESSION);
}

export async function getAllNikahs(): Promise<NikahRegistration[]> {
  const res = await apiRequest("GET", "/api/nikahs");
  return await res.json();
}

export async function getNikahsByMasjid(masjidId: string): Promise<NikahRegistration[]> {
  const res = await apiRequest("GET", `/api/nikahs/masjid/${masjidId}`);
  return await res.json();
}

export async function getNikahByCertificateId(certificateId: string): Promise<NikahRegistration | undefined> {
  try {
    const res = await apiRequest("GET", `/api/nikahs/certificate/${certificateId}`);
    return await res.json();
  } catch {
    return undefined;
  }
}

export async function getNikahById(id: string): Promise<NikahRegistration | undefined> {
  try {
    const res = await apiRequest("GET", `/api/nikahs/${id}`);
    return await res.json();
  } catch {
    return undefined;
  }
}

export async function checkDuplicateAadhaar(aadhaar: string): Promise<NikahRegistration | undefined> {
  const res = await apiRequest("GET", `/api/nikahs/check-aadhaar/${aadhaar}`);
  const data = await res.json();
  if (data.duplicate) return data.nikah;
  return undefined;
}

export async function registerNikah(
  nikah: Omit<NikahRegistration, 'id' | 'certificateId' | 'status' | 'createdAt'>
): Promise<NikahRegistration> {
  const res = await apiRequest("POST", "/api/nikahs", nikah);
  return await res.json();
}

export async function updateNikah(id: string, updates: Partial<Omit<NikahRegistration, 'id' | 'certificateId' | 'createdAt'>>): Promise<NikahRegistration | null> {
  try {
    const res = await apiRequest("PUT", `/api/nikahs/${id}`, updates);
    return await res.json();
  } catch {
    return null;
  }
}

export async function markDivorce(nikahId: string): Promise<NikahRegistration | null> {
  try {
    const res = await apiRequest("PUT", `/api/nikahs/${nikahId}/divorce`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function getAllProposals(): Promise<MatrimonyProposal[]> {
  const res = await apiRequest("GET", "/api/matrimony/all");
  return await res.json();
}

export async function getActiveProposals(): Promise<MatrimonyProposal[]> {
  const res = await apiRequest("GET", "/api/matrimony");
  return await res.json();
}

export async function getProposalsByMasjid(masjidId: string): Promise<MatrimonyProposal[]> {
  const res = await apiRequest("GET", `/api/matrimony/masjid/${masjidId}`);
  return await res.json();
}

export async function addProposal(
  proposal: Omit<MatrimonyProposal, 'id' | 'proposalId' | 'status' | 'createdAt'>
): Promise<MatrimonyProposal> {
  const res = await apiRequest("POST", "/api/matrimony", proposal);
  return await res.json();
}

export async function closeProposal(id: string): Promise<MatrimonyProposal | null> {
  try {
    const res = await apiRequest("PUT", `/api/matrimony/${id}/close`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function updateProposal(
  id: string,
  data: Partial<MatrimonyProposal>
): Promise<MatrimonyProposal | null> {
  try {
    const res = await apiRequest("PUT", `/api/matrimony/${id}`, data);
    return await res.json();
  } catch {
    return null;
  }
}

export async function deleteProposal(id: string): Promise<boolean> {
  try {
    await apiRequest("DELETE", `/api/matrimony/${id}`);
    return true;
  } catch {
    return false;
  }
}

export async function getAllJobs(): Promise<JobVacancy[]> {
  const res = await apiRequest("GET", "/api/jobs/all");
  return await res.json();
}

export async function getOpenJobs(): Promise<JobVacancy[]> {
  const res = await apiRequest("GET", "/api/jobs");
  return await res.json();
}

export async function getJobsByMasjid(masjidId: string): Promise<JobVacancy[]> {
  const res = await apiRequest("GET", `/api/jobs/masjid/${masjidId}`);
  return await res.json();
}

export async function addJob(
  job: Omit<JobVacancy, 'id' | 'jobId' | 'status' | 'createdAt'>
): Promise<JobVacancy> {
  const res = await apiRequest("POST", "/api/jobs", job);
  return await res.json();
}

export async function closeJob(id: string): Promise<JobVacancy | null> {
  try {
    const res = await apiRequest("PUT", `/api/jobs/${id}/close`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function updateJob(id: string, data: Partial<JobVacancy>): Promise<JobVacancy | null> {
  try {
    const res = await apiRequest("PUT", `/api/jobs/${id}`, data);
    return await res.json();
  } catch {
    return null;
  }
}

export async function deleteJob(id: string): Promise<boolean> {
  try {
    await apiRequest("DELETE", `/api/jobs/${id}`);
    return true;
  } catch {
    return false;
  }
}

export async function getAllProfiles(): Promise<JobProfile[]> {
  const res = await apiRequest("GET", "/api/profiles/all");
  return await res.json();
}

export async function getActiveProfiles(): Promise<JobProfile[]> {
  const res = await apiRequest("GET", "/api/profiles");
  return await res.json();
}

export async function getProfilesByMasjid(masjidId: string): Promise<JobProfile[]> {
  const res = await apiRequest("GET", `/api/profiles/masjid/${masjidId}`);
  return await res.json();
}

export async function addProfile(
  profile: Omit<JobProfile, 'id' | 'profileId' | 'status' | 'createdAt'>
): Promise<JobProfile> {
  const res = await apiRequest("POST", "/api/profiles", profile);
  return await res.json();
}

export async function deactivateProfile(id: string): Promise<JobProfile | null> {
  try {
    const res = await apiRequest("PUT", `/api/profiles/${id}/deactivate`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function updateProfile(id: string, data: Partial<JobProfile>): Promise<JobProfile | null> {
  try {
    const res = await apiRequest("PUT", `/api/profiles/${id}`, data);
    return await res.json();
  } catch {
    return null;
  }
}

export async function deleteProfile(id: string): Promise<boolean> {
  try {
    await apiRequest("DELETE", `/api/profiles/${id}`);
    return true;
  } catch {
    return false;
  }
}

export async function getStats(): Promise<{
  totalMasjids: number;
  pendingMasjids: number;
  approvedMasjids: number;
  totalNikahs: number;
  activeNikahs: number;
  divorcedNikahs: number;
  totalProposals: number;
  totalJobs: number;
  totalProfiles: number;
}> {
  const res = await apiRequest("GET", "/api/stats");
  return await res.json();
}
