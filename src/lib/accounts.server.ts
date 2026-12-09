import { doc, getDoc } from "firebase/firestore";
import { db, normalizeEmail } from "@/lib/store";
import { verifyPassword } from "@/lib/auth.server";

export type UserRole = "admin" | "instructor" | "participant";

export interface StaffAccount {
  email: string;
  name: string;
  role: "admin" | "instructor";
  /** Plain password (from env/config) OR scrypt hash (`salt:key`) */
  password?: string;
  passwordHash?: string;
  /** Assigned FDP Day (1–5) for resource persons / instructors */
  assignedDay?: number;
  title?: string;
  organization?: string;
}

/**
 * Official Resource Person (Instructor) & Coordinator (Admin) accounts.
 * Admin account can also be configured via ADMIN_EMAIL / ADMIN_PASSWORD in .env.local or Vercel env.
 */
const STATIC_STAFF_ACCOUNTS: StaffAccount[] = [
  {
    email: "vijaykala@ncetmail.com",
    name: "Prof. Vijayakala",
    role: "admin",
    password: process.env.ADMIN_PASSWORD || "admin@123",
    title: "FDP Coordinator · Dept. of CSE (AI & ML)",
    organization: "NCET Bengaluru",
  },
  {
    email: "u_kumaran@blr.amrita.edu",
    name: "Dr. Kumaran U.",
    role: "instructor",
    password: process.env.INSTRUCTOR_PASS_DAY1 || "Kumaran@NCET26",
    assignedDay: 1,
    title: "Assistant Professor (Sl. Gd.), Dept. of CSE",
    organization: "Amrita Vishwa Vidyapeetham, Bengaluru",
  },
  {
    email: "tvijaykumar@bit-bangalore.edu.in",
    name: "Dr. T. Vijaya Kumar",
    role: "instructor",
    password: process.env.INSTRUCTOR_PASS_DAY2 || "Vijaya@NCET26",
    assignedDay: 2,
    title: "Professor & Dean (Skill Development & Collaborations)",
    organization: "Bangalore Institute of Technology",
  },
  {
    email: "achuthadivine@gmail.com",
    name: "Mr. Achuthananda M P",
    role: "instructor",
    password: process.env.INSTRUCTOR_PASS_DAY3 || "Achutha@NCET26",
    assignedDay: 3,
    title: "Senior Solutions Engineer",
    organization: "Akamai Technologies, Bengaluru",
  },
  {
    email: "phanimrao@gmail.com",
    name: "Mr. Paneendra Mankale",
    role: "instructor",
    password: process.env.INSTRUCTOR_PASS_DAY4 || "Paneendra@NCET26",
    assignedDay: 4,
    title: "Director",
    organization: "Oracle, Bengaluru",
  },
  {
    email: "rajesh.katta@accenture.com",
    name: "Mr. Rajesh Katta",
    role: "instructor",
    password: process.env.INSTRUCTOR_PASS_DAY5 || "Rajesh@NCET26",
    assignedDay: 5,
    title: "Managing Director, Data & AI Leader",
    organization: "Accenture, Bengaluru",
  },
];

function getEnvStaffAccounts(): StaffAccount[] {
  const list: StaffAccount[] = [];
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (adminEmail && adminPassword) {
    list.push({
      email: adminEmail,
      name: process.env.ADMIN_NAME?.trim() || "Prof. Vijayakala",
      role: "admin",
      password: adminPassword,
      title: "FDP Coordinator · NCET CSE (AI & ML)",
      organization: "NCET Bengaluru",
    });
  }

  const rawInstructors = process.env.INSTRUCTOR_ACCOUNTS_JSON?.trim();
  if (rawInstructors) {
    try {
      const parsed = JSON.parse(rawInstructors) as StaffAccount[];
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item?.email) {
            list.push({
              ...item,
              email: normalizeEmail(item.email),
              role: "instructor",
            });
          }
        }
      }
    } catch {
      // Ignore malformed JSON env
    }
  }
  return list;
}

export async function findStaffAccount(emailInput: string): Promise<StaffAccount | null> {
  const email = normalizeEmail(emailInput);
  if (!email) return null;

  const combined = [...getEnvStaffAccounts(), ...STATIC_STAFF_ACCOUNTS];
  const staticMatch = combined.find((a) => normalizeEmail(a.email) === email);
  if (staticMatch) return staticMatch;

  if (db) {
    const snap = await getDoc(doc(db, "staff_accounts", email));
    if (snap.exists()) {
      const data = snap.data() as StaffAccount;
      return { ...data, email };
    }
  }
  return null;
}

export function verifyStaffPassword(inputPassword: string, account: StaffAccount): boolean {
  if (account.passwordHash) {
    return verifyPassword(inputPassword, account.passwordHash);
  }
  if (account.password) {
    return inputPassword === account.password;
  }
  return false;
}
