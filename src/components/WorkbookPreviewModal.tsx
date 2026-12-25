import { useState } from 'react';
import type { GeneratedCourseRecord } from '../types';
import {
  downloadAttainmentWorkbook,
  downloadEvaluationWorkbook,
  formatBatchShort,
  formatSemesterShort,
} from '../lib/obeEngine';

interface WorkbookPreviewModalProps {
  record: GeneratedCourseRecord;
  initialTab?: 'evaluation' | 'attainment';
  onClose: () => void;
}

export function WorkbookPreviewModal({
  record,
  initialTab = 'evaluation',
  onClose,
}: WorkbookPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<'evaluation' | 'attainment'>(initialTab);
  const [theorySubTab, setTheorySubTab] = useState<'ia1' | 'ia2'>('ia1');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-on-surface/40 p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[1040px] max-h-[88vh] flex flex-col rounded-md border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md bg-light-surface-container-low">
          <div>
            <p className="font-mono text-label-sm text-light-primary uppercase">
              // WORKBOOK_PREVIEW · {record.courseType.toUpperCase()}
            </p>
            <h2 id="preview-modal-title" className="font-headline text-headline-sm text-light-on-surface">
              {record.courseCode} · {record.courseTitle}
            </h2>
            <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {formatBatchShort(record.batch)} · {formatSemesterShort(record.semester)} · {record.studentCount} Students · Avg CO: {record.avgCO.toFixed(1)}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        {/* Sheet Tabs */}
        <div className="px-gutter-lg py-gutter-sm border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md bg-light-surface-container-lowest">
          <div className="flex items-center gap-gutter-xs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'evaluation'}
              onClick={() => setActiveTab('evaluation')}
              className={`px-gutter-md py-gutter-xs rounded-sm font-body text-label-lg border transition-colors duration-state-change cursor-pointer ${
                activeTab === 'evaluation'
                  ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              Course Evaluation Sheet
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'attainment'}
              onClick={() => setActiveTab('attainment')}
              className={`px-gutter-md py-gutter-xs rounded-sm font-body text-label-lg border transition-colors duration-state-change cursor-pointer ${
                activeTab === 'attainment'
                  ? 'border-light-primary bg-light-surface-container-low text-light-primary'
                  : 'border-transparent text-light-on-surface-variant hover:bg-light-surface-container-low'
              }`}
            >
              CO1–CO5 Attainment Sheet
            </button>
          </div>

          {activeTab === 'evaluation' && record.courseType === 'theory' && (
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => setTheorySubTab('ia1')}
                className={`px-gutter-sm py-1 rounded-sm font-mono text-mono-sm border cursor-pointer ${
                  theorySubTab === 'ia1'
                    ? 'border-light-primary bg-light-primary text-light-on-primary'
                    : 'border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                IA-I Sheet
              </button>
              <button
                type="button"
                onClick={() => setTheorySubTab('ia2')}
                className={`px-gutter-sm py-1 rounded-sm font-mono text-mono-sm border cursor-pointer ${
                  theorySubTab === 'ia2'
                    ? 'border-light-primary bg-light-primary text-light-on-primary'
                    : 'border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low'
                }`}
              >
                IA-II Sheet
              </button>
            </div>
          )}
        </div>

        {/* Table Content */}
        <div className="flex-1 overflow-auto p-gutter-lg">
          {activeTab === 'evaluation' && record.courseType === 'theory' && record.theoryRows && (
            <div className="overflow-x-auto rounded border border-light-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">S.No</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">Register No</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">Student Name</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Exam (60)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Assign (40)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">P1 (16)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">P2 (16)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">P3 (8)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Total (100)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {record.theoryRows.map((row) => {
                    const exam = theorySubTab === 'ia1' ? row.ia1Exam : row.ia2Exam;
                    const assign = theorySubTab === 'ia1' ? row.ia1AssignTotal : row.ia2AssignTotal;
                    const p1 = theorySubTab === 'ia1' ? row.ia1Part1 : row.ia2Part1;
                    const p2 = theorySubTab === 'ia1' ? row.ia1Part2 : row.ia2Part2;
                    const p3 = theorySubTab === 'ia1' ? row.ia1Part3 : row.ia2Part3;
                    const total = theorySubTab === 'ia1' ? row.ia1Total : row.ia2Total;
                    return (
                      <tr key={row.regNo} className="hover:bg-light-surface-container-low/50">
                        <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-light-on-surface-variant">{row.sno}</td>
                        <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-light-on-surface">{row.regNo}</td>
                        <td className="px-gutter-md py-gutter-xs font-body text-body-sm text-light-on-surface">{row.name}</td>
                        <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right">{exam}</td>
                        <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right">{assign}</td>
                        <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{p1}</td>
                        <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{p2}</td>
                        <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{p3}</td>
                        <td className="px-gutter-md py-gutter-xs font-mono text-mono-md tabular-nums text-right text-light-on-surface">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'evaluation' && record.courseType === 'lit' && record.litRows && (
            <div className="overflow-x-auto rounded border border-light-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">S.No</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">Register No</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">Student Name</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">IA-I (60)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Lab (100)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">P1 (16)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">P2 (16)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">P3 (8)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Model (100)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {record.litRows.map((row) => (
                    <tr key={row.regNo} className="hover:bg-light-surface-container-low/50">
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-light-on-surface-variant">{row.sno}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums">{row.regNo}</td>
                      <td className="px-gutter-md py-gutter-xs font-body text-body-sm">{row.name}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right">{row.ia1Exam}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right">{row.labExpTotal}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{row.labPart1}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{row.labPart2}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{row.labPart3}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-md tabular-nums text-right">{row.modelPractical}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'evaluation' && record.courseType === 'lab' && record.labRows && (
            <div className="overflow-x-auto rounded border border-light-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">S.No</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">Register No</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">Student Name</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">Obs/Viva (40)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">Record (20)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">Mini Proj (15)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">Model (25)</th>
                    <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Total (100)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {record.labRows.map((row) => (
                    <tr key={row.regNo} className="hover:bg-light-surface-container-low/50">
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-light-on-surface-variant">{row.sno}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums">{row.regNo}</td>
                      <td className="px-gutter-md py-gutter-xs font-body text-body-sm">{row.name}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{row.obsViva}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{row.record}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{row.miniProject}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-right text-light-primary">{row.modelExam}</td>
                      <td className="px-gutter-md py-gutter-xs font-mono text-mono-md tabular-nums text-right">{row.finalTotal}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'attainment' && (
            <div className="flex flex-col gap-gutter-lg">
              {/* Visual CO Attainment Bars */}
              <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-label-sm text-light-on-surface-variant uppercase">
                    Direct (80%) + Indirect (20%) CO Attainment
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    Target: 65.0%
                  </span>
                </div>
                {record.coSummary.map((row) => (
                  <div key={row.co} className="flex items-center gap-gutter-md">
                    <span className="font-mono text-mono-sm text-light-on-surface w-10">{row.co}</span>
                    <div className="flex-1 h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.metTarget ? 'bg-light-primary' : 'bg-warning'}`}
                        style={{ width: `${Math.min(100, row.finalAttainment)}%` }}
                      />
                    </div>
                    <span className="font-mono text-mono-sm tabular-nums text-light-on-surface w-14 text-right">
                      {row.finalAttainment.toFixed(1)}%
                    </span>
                    <span className="font-mono text-mono-sm text-success w-16 text-right">
                      Level {row.level}
                    </span>
                  </div>
                ))}
              </div>

              {/* CO Summary Table */}
              <div className="overflow-x-auto rounded border border-light-outline-variant">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">CO</th>
                      <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase">Outcome</th>
                      <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Internal</th>
                      <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">End Sem</th>
                      <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Survey</th>
                      <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-primary uppercase text-right">Final</th>
                      <th className="px-gutter-md py-gutter-sm font-mono text-label-sm text-light-on-surface-variant uppercase text-right">Level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {record.coSummary.map((row) => (
                      <tr key={row.co} className="hover:bg-light-surface-container-low/50">
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-light-primary">{row.co}</td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface">{row.description}</td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums text-right">{row.directInternal.toFixed(1)}%</td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums text-right">{row.directExternal.toFixed(1)}%</td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm tabular-nums text-right">{row.indirectSurvey.toFixed(1)}%</td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-md tabular-nums text-right text-light-on-surface">{row.finalAttainment.toFixed(1)}%</td>
                        <td className="px-gutter-md py-gutter-sm text-right">
                          <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-sm bg-success-container text-on-success-container">
                            L{row.level}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="px-gutter-lg py-gutter-md border-t border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={() => downloadEvaluationWorkbook(record)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg hover:bg-light-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            <span>Download Evaluation (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => downloadAttainmentWorkbook(record)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-10 rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
            <span>Download Attainment (.xlsx)</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
