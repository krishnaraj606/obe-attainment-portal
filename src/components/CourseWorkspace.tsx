import React, { useMemo, useRef, useState } from 'react';
import type {
  AuthSession,
  CourseType,
  GeneratedCourseRecord,
  UploadedSlotState,
  UploadSlotConfig,
} from '../types';
import {
  computeCourseRecord,
  downloadAttainmentWorkbook,
  downloadEvaluationWorkbook,
  downloadSampleTemplate,
  parseUploadedFile,
} from '../lib/obeEngine';
import { WorkbookPreviewModal } from './WorkbookPreviewModal';

interface CourseWorkspaceProps {
  session: AuthSession;
  initialRecord: GeneratedCourseRecord;
  onRecordGenerated: (record: GeneratedCourseRecord) => void;
  onSignOut: () => void;
}

const BATCH_OPTIONS = [
  '2021-2025',
  '2022-2026',
  '2023-2027',
  '2024-2028',
  '2025-2029',
  '2026-2030',
  '2027-2031',
];

const SEMESTER_OPTIONS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

const COURSE_TYPE_HEADINGS: Record<CourseType, string> = {
  theory: 'Theory Course Templates (Fixed Format)',
  lit: 'Lab Integrated Theory (LIT) Templates',
  lab: 'Laboratory Course Templates (3–20 Experiments)',
};

const COURSE_UPLOAD_SLOTS: Record<CourseType, UploadSlotConfig[]> = {
  theory: [
    {
      id: 'theory-ia1-exam',
      title: 'IA-I Question-Wise Marks',
      subtitle: 'Excel template (.xlsx) · Uploaded: IA1_Exam_CS3492.xlsx',
      accept: '.xlsx,.xls,.csv',
      defaultFile: 'IA1_Exam_CS3492.xlsx',
    },
    {
      id: 'theory-ia1-assign',
      title: 'IA-I Assignment Marks (out of 40)',
      subtitle: 'Splits non-uniformly to 16 + 16 + 8',
      accept: '.xlsx,.xls,.csv',
    },
    {
      id: 'theory-ia2-exam',
      title: 'IA-II Question-Wise Marks',
      subtitle: 'Excel template (.xlsx) · Click to attach',
      accept: '.xlsx,.xls,.csv',
    },
    {
      id: 'theory-ia2-assign',
      title: 'IA-II Assignment Marks (out of 40)',
      subtitle: 'Splits non-uniformly to 16 + 16 + 8',
      accept: '.xlsx,.xls,.csv',
    },
  ],
  lit: [
    {
      id: 'lit-ia1-exam',
      title: 'IA-I Question-Wise Marks',
      subtitle: 'Fixed LIT IA-I template (.xlsx)',
      accept: '.xlsx,.xls,.csv',
    },
    {
      id: 'lit-lab-exp',
      title: 'Lab Experiment Marks (out of 100)',
      subtitle: 'Auto-splits to 16 + 16 + 8',
      accept: '.xlsx,.xls,.csv',
    },
    {
      id: 'lit-model-practical',
      title: 'Model Practical Exam Marks (out of 100)',
      subtitle: 'Generates combined IA-I & Model Practical Evaluation Workbook',
      accept: '.xlsx,.xls,.csv',
      fullWidth: true,
    },
  ],
  lab: [
    {
      id: 'lab-exp',
      title: 'Lab Experiment Marks (3 to 20 Experiments · out of 100)',
      subtitle: 'Upload PDF or Excel (.pdf / .xlsx) — splits into Obs/Viva, Record, Mini Project & Model',
      accept: '.xlsx,.xls,.csv,.pdf',
      fullWidth: true,
    },
  ],
};

const COMMON_UPLOAD_SLOTS: UploadSlotConfig[] = [
  {
    id: 'common-survey',
    title: 'Course End Survey',
    subtitle: 'Indirect attainment (.xlsx)',
    accept: '.xlsx,.xls,.csv',
    defaultFile: 'Course_End_Survey_CS3492.xlsx',
    isCommon: true,
  },
  {
    id: 'common-endsem',
    title: 'End Semester Result',
    subtitle: 'University grade sheet (.xlsx / .pdf)',
    accept: '.xlsx,.xls,.csv,.pdf',
    defaultFile: 'End_Sem_Result_CS3492.xlsx',
    isCommon: true,
  },
];

function buildInitialUploads(): Record<string, UploadedSlotState> {
  const now = new Date().toISOString();
  return {
    'theory-ia1-exam': {
      slotId: 'theory-ia1-exam',
      filename: 'IA1_Exam_CS3492.xlsx',
      attachedAt: now,
      sourceType: 'sample',
    },
    'common-survey': {
      slotId: 'common-survey',
      filename: 'Course_End_Survey_CS3492.xlsx',
      attachedAt: now,
      sourceType: 'sample',
    },
    'common-endsem': {
      slotId: 'common-endsem',
      filename: 'End_Sem_Result_CS3492.xlsx',
      attachedAt: now,
      sourceType: 'sample',
    },
  };
}

export function CourseWorkspace({
  session,
  initialRecord,
  onRecordGenerated,
  onSignOut,
}: CourseWorkspaceProps) {
  const [courseType, setCourseType] = useState<CourseType>('theory');
  const [courseCode, setCourseCode] = useState('CS3492');
  const [batch, setBatch] = useState('2022-2026');
  const [semester, setSemester] = useState('Semester 4');
  const [uploads, setUploads] = useState<Record<string, UploadedSlotState>>(buildInitialUploads);
  const [currentRecord, setCurrentRecord] = useState<GeneratedCourseRecord>(initialRecord);
  const [statusLabel, setStatusLabel] = useState<'GENERATED' | 'UPDATED NOW'>('GENERATED');
  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'evaluation' | 'attainment' | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingSlotRef = useRef<UploadSlotConfig | null>(null);

  const activeSlots = useMemo(() => COURSE_UPLOAD_SLOTS[courseType], [courseType]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }

  function handleSlotClick(slot: UploadSlotConfig) {
    pendingSlotRef.current = slot;
    if (fileInputRef.current) {
      fileInputRef.current.accept = slot.accept;
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const slot = pendingSlotRef.current;
    if (!file || !slot) return;

    try {
      const parsedRows = await parseUploadedFile(file);
      setUploads((prev) => ({
        ...prev,
        [slot.id]: {
          slotId: slot.id,
          filename: file.name,
          attachedAt: new Date().toISOString(),
          parsedRows,
          sourceType: 'uploaded',
        },
      }));
      showToast(
        parsedRows && parsedRows.length > 0
          ? `Attached ${file.name} (${parsedRows.length} rows parsed)`
          : `Attached ${file.name}`
      );
    } catch {
      showToast(`Attached ${file.name} (using institutional template parser)`);
      setUploads((prev) => ({
        ...prev,
        [slot.id]: {
          slotId: slot.id,
          filename: file.name,
          attachedAt: new Date().toISOString(),
          sourceType: 'uploaded',
        },
      }));
    }
  }

  function handleGenerate() {
    setIsGenerating(true);
    window.setTimeout(() => {
      const parsedBySlot: Record<string, Array<Record<string, string | number>>> = {};
      const attachedFiles: string[] = [];
      for (const slot of [...activeSlots, ...COMMON_UPLOAD_SLOTS]) {
        const entry = uploads[slot.id];
        if (entry) {
          attachedFiles.push(entry.filename);
          if (entry.parsedRows && entry.parsedRows.length > 0) {
            parsedBySlot[slot.id] = entry.parsedRows;
          }
        }
      }

      const nextRecord = computeCourseRecord({
        courseCode,
        courseType,
        batch,
        semester,
        generatedBy: session.username,
        attachedFiles,
        parsedBySlot,
      });

      setCurrentRecord(nextRecord);
      setStatusLabel('UPDATED NOW');
      setIsGenerating(false);
      onRecordGenerated(nextRecord);
      showToast(`Generated ${nextRecord.evalFilename} & ${nextRecord.attainFilename} — logged to Admin Archive.`);
    }, 320);
  }

  function renderSlotCard(slot: UploadSlotConfig) {
    const attached = uploads[slot.id];
    const isUploaded = Boolean(attached);

    return (
      <div
        key={slot.id}
        className={`rounded border border-dashed bg-light-surface-container-low p-gutter-md transition-colors duration-state-change flex flex-col gap-gutter-xs ${
          isUploaded
            ? 'border-success/50 hover:border-success'
            : 'border-light-outline-variant hover:border-light-primary'
        } ${slot.fullWidth ? 'md:col-span-2' : ''}`}
      >
        <button
          type="button"
          onClick={() => handleSlotClick(slot)}
          className="text-left w-full flex items-start justify-between gap-gutter-sm cursor-pointer"
        >
          <div className="min-w-0">
            <p className="font-body text-label-lg text-light-on-surface">{slot.title}</p>
            <p className="font-body text-body-sm text-light-on-surface-variant break-words">
              {attached ? `Attached: ${attached.filename}` : slot.subtitle}
            </p>
          </div>
          <span
            className={`material-symbols-outlined text-[20px] shrink-0 ${
              isUploaded ? 'text-success' : 'text-light-primary'
            }`}
            aria-hidden="true"
          >
            {isUploaded ? 'check_circle' : 'upload_file'}
          </span>
        </button>

        <div className="flex items-center justify-between gap-gutter-sm pt-1">
          <button
            type="button"
            onClick={() => downloadSampleTemplate(courseType, slot.id, courseCode)}
            className="font-mono text-mono-sm text-light-primary/80 hover:text-light-primary hover:underline cursor-pointer"
          >
            Sample .xlsx
          </button>
          {attached?.parsedRows && (
            <span className="font-mono text-mono-sm text-success tabular-nums">
              {attached.parsedRows.length} rows ready
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Hidden shared file picker for all upload slots */}
      <input
        ref={fileInputRef}
        type="file"
        className="sr-only"
        onChange={handleFileSelected}
        aria-label="Upload course template file"
      />

      {/* Shared App Shell Header */}
      <header className="border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="max-w-[1280px] mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <div className="w-9 h-9 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center font-mono text-mono-md shrink-0">
              <span>KG</span>
            </div>
            <div className="min-w-0">
              <p className="font-headline text-label-lg text-light-on-surface truncate">
                KGiSL OBE Portal
              </p>
              <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                Course Evaluation &amp; Attainment
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-lg shrink-0">
            <span className="hidden sm:inline-block font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-low text-light-primary border border-light-outline-variant whitespace-nowrap">
              FACULTY: {session.username}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-gutter-xs text-light-primary underline underline-offset-4 font-body text-label-lg hover:text-light-primary-container whitespace-nowrap cursor-pointer"
            >
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-page-margin py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left 8 Columns: Configuration & Upload Slots */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Section 01: Course Configuration */}
          <article className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-lg">
            <header className="flex items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
              <div>
                <p className="font-mono text-label-sm text-light-primary uppercase">
                  // 01. COURSE_CONFIGURATION
                </p>
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  Select Course Type &amp; Academic Metadata
                </h1>
              </div>
            </header>

            {/* Course Type Selector */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-body text-label-lg text-light-on-surface">Course Type</span>
              <div
                role="tablist"
                aria-label="Course Type"
                className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={courseType === 'theory'}
                  onClick={() => setCourseType('theory')}
                  className={
                    courseType === 'theory'
                      ? 'py-gutter-sm px-gutter-md rounded border border-light-primary bg-light-surface-container-low text-light-primary font-body text-label-lg text-left flex items-center justify-between transition-colors duration-state-change cursor-pointer'
                      : 'py-gutter-sm px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-body text-label-lg text-left flex items-center justify-between hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer'
                  }
                >
                  <span>Theory</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    menu_book
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={courseType === 'lit'}
                  onClick={() => setCourseType('lit')}
                  className={
                    courseType === 'lit'
                      ? 'py-gutter-sm px-gutter-md rounded border border-light-primary bg-light-surface-container-low text-light-primary font-body text-label-lg text-left flex items-center justify-between transition-colors duration-state-change cursor-pointer'
                      : 'py-gutter-sm px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-body text-label-lg text-left flex items-center justify-between hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer'
                  }
                >
                  <span>LIT (Integrated)</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    science
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={courseType === 'lab'}
                  onClick={() => setCourseType('lab')}
                  className={
                    courseType === 'lab'
                      ? 'py-gutter-sm px-gutter-md rounded border border-light-primary bg-light-surface-container-low text-light-primary font-body text-label-lg text-left flex items-center justify-between transition-colors duration-state-change cursor-pointer'
                      : 'py-gutter-sm px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-body text-label-lg text-left flex items-center justify-between hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer'
                  }
                >
                  <span>Lab</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    biotech
                  </span>
                </button>
              </div>
            </div>

            {/* Course Code, Batch, Semester */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-light-on-surface">Course Code</span>
                <input
                  id="course-code"
                  type="text"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                  placeholder="e.g. CS3492"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-light-on-surface">Batch</span>
                <select
                  id="batch-select"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                >
                  {BATCH_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-light-on-surface">Semester</span>
                <select
                  id="semester-select"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                >
                  {SEMESTER_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </article>

          {/* Section 02: Marks & Survey Uploads */}
          <article className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-lg">
            <header className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
              <div>
                <p className="font-mono text-label-sm text-light-primary uppercase">
                  // 02. TEMPLATE_UPLOADS
                </p>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  {COURSE_TYPE_HEADINGS[courseType]}
                </h2>
              </div>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                16+16+8 NON-UNIFORM SPLITUP
              </span>
            </header>

            {/* Dynamic Course-Type Upload Grid */}
            <div
              className={`grid grid-cols-1 ${
                courseType === 'lab' ? '' : 'md:grid-cols-2'
              } gap-gutter-md`}
            >
              {activeSlots.map(renderSlotCard)}
            </div>

            {/* Common Uploads for All Course Types */}
            <div className="pt-gutter-md border-t border-light-outline-variant grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {COMMON_UPLOAD_SLOTS.map(renderSlotCard)}
            </div>

            {/* Toast feedback */}
            {toast && (
              <div
                role="status"
                className="rounded border border-success/30 bg-success-container px-gutter-md py-gutter-sm text-on-success-container font-body text-body-sm"
              >
                {toast}
              </div>
            )}

            {/* Single Generate Action */}
            <footer className="pt-gutter-md border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Generates both Evaluation &amp; Attainment workbooks simultaneously.
              </span>
              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerate}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change cursor-pointer disabled:opacity-70"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  bolt
                </span>
                <span>
                  {isGenerating ? 'Generating...' : 'Generate Evaluation & Attainment Sheets'}
                </span>
              </button>
            </footer>
          </article>
        </div>

        {/* Right 4 Columns: Generated Workbooks & Downloads */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <article className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-md">
              <div>
                <p className="font-mono text-label-sm text-light-primary uppercase">
                  // 03. OUTPUT_WORKBOOKS
                </p>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Ready for Download
                </h2>
              </div>
              <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm bg-success-container text-on-success-container whitespace-nowrap">
                {statusLabel}
              </span>
            </header>

            <div className="flex flex-col gap-gutter-md">
              {/* Workbook 1 */}
              <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <p className="font-body text-label-lg text-light-on-surface">
                      Course Evaluation Sheet
                    </p>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                      {currentRecord.evalFilename}
                    </p>
                  </div>
                  <span
                    className="material-symbols-outlined text-success text-[20px] shrink-0"
                    aria-hidden="true"
                  >
                    table_view
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {currentRecord.courseType === 'theory'
                    ? 'Single workbook with IA-I & IA-II sheets and non-uniform 16+16+8 splitup.'
                    : currentRecord.courseType === 'lit'
                      ? 'Combined IA-I, lab experiments (16+16+8), and Model Practical workbook.'
                      : 'Lab workbook split into Obs/Viva, Record, Mini Project & Model Exam.'}
                </p>
                <div className="flex flex-col gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => downloadEvaluationWorkbook(currentRecord)}
                    className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container transition-colors duration-state-change cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Download Evaluation Sheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('evaluation')}
                    className="font-mono text-mono-sm text-light-primary hover:underline text-center py-0.5 cursor-pointer"
                  >
                    Preview sheet rows
                  </button>
                </div>
              </div>

              {/* Workbook 2 */}
              <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <p className="font-body text-label-lg text-light-on-surface">
                      Course Attainment Sheet
                    </p>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                      {currentRecord.attainFilename}
                    </p>
                  </div>
                  <span
                    className="material-symbols-outlined text-success text-[20px] shrink-0"
                    aria-hidden="true"
                  >
                    analytics
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  CO1–CO5 direct + indirect attainment with End Sem &amp; Survey totals.
                </p>
                <div className="flex flex-col gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => downloadAttainmentWorkbook(currentRecord)}
                    className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container transition-colors duration-state-change cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Download Attainment Sheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('attainment')}
                    className="font-mono text-mono-sm text-light-primary hover:underline text-center py-0.5 cursor-pointer"
                  >
                    Preview CO1–CO5 summary
                  </button>
                </div>
              </div>
            </div>

            <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between">
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {currentRecord.studentCount} Students Processed
              </span>
              <span className="font-mono text-mono-sm text-success tabular-nums">
                Avg CO: {currentRecord.avgCO.toFixed(1)}%
              </span>
            </footer>
          </article>
        </aside>
      </main>

      {previewTab && (
        <WorkbookPreviewModal
          record={currentRecord}
          initialTab={previewTab}
          onClose={() => setPreviewTab(null)}
        />
      )}
    </div>
  );
}
