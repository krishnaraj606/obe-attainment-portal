import type { AuthSession, FacultyAccount, GeneratedCourseRecord } from '../types';
import { computeCourseRecord } from './obeEngine';

const KEYS = {
  FACULTY: 'kgisl_obe_faculty_v1',
  AUDIT: 'kgisl_obe_audit_v1',
  SESSION: 'kgisl_obe_session_v1',
} as const;

export const ADMIN_CREDENTIALS = {
  username: 'iqac.admin',
  password: 'admin@2026',
};

export const INITIAL_FACULTY_ACCOUNTS: FacultyAccount[] = [
  { id: 'f-1', username: 'vivekanandan.v', password: 'kgkite2026', addedAt: '2026-01-12T09:00:00.000Z' },
  { id: 'f-2', username: 'suriya.a', password: 'cse@2026', addedAt: '2026-01-14T10:15:00.000Z' },
  { id: 'f-3', username: 'karthik.r', password: 'lit#4410', addedAt: '2026-01-18T11:30:00.000Z' },
  { id: 'f-4', username: 'meena.s', password: 'lab$9021', addedAt: '2026-01-21T14:20:00.000Z' },
];

export function buildSeedAuditRecords(): GeneratedCourseRecord[] {
  return [
    computeCourseRecord({
      courseCode: 'CS3492',
      courseType: 'theory',
      batch: '2022-2026',
      semester: 'Semester 4',
      generatedBy: 'vivekanandan.v',
      attachedFiles: [
        'IA1_Exam_CS3492.xlsx',
        'IA1_Assign_40_CS3492.xlsx',
        'IA2_Exam_CS3492.xlsx',
        'IA2_Assign_40_CS3492.xlsx',
        'Course_End_Survey_CS3492.xlsx',
        'End_Sem_Result_CS3492.xlsx',
      ],
    }),
    computeCourseRecord({
      courseCode: 'CS3391',
      courseType: 'lit',
      batch: '2023-2027',
      semester: 'Semester 3',
      generatedBy: 'karthik.r',
      attachedFiles: [
        'LIT_IA1_Marks.xlsx',
        'LIT_Lab_Experiments_100.xlsx',
        'LIT_Model_Practical_100.xlsx',
        'Course_End_Survey_CS3391.xlsx',
        'End_Sem_Result_CS3391.xlsx',
      ],
    }),
    computeCourseRecord({
      courseCode: 'CS3481',
      courseType: 'lab',
      batch: '2022-2026',
      semester: 'Semester 4',
      generatedBy: 'meena.s',
      attachedFiles: [
        'Lab_Experiments_12_Marks.pdf',
        'Course_End_Survey_CS3481.xlsx',
        'End_Sem_Result_CS3481.xlsx',
      ],
    }),
    computeCourseRecord({
      courseCode: 'CS3591',
      courseType: 'theory',
      batch: '2021-2025',
      semester: 'Semester 5',
      generatedBy: 'suriya.a',
      attachedFiles: [
        'IA1_Exam_CS3591.xlsx',
        'IA1_Assign_40_CS3591.xlsx',
        'IA2_Exam_CS3591.xlsx',
        'IA2_Assign_40_CS3591.xlsx',
        'Course_End_Survey_CS3591.xlsx',
        'End_Sem_Result_CS3591.xlsx',
      ],
    }),
  ];
}

export function loadFacultyAccounts(): FacultyAccount[] {
  try {
    const raw = localStorage.getItem(KEYS.FACULTY);
    if (!raw) return INITIAL_FACULTY_ACCOUNTS;
    const parsed = JSON.parse(raw) as FacultyAccount[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_FACULTY_ACCOUNTS;
  } catch {
    return INITIAL_FACULTY_ACCOUNTS;
  }
}

export function saveFacultyAccounts(accounts: FacultyAccount[]): void {
  try {
    localStorage.setItem(KEYS.FACULTY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAuditRecords(): GeneratedCourseRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.AUDIT);
    if (!raw) return buildSeedAuditRecords();
    const parsed = JSON.parse(raw) as GeneratedCourseRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : buildSeedAuditRecords();
  } catch {
    return buildSeedAuditRecords();
  }
}

export function saveAuditRecords(records: GeneratedCourseRecord[]): void {
  try {
    localStorage.setItem(KEYS.AUDIT, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(KEYS.SESSION);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(KEYS.SESSION);
    } else {
      localStorage.setItem(KEYS.SESSION, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}
