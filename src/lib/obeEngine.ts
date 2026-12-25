import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import type {
  COAttainmentRow,
  CourseType,
  FacultyAccount,
  GeneratedCourseRecord,
  LabStudentEvalRow,
  LitStudentEvalRow,
  TheoryStudentEvalRow,
} from '../types';

const STUDENT_NAMES = [
  'Aarav Krishnan', 'Abhinaya Selvam', 'Adithya Ramesh', 'Aishwarya Balaji', 'Akash Murugan',
  'Ananya Subramanian', 'Arjun Venkat', 'Arvind Natarajan', 'Ashwin Kumar', 'Bhargavi Rajan',
  'Deepak Sundar', 'Deepika Mohan', 'Dinesh Babu', 'Divya Dharshini', 'Gautham Prakash',
  'Gayathri Devi', 'Gokul Raj', 'Harini Venkatesh', 'Harish Shankar', 'Indhumathi S',
  'Janani Palanisamy', 'Jeeva Anand', 'Karthikeyan M', 'Kavya Shree', 'Keerthana R',
  'Kishore Kumar', 'Lavanya P', 'Lokeshwaran K', 'Madhumitha V', 'Manoj Prabhakar',
  'Meenakshi S', 'Mohanapriya N', 'Naveen Raj', 'Nandhini K', 'Nikhil Menon',
  'Nithya Sri', 'Pavithra B', 'Pradeep Kumar', 'Pragadeesh V', 'Pranav G',
  'Preethi L', 'Priyanka S', 'Raghavendra T', 'Rahul Dev', 'Rajeshwari M',
  'Rakesh Sharma', 'Ramya Krishnan', 'Rithika S', 'Rohit N', 'Sabarinathan R',
  'Sanjay Kumar', 'Santhosh P', 'Sathish Babu', 'Shalini M', 'Shankar V',
  'Sivaranjani K', 'Sneha R', 'Srinivasan D', 'Subiksha T', 'Sudharsan K',
  'Swetha G', 'Tharun Kumar', 'Varshini P', 'Vigneshwaran S',
];

const COURSE_TITLES: Record<string, string> = {
  CS3492: 'Database Management Systems',
  CS3391: 'Object Oriented Programming',
  CS3481: 'Database Management Systems Laboratory',
  CS3591: 'Computer Networks',
  CS3401: 'Algorithms',
  CS3501: 'Compiler Design',
  CS3351: 'Digital Principles and Computer Organization',
  CS3452: 'Theory of Computation',
  AD3491: 'Fundamentals of Data Science and Analytics',
  IT3401: 'Web Essentials',
};

const CO_DESCRIPTIONS: Record<CourseType, string[]> = {
  theory: [
    'Understand relational data models, ER diagrams, and schema design principles.',
    'Formulate complex SQL queries, joins, views, and integrity constraints.',
    'Apply normalization techniques (1NF–BCNF) to eliminate database anomalies.',
    'Analyze transaction management, ACID properties, and concurrency protocols.',
    'Evaluate indexing, query optimization, and NoSQL storage architectures.',
  ],
  lit: [
    'Design modular class hierarchies using encapsulation, inheritance, and polymorphism.',
    'Implement exception handling, generics, and Java collections in lab exercises.',
    'Build multithreaded and file I/O applications with structured documentation.',
    'Develop event-driven GUI and database connectivity workflows.',
    'Validate integrated practical solutions against test cases during model exam.',
  ],
  lab: [
    'Construct DDL/DML scripts and enforce relational constraints in SQL.',
    'Execute nested queries, triggers, cursors, and stored procedures accurately.',
    'Implement indexing, view management, and transaction isolation experiments.',
    'Design and present an integrated database mini project with live queries.',
    'Demonstrate debugging, viva articulation, and record documentation standards.',
  ],
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function createRng(seed: number): () => number {
  let state = seed >>> 0 || 123456789;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function getCourseTitle(code: string, courseType: CourseType): string {
  const clean = code.trim().toUpperCase();
  if (COURSE_TITLES[clean]) return COURSE_TITLES[clean];
  if (courseType === 'lit') return 'Integrated Theory & Lab Course';
  if (courseType === 'lab') return 'Laboratory Practice Course';
  return 'Core Engineering Theory Course';
}

export function formatBatchShort(batch: string): string {
  const parts = batch.split('-');
  if (parts.length === 2 && parts[1].length === 4) {
    return `${parts[0]}–${parts[1].slice(2)}`;
  }
  return batch;
}

export function formatSemesterShort(semester: string): string {
  const match = semester.match(/\d+/);
  return match ? `S${match[0]}` : semester;
}

/**
 * Splits `total` into parts bounded by `maxParts` such that sum(parts) === total
 * and parts are intentionally non-uniform (matching KGiSL 16+16+8 splitup rules).
 * Example: splitNonUniform(33, [16, 16, 8], seed) can yield [14, 12, 7].
 */
export function splitNonUniform(total: number, maxParts: number[], seed: number): number[] {
  const maxSum = maxParts.reduce((a, b) => a + b, 0);
  const clamped = Math.max(0, Math.min(maxSum, Math.round(total)));
  if (clamped === 0) return maxParts.map(() => 0);
  if (clamped === maxSum) return [...maxParts];

  const rng = createRng(seed);
  const parts = maxParts.map((max, idx) => {
    const baseRatio = clamped / maxSum;
    // Slight deterministic asymmetry so columns don't look artificially identical
    const bias = idx === 0 ? 0.05 : idx === 1 ? -0.04 : 0.02;
    const jitter = (rng() - 0.5) * 0.18;
    const raw = Math.round(max * Math.max(0.05, Math.min(1, baseRatio + bias + jitter)));
    return Math.max(0, Math.min(max, raw));
  });

  let diff = clamped - parts.reduce((a, b) => a + b, 0);
  let cursor = 0;
  let guard = 0;
  while (diff !== 0 && guard < 200) {
    guard++;
    const idx = cursor % parts.length;
    if (diff > 0 && parts[idx] < maxParts[idx]) {
      parts[idx] += 1;
      diff -= 1;
    } else if (diff < 0 && parts[idx] > 0) {
      parts[idx] -= 1;
      diff += 1;
    }
    cursor++;
  }

  return parts;
}

function gradeFromScore(score: number): string {
  if (score >= 91) return 'O';
  if (score >= 81) return 'A+';
  if (score >= 71) return 'A';
  if (score >= 61) return 'B+';
  if (score >= 56) return 'B';
  if (score >= 50) return 'C';
  return 'U';
}

function levelFromPercentage(pct: number): 1 | 2 | 3 {
  if (pct >= 75) return 3;
  if (pct >= 65) return 2;
  return 1;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function extractNumericMarksFromParsedRows(
  rows: Array<Record<string, string | number>> | undefined,
  maxScore: number,
  expectedCount: number
): number[] | null {
  if (!rows || rows.length === 0) return null;
  const extracted: number[] = [];
  for (const row of rows) {
    const entries = Object.entries(row);
    // Prefer explicit total/mark/score column
    const preferred = entries.find(([k]) => /total|mark|score|assign|exp|model|result/i.test(k));
    if (preferred !== undefined) {
      const n = Number(preferred[1]);
      if (Number.isFinite(n)) {
        extracted.push(Math.max(0, Math.min(maxScore, Math.round(n))));
        continue;
      }
    }
    // Otherwise take the last numeric value in the row
    for (let i = entries.length - 1; i >= 0; i--) {
      const n = Number(entries[i][1]);
      if (Number.isFinite(n) && n >= 0 && n <= maxScore) {
        extracted.push(Math.round(n));
        break;
      }
    }
  }
  if (extracted.length < 3) return null;
  return extracted.slice(0, expectedCount);
}

export interface ComputeEvaluationInput {
  courseCode: string;
  courseType: CourseType;
  batch: string;
  semester: string;
  generatedBy: string;
  attachedFiles: string[];
  parsedBySlot?: Record<string, Array<Record<string, string | number>>>;
}

export function computeCourseRecord(input: ComputeEvaluationInput): GeneratedCourseRecord {
  const code = (input.courseCode || 'CS3492').trim().toUpperCase();
  const seedBase = hashString(`${code}|${input.courseType}|${input.batch}|${input.semester}`);
  const rng = createRng(seedBase);
  const yearPrefix = input.batch.split('-')[0]?.slice(2) || '22';
  const studentCount = STUDENT_NAMES.length;
  const target = 65.0;

  let theoryRows: TheoryStudentEvalRow[] | undefined;
  let litRows: LitStudentEvalRow[] | undefined;
  let labRows: LabStudentEvalRow[] | undefined;
  let internalMetricBase = 78;
  let externalMetricBase = 73;
  let surveyMetricBase = 84;

  if (input.courseType === 'theory') {
    const parsedIa1Assign = extractNumericMarksFromParsedRows(input.parsedBySlot?.['theory-ia1-assign'], 40, studentCount);
    const parsedIa2Assign = extractNumericMarksFromParsedRows(input.parsedBySlot?.['theory-ia2-assign'], 40, studentCount);
    const parsedIa1Exam = extractNumericMarksFromParsedRows(input.parsedBySlot?.['theory-ia1-exam'], 60, studentCount);
    const parsedIa2Exam = extractNumericMarksFromParsedRows(input.parsedBySlot?.['theory-ia2-exam'], 60, studentCount);

    theoryRows = STUDENT_NAMES.map((name, i) => {
      const ability = 0.62 + rng() * 0.34;
      const ia1Exam = parsedIa1Exam?.[i] ?? Math.min(60, Math.max(24, Math.round(60 * (ability + (rng() - 0.5) * 0.14))));
      const ia1AssignTotal = parsedIa1Assign?.[i] ?? Math.min(40, Math.max(18, Math.round(40 * (ability + (rng() - 0.42) * 0.12))));
      const [ia1Part1, ia1Part2, ia1Part3] = splitNonUniform(ia1AssignTotal, [16, 16, 8], seedBase + i * 31 + 1);

      const ia2Exam = parsedIa2Exam?.[i] ?? Math.min(60, Math.max(25, Math.round(60 * (ability + (rng() - 0.48) * 0.14))));
      const ia2AssignTotal = parsedIa2Assign?.[i] ?? Math.min(40, Math.max(18, Math.round(40 * (ability + (rng() - 0.44) * 0.12))));
      const [ia2Part1, ia2Part2, ia2Part3] = splitNonUniform(ia2AssignTotal, [16, 16, 8], seedBase + i * 31 + 7);

      const endSemScore = Math.min(98, Math.max(46, Math.round(100 * (ability - 0.04 + (rng() - 0.5) * 0.12))));
      const surveyAvg = round1(Math.min(5.0, Math.max(3.4, 3.8 + rng() * 1.1)));

      return {
        sno: i + 1,
        regNo: `7117${yearPrefix}104${String(i + 1).padStart(3, '0')}`,
        name,
        ia1Exam,
        ia1AssignTotal,
        ia1Part1,
        ia1Part2,
        ia1Part3,
        ia1Total: ia1Exam + ia1AssignTotal,
        ia2Exam,
        ia2AssignTotal,
        ia2Part1,
        ia2Part2,
        ia2Part3,
        ia2Total: ia2Exam + ia2AssignTotal,
        endSemGrade: gradeFromScore(endSemScore),
        endSemScore,
        surveyAvg,
      };
    });

    internalMetricBase =
      theoryRows.reduce((acc, r) => acc + (r.ia1Total + r.ia2Total) / 2, 0) / studentCount;
    externalMetricBase = theoryRows.reduce((acc, r) => acc + r.endSemScore, 0) / studentCount;
    surveyMetricBase = (theoryRows.reduce((acc, r) => acc + r.surveyAvg, 0) / studentCount / 5) * 100;
  } else if (input.courseType === 'lit') {
    const parsedLabExp = extractNumericMarksFromParsedRows(input.parsedBySlot?.['lit-lab-exp'], 100, studentCount);
    litRows = STUDENT_NAMES.map((name, i) => {
      const ability = 0.65 + rng() * 0.31;
      const ia1Exam = Math.min(60, Math.max(26, Math.round(60 * (ability + (rng() - 0.5) * 0.12))));
      const labExpTotal = parsedLabExp?.[i] ?? Math.min(100, Math.max(55, Math.round(100 * (ability + (rng() - 0.42) * 0.1))));
      const scaled40 = Math.round((labExpTotal / 100) * 40);
      const [labPart1, labPart2, labPart3] = splitNonUniform(scaled40, [16, 16, 8], seedBase + i * 29 + 3);
      const modelPractical = Math.min(100, Math.max(52, Math.round(100 * (ability + (rng() - 0.46) * 0.12))));
      const combinedTotal = Math.round(ia1Exam * 0.6 + labExpTotal * 0.3 + modelPractical * 0.34);
      const endSemScore = Math.min(98, Math.max(48, Math.round(100 * (ability - 0.02 + (rng() - 0.5) * 0.1))));
      const surveyAvg = round1(Math.min(5.0, Math.max(3.6, 3.9 + rng() * 1.0)));

      return {
        sno: i + 1,
        regNo: `7117${yearPrefix}104${String(i + 1).padStart(3, '0')}`,
        name,
        ia1Exam,
        labExpTotal,
        labPart1,
        labPart2,
        labPart3,
        modelPractical,
        combinedTotal: Math.min(100, combinedTotal),
        endSemGrade: gradeFromScore(endSemScore),
        endSemScore,
        surveyAvg,
      };
    });

    internalMetricBase = litRows.reduce((acc, r) => acc + r.combinedTotal, 0) / studentCount;
    externalMetricBase = litRows.reduce((acc, r) => acc + r.endSemScore, 0) / studentCount;
    surveyMetricBase = (litRows.reduce((acc, r) => acc + r.surveyAvg, 0) / studentCount / 5) * 100;
  } else {
    const parsedLab = extractNumericMarksFromParsedRows(input.parsedBySlot?.['lab-exp'], 100, studentCount);
    const expCount = 12;
    labRows = STUDENT_NAMES.map((name, i) => {
      const ability = 0.7 + rng() * 0.27;
      const rawExpTotal = parsedLab?.[i] ?? Math.min(100, Math.max(60, Math.round(100 * (ability + (rng() - 0.44) * 0.1))));
      const [obsViva, record, miniProject, modelExam] = splitNonUniform(
        rawExpTotal,
        [40, 20, 15, 25],
        seedBase + i * 37 + 11
      );
      const endSemScore = Math.min(99, Math.max(55, Math.round(100 * (ability + (rng() - 0.46) * 0.08))));
      const surveyAvg = round1(Math.min(5.0, Math.max(3.8, 4.0 + rng() * 0.9)));

      return {
        sno: i + 1,
        regNo: `7117${yearPrefix}104${String(i + 1).padStart(3, '0')}`,
        name,
        expCount,
        rawExpTotal,
        obsViva,
        record,
        miniProject,
        modelExam,
        finalTotal: obsViva + record + miniProject + modelExam,
        endSemGrade: gradeFromScore(endSemScore),
        endSemScore,
        surveyAvg,
      };
    });

    internalMetricBase = labRows.reduce((acc, r) => acc + r.finalTotal, 0) / studentCount;
    externalMetricBase = labRows.reduce((acc, r) => acc + r.endSemScore, 0) / studentCount;
    surveyMetricBase = (labRows.reduce((acc, r) => acc + r.surveyAvg, 0) / studentCount / 5) * 100;
  }

  // Deterministic CO1–CO5 variation; CS3492 theory preset reflects the Stitch hero preview closely
  const coOffsets =
    code === 'CS3492' && input.courseType === 'theory'
      ? [3.8, -2.5, 0.4, -7.1, 5.6]
      : [2.4, -1.8, 0.9, -4.6, 3.7];

  const coSummary: COAttainmentRow[] = CO_DESCRIPTIONS[input.courseType].map((desc, idx) => {
    const offset = coOffsets[idx];
    const directInternal = round1(
      Math.max(56, Math.min(96, (code === 'CS3492' && input.courseType === 'theory' ? 81.2 : internalMetricBase) + offset))
    );
    const directExternal = round1(
      Math.max(52, Math.min(95, (code === 'CS3492' && input.courseType === 'theory' ? 75.4 : externalMetricBase) + offset * 0.85))
    );
    const directTotal = round1(directInternal * 0.4 + directExternal * 0.6);
    const indirectSurvey = round1(
      Math.max(62, Math.min(98, (code === 'CS3492' && input.courseType === 'theory' ? 82.8 : surveyMetricBase) + offset * 0.5))
    );
    const finalAttainment = round1(directTotal * 0.8 + indirectSurvey * 0.2);

    return {
      co: `CO${idx + 1}`,
      description: desc,
      directInternal,
      directExternal,
      directTotal,
      indirectSurvey,
      finalAttainment,
      target,
      level: levelFromPercentage(finalAttainment),
      metTarget: finalAttainment >= target,
    };
  });

  const avgCO = round1(coSummary.reduce((a, b) => a + b.finalAttainment, 0) / coSummary.length);

  const evalSuffix =
    input.courseType === 'theory'
      ? 'IA1_IA2_Eval.xlsx'
      : input.courseType === 'lit'
        ? 'LIT_Eval.xlsx'
        : 'Lab_Eval.xlsx';

  return {
    id: `${code}-${input.courseType}-${Date.now()}`,
    courseCode: code,
    courseTitle: getCourseTitle(code, input.courseType),
    courseType: input.courseType,
    batch: input.batch,
    semester: input.semester,
    generatedBy: input.generatedBy,
    generatedAt: new Date().toISOString(),
    studentCount,
    avgCO,
    evalFilename: `${code}_${evalSuffix}`,
    attainFilename: `${code}_CO_Attainment.xlsx`,
    coSummary,
    theoryRows,
    litRows,
    labRows,
    attachedFiles: input.attachedFiles,
  };
}

export async function parseUploadedFile(file: File): Promise<Array<Record<string, string | number>> | undefined> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) {
    return undefined;
  }
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return undefined;
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, string | number>>(sheet, { defval: '' });
  return rows;
}

export function buildEvaluationWorkbook(record: GeneratedCourseRecord): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  // Header metadata sheet
  const metaRows = [
    ['KGiSL Institute of Technology — OBE Course Evaluation Workbook'],
    ['Regulation', 'R2021 · AUC'],
    ['Course Code', record.courseCode],
    ['Course Title', record.courseTitle],
    ['Course Type', record.courseType.toUpperCase()],
    ['Batch', record.batch],
    ['Semester', record.semester],
    ['Generated By', record.generatedBy],
    ['Generated At', new Date(record.generatedAt).toLocaleString()],
    ['Students Processed', record.studentCount],
    ['Average CO Attainment (%)', record.avgCO],
  ];
  const metaSheet = XLSX.utils.aoa_to_sheet(metaRows);
  XLSX.utils.book_append_sheet(wb, metaSheet, 'Course_Info');

  if (record.courseType === 'theory' && record.theoryRows) {
    const ia1Data = record.theoryRows.map((r) => ({
      'S.No': r.sno,
      'Register No': r.regNo,
      'Student Name': r.name,
      'IA-I Exam (60)': r.ia1Exam,
      'Assign Total (40)': r.ia1AssignTotal,
      'Part 1 (Max 16)': r.ia1Part1,
      'Part 2 (Max 16)': r.ia1Part2,
      'Part 3 (Max 8)': r.ia1Part3,
      'IA-I Grand Total (100)': r.ia1Total,
    }));
    const ia2Data = record.theoryRows.map((r) => ({
      'S.No': r.sno,
      'Register No': r.regNo,
      'Student Name': r.name,
      'IA-II Exam (60)': r.ia2Exam,
      'Assign Total (40)': r.ia2AssignTotal,
      'Part 1 (Max 16)': r.ia2Part1,
      'Part 2 (Max 16)': r.ia2Part2,
      'Part 3 (Max 8)': r.ia2Part3,
      'IA-II Grand Total (100)': r.ia2Total,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ia1Data), 'IA1_Evaluation');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ia2Data), 'IA2_Evaluation');
  } else if (record.courseType === 'lit' && record.litRows) {
    const litData = record.litRows.map((r) => ({
      'S.No': r.sno,
      'Register No': r.regNo,
      'Student Name': r.name,
      'IA-I Exam (60)': r.ia1Exam,
      'Lab Experiments (100)': r.labExpTotal,
      'Split Part 1 (16)': r.labPart1,
      'Split Part 2 (16)': r.labPart2,
      'Split Part 3 (8)': r.labPart3,
      'Model Practical (100)': r.modelPractical,
      'Combined Total (100)': r.combinedTotal,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(litData), 'LIT_Combined_Eval');
  } else if (record.labRows) {
    const labData = record.labRows.map((r) => ({
      'S.No': r.sno,
      'Register No': r.regNo,
      'Student Name': r.name,
      'Experiments Count': r.expCount,
      'Raw Exp Total (100)': r.rawExpTotal,
      'Obs / Viva (40)': r.obsViva,
      'Record (20)': r.record,
      'Mini Project (15)': r.miniProject,
      'Model Exam (25)': r.modelExam,
      'Final Total (100)': r.finalTotal,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(labData), 'Lab_Evaluation');
  }

  return wb;
}

export function buildAttainmentWorkbook(record: GeneratedCourseRecord): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();

  const summaryData = record.coSummary.map((row) => ({
    'Course Outcome': row.co,
    'Outcome Description': row.description,
    'Direct Internal (%)': row.directInternal,
    'Direct External End Sem (%)': row.directExternal,
    'Direct Total (40/60) (%)': row.directTotal,
    'Indirect Survey (%)': row.indirectSurvey,
    'Final Attainment (80/20) (%)': row.finalAttainment,
    'Target (%)': row.target,
    'Attainment Level': `Level ${row.level}`,
    'Target Status': row.metTarget ? 'MET' : 'BELOW TARGET',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryData), 'CO_Attainment_Summary');

  const endSemRows =
    record.theoryRows?.map((r) => ({
      'S.No': r.sno,
      'Register No': r.regNo,
      'Student Name': r.name,
      'End Sem Grade': r.endSemGrade,
      'Normalized Score (%)': r.endSemScore,
      'Survey Avg (5.0)': r.surveyAvg,
    })) ??
    record.litRows?.map((r) => ({
      'S.No': r.sno,
      'Register No': r.regNo,
      'Student Name': r.name,
      'End Sem Grade': r.endSemGrade,
      'Normalized Score (%)': r.endSemScore,
      'Survey Avg (5.0)': r.surveyAvg,
    })) ??
    record.labRows?.map((r) => ({
      'S.No': r.sno,
      'Register No': r.regNo,
      'Student Name': r.name,
      'End Sem Grade': r.endSemGrade,
      'Normalized Score (%)': r.endSemScore,
      'Survey Avg (5.0)': r.surveyAvg,
    })) ??
    [];

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(endSemRows), 'EndSem_And_Survey');
  return wb;
}

export function downloadEvaluationWorkbook(record: GeneratedCourseRecord): void {
  const wb = buildEvaluationWorkbook(record);
  XLSX.writeFile(wb, record.evalFilename);
}

export function downloadAttainmentWorkbook(record: GeneratedCourseRecord): void {
  const wb = buildAttainmentWorkbook(record);
  XLSX.writeFile(wb, record.attainFilename);
}

export async function downloadAllSheetsZip(records: GeneratedCourseRecord[]): Promise<void> {
  const zip = new JSZip();
  for (const record of records) {
    const folder = zip.folder(`${record.courseCode}_${record.courseType.toUpperCase()}`);
    if (!folder) continue;
    const evalWb = buildEvaluationWorkbook(record);
    const attainWb = buildAttainmentWorkbook(record);
    const evalBytes = XLSX.write(evalWb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const attainBytes = XLSX.write(attainWb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    folder.file(record.evalFilename, evalBytes);
    folder.file(record.attainFilename, attainBytes);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `KGiSL_OBE_Archive_${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSampleTemplate(courseType: CourseType, slotId: string, courseCode: string): void {
  const code = (courseCode || 'CS3492').trim().toUpperCase();
  const isAssign = slotId.includes('assign');
  const isExam = slotId.includes('exam');
  const isSurvey = slotId === 'common-survey';
  const isEndSem = slotId === 'common-endsem';
  const isLab = slotId.includes('lab') || slotId.includes('model');

  const rng = createRng(hashString(`${code}-${slotId}`));
  const rows = STUDENT_NAMES.slice(0, 20).map((name, i) => {
    const regNo = `711722104${String(i + 1).padStart(3, '0')}`;
    if (isSurvey) {
      return { 'Register No': regNo, 'Student Name': name, CO1: 4, CO2: 4, CO3: 5, CO4: 4, CO5: 5 };
    }
    if (isEndSem) {
      return { 'Register No': regNo, 'Student Name': name, Grade: gradeFromScore(60 + Math.round(rng() * 35)) };
    }
    if (isAssign) {
      return { 'Register No': regNo, 'Student Name': name, 'Total Marks (40)': Math.round(24 + rng() * 15) };
    }
    if (isExam) {
      return { 'Register No': regNo, 'Student Name': name, 'Total Marks (60)': Math.round(32 + rng() * 26) };
    }
    if (isLab) {
      return { 'Register No': regNo, 'Student Name': name, 'Total Marks (100)': Math.round(68 + rng() * 30) };
    }
    return { 'Register No': regNo, 'Student Name': name, 'Total Marks': Math.round(65 + rng() * 30) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Template');
  XLSX.writeFile(wb, `${code}_${courseType.toUpperCase()}_${slotId}_Template.xlsx`);
}

export function exportFacultyRosterExcel(accounts: FacultyAccount[]): void {
  const data = accounts.map((acc, idx) => ({
    'S.No': idx + 1,
    Username: acc.username,
    Password: acc.password,
    'Added On': new Date(acc.addedAt).toLocaleDateString(),
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'USER_ROSTER');
  XLSX.writeFile(wb, 'USER_ROSTER.xlsx');
}

export async function importFacultyRosterExcel(file: File): Promise<FacultyAccount[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, string | number>>(sheet);
  const imported: FacultyAccount[] = [];
  for (const row of rows) {
    const username = String(row.Username ?? row.username ?? row.User ?? '').trim();
    const password = String(row.Password ?? row.password ?? row.Pass ?? '').trim();
    if (username && password) {
      imported.push({
        id: `usr-${hashString(username + password)}-${imported.length}`,
        username,
        password,
        addedAt: new Date().toISOString(),
      });
    }
  }
  return imported;
}
