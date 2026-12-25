export type UserRole = 'teacher' | 'admin';

export type CourseType = 'theory' | 'lit' | 'lab';

export interface AuthSession {
  role: UserRole;
  username: string;
  signedInAt: string;
}

export interface FacultyAccount {
  id: string;
  username: string;
  password: string;
  addedAt: string;
}

export interface UploadSlotConfig {
  id: string;
  title: string;
  subtitle: string;
  accept: string;
  defaultFile?: string;
  fullWidth?: boolean;
  isCommon?: boolean;
}

export interface UploadedSlotState {
  slotId: string;
  filename: string;
  attachedAt: string;
  parsedRows?: Array<Record<string, string | number>>;
  sourceType: 'uploaded' | 'sample';
}

export interface TheoryStudentEvalRow {
  sno: number;
  regNo: string;
  name: string;
  ia1Exam: number; // out of 60
  ia1AssignTotal: number; // out of 40
  ia1Part1: number; // max 16
  ia1Part2: number; // max 16
  ia1Part3: number; // max 8
  ia1Total: number; // out of 100
  ia2Exam: number; // out of 60
  ia2AssignTotal: number; // out of 40
  ia2Part1: number; // max 16
  ia2Part2: number; // max 16
  ia2Part3: number; // max 8
  ia2Total: number; // out of 100
  endSemGrade: string;
  endSemScore: number; // normalized out of 100
  surveyAvg: number; // out of 5
}

export interface LitStudentEvalRow {
  sno: number;
  regNo: string;
  name: string;
  ia1Exam: number; // out of 60
  labExpTotal: number; // out of 100
  labPart1: number; // scaled max 16
  labPart2: number; // scaled max 16
  labPart3: number; // scaled max 8
  modelPractical: number; // out of 100
  combinedTotal: number; // weighted 100
  endSemGrade: string;
  endSemScore: number;
  surveyAvg: number;
}

export interface LabStudentEvalRow {
  sno: number;
  regNo: string;
  name: string;
  expCount: number;
  rawExpTotal: number; // out of 100
  obsViva: number; // max 40
  record: number; // max 20
  miniProject: number; // max 15
  modelExam: number; // max 25
  finalTotal: number; // out of 100
  endSemGrade: string;
  endSemScore: number;
  surveyAvg: number;
}

export interface COAttainmentRow {
  co: string;
  description: string;
  directInternal: number; // %
  directExternal: number; // %
  directTotal: number; // 0.4 * internal + 0.6 * external
  indirectSurvey: number; // %
  finalAttainment: number; // 0.8 * direct + 0.2 * indirect
  target: number; // 65.0%
  level: 1 | 2 | 3;
  metTarget: boolean;
}

export interface GeneratedCourseRecord {
  id: string;
  courseCode: string;
  courseTitle: string;
  courseType: CourseType;
  batch: string;
  semester: string;
  generatedBy: string;
  generatedAt: string;
  studentCount: number;
  avgCO: number;
  evalFilename: string;
  attainFilename: string;
  coSummary: COAttainmentRow[];
  theoryRows?: TheoryStudentEvalRow[];
  litRows?: LitStudentEvalRow[];
  labRows?: LabStudentEvalRow[];
  attachedFiles: string[];
}
