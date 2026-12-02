export type EventCategory = "SPORTS" | "ARTS" | "STEM" | "VOLUNTEER";
export type RegistrationType = "INDIVIDUAL" | "TEAM";
export type EventStatus = "OPEN" | "CLOSED" | "PUBLISHED";
export type RegistrationStatus = "CONFIRMED" | "WAITLIST" | "CANCELLED";
export type TeacherRole = "TEACHER" | "SUPER_ADMIN";

export interface SchoolSettings {
  portalName: string; // VD: "Tiếng nói giờ ra chơi"
  schoolName: string; // VD: "Trường THCS Nguyễn Du"
  autoApproveTeachers: boolean;
  grades: Record<string, string[]>; // { "6": ["6A1", ...], "7": [...], "8": [...], "9": [...] }
  updatedAt: number;
}

export interface TeacherProfile {
  uid: string;
  email: string;
  fullName: string;
  department: string;
  role: TeacherRole;
  active: boolean;
  createdAt: number;
}

export interface AllowedTeacherEmail {
  email: string; // khóa chính viết thường (VD: maihuong@gmail.com)
  fullName: string;
  department: string;
  role: TeacherRole;
  addedBy: string;
  createdAt: number;
}

export interface AwardResult {
  id: string;
  rank: 1 | 2 | 3 | 4;
  title: string;
  winnerName: string;
  className: string;
  metric: string;
  note: string;
}

export interface SchoolEvent {
  id: string;
  title: string;
  category: EventCategory;
  description: string;
  eventDate: string;
  location: string;
  deadline: string;
  registrationType: RegistrationType;
  targetGrades: number[]; // [6, 7, 8, 9]
  maxSlots: number;
  maxPerClass: number | null;
  allowWaitlist: boolean;
  status: EventStatus;
  confirmedCount: number;
  waitlistCount: number;
  ownerId: string;
  teacherName: string;
  teacherDept: string;
  resultSummary: string;
  results: AwardResult[];
  createdAt: number;
  updatedAt: number;
}

export interface RegistrationRecord {
  id: string;
  eventId: string;
  ownerId: string;
  studentName: string;
  normalizedName: string;
  grade: number;
  className: string;
  teamName: string;
  teamMembers: string;
  note: string;
  status: RegistrationStatus;
  attended: boolean;
  createdAt: number;
  // Chỉ có giá trị khi Giáo viên sở hữu sự kiện hoặc Super Admin tải về từ registration_contacts
  contactPhone?: string;
}

export interface EventPhoto {
  id: string;
  eventId: string;
  ownerId: string;
  dataUrl: string;
  caption: string;
  createdAt: number;
}

export interface CreateEventInput {
  title: string;
  category: EventCategory;
  description: string;
  eventDate: string;
  location: string;
  deadline: string;
  registrationType: RegistrationType;
  targetGrades: number[];
  maxSlots: number;
  maxPerClass: number | null;
  allowWaitlist: boolean;
}

export interface CreateRegistrationInput {
  eventId: string;
  studentName: string;
  grade: number;
  className: string;
  teamName?: string;
  teamMembers?: string;
  contactPhone: string;
  pin: string;
  note?: string;
}
