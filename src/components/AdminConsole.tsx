import React, { useMemo, useRef, useState } from 'react';
import type { AuthSession, CourseType, FacultyAccount, GeneratedCourseRecord } from '../types';
import {
  downloadAllSheetsZip,
  downloadAttainmentWorkbook,
  downloadEvaluationWorkbook,
  exportFacultyRosterExcel,
  formatBatchShort,
  formatSemesterShort,
  importFacultyRosterExcel,
} from '../lib/obeEngine';
import { WorkbookPreviewModal } from './WorkbookPreviewModal';

interface AdminConsoleProps {
  session: AuthSession;
  facultyAccounts: FacultyAccount[];
  auditRecords: GeneratedCourseRecord[];
  onUpdateFacultyAccounts: (accounts: FacultyAccount[]) => void;
  onSignOut: () => void;
}

export function AdminConsole({
  session,
  facultyAccounts,
  auditRecords,
  onUpdateFacultyAccounts,
  onSignOut,
}: AdminConsoleProps) {
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [rosterMessage, setRosterMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | CourseType>('all');
  const [isZipping, setIsZipping] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<GeneratedCourseRecord | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditRecords.filter((rec) => {
      if (typeFilter !== 'all' && rec.courseType !== typeFilter) return false;
      if (!q) return true;
      return (
        rec.courseCode.toLowerCase().includes(q) ||
        rec.courseTitle.toLowerCase().includes(q) ||
        rec.generatedBy.toLowerCase().includes(q) ||
        rec.batch.toLowerCase().includes(q)
      );
    });
  }, [auditRecords, searchQuery, typeFilter]);

  function showRosterFeedback(msg: string) {
    setRosterMessage(msg);
    window.setTimeout(() => {
      setRosterMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }

  function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    const u = newUsername.trim();
    const p = newPassword.trim();
    if (!u || !p) return;

    const duplicate = facultyAccounts.some(
      (acc) => acc.username.toLowerCase() === u.toLowerCase()
    );
    if (duplicate) {
      showRosterFeedback(`Account "${u}" already exists in USER_ROSTER.xlsx.`);
      return;
    }

    const next: FacultyAccount[] = [
      ...facultyAccounts,
      {
        id: `usr-${Date.now()}`,
        username: u,
        password: p,
        addedAt: new Date().toISOString(),
      },
    ];
    onUpdateFacultyAccounts(next);
    setNewUsername('');
    setNewPassword('');
    showRosterFeedback(`Added ${u} to active faculty roster.`);
  }

  function handleRemoveUser(id: string, username: string) {
    if (facultyAccounts.length <= 1) {
      showRosterFeedback('At least one faculty account must remain active.');
      return;
    }
    const next = facultyAccounts.filter((acc) => acc.id !== id);
    onUpdateFacultyAccounts(next);
    showRosterFeedback(`Removed ${username} from roster.`);
  }

  async function handleImportRoster(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importFacultyRosterExcel(file);
      if (imported.length === 0) {
        showRosterFeedback('No valid Username/Password rows found in spreadsheet.');
        return;
      }
      onUpdateFacultyAccounts(imported);
      showRosterFeedback(`Imported ${imported.length} faculty accounts from ${file.name}.`);
    } catch {
      showRosterFeedback('Could not read roster file. Ensure columns are Username & Password.');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  }

  async function handleDownloadAll() {
    if (auditRecords.length === 0) return;
    setIsZipping(true);
    try {
      await downloadAllSheetsZip(filteredRecords.length > 0 ? filteredRecords : auditRecords);
    } finally {
      setIsZipping(false);
    }
  }

  function handleDownloadPair(record: GeneratedCourseRecord) {
    downloadEvaluationWorkbook(record);
    window.setTimeout(() => {
      downloadAttainmentWorkbook(record);
    }, 220);
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      <input
        ref={importInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleImportRoster}
        className="sr-only"
        aria-label="Import faculty roster Excel file"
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
                Admin Console &amp; Audit Log
              </p>
            </div>
          </div>
          <div className="flex items-center gap-gutter-lg shrink-0">
            <span className="hidden sm:inline-block font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-low text-light-primary border border-light-outline-variant whitespace-nowrap">
              ADMIN: {session.username}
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

      {/* Main Admin Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-page-margin py-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left 4 Columns: Faculty User Management */}
        <section className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <article className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
            <header className="border-b border-light-outline-variant pb-gutter-md flex items-start justify-between gap-gutter-sm">
              <div>
                <p className="font-mono text-label-sm text-light-primary uppercase">
                  // USER_ROSTER.XLSX
                </p>
                <h1 className="font-headline text-headline-sm text-light-on-surface">
                  Manage Faculty Credentials
                </h1>
              </div>
            </header>

            <form onSubmit={handleAddUser} className="flex flex-col gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-light-on-surface">Username</span>
                <input
                  id="new-user"
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="e.g. suriya.a"
                  required
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-light-on-surface">Password</span>
                <input
                  id="new-pass"
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Assign password"
                  required
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="mt-gutter-xs w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  person_add
                </span>
                <span>Add Faculty User</span>
              </button>
            </form>

            {rosterMessage && (
              <div
                role="status"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-xs font-body text-body-sm text-light-on-surface"
              >
                {rosterMessage}
              </div>
            )}

            {/* User List */}
            <div className="border-t border-light-outline-variant pt-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between mb-gutter-xs">
                <span className="font-mono text-label-sm text-light-on-surface-variant uppercase">
                  Active Accounts
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {facultyAccounts.length} {facultyAccounts.length === 1 ? 'User' : 'Users'}
                </span>
              </div>
              <ul className="divide-y divide-light-outline-variant border border-light-outline-variant rounded">
                {facultyAccounts.map((acc) => (
                  <li
                    key={acc.id}
                    className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-mono-md text-light-on-surface truncate">
                        {acc.username}
                      </p>
                      <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                        Pass: {acc.password}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveUser(acc.id, acc.username)}
                      aria-label={`Delete ${acc.username}`}
                      className="text-light-on-surface-variant hover:text-light-error p-1 cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Excel Roster Sync Controls */}
              <div className="pt-gutter-sm flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => exportFacultyRosterExcel(facultyAccounts)}
                  className="font-mono text-mono-sm text-light-primary hover:underline cursor-pointer"
                >
                  Export .xlsx
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="font-mono text-mono-sm text-light-primary hover:underline cursor-pointer"
                >
                  Import Roster .xlsx
                </button>
              </div>
            </div>
          </article>
        </section>

        {/* Right 8 Columns: Generated Course Sheets & Audit Log */}
        <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <article className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
              <div>
                <p className="font-mono text-label-sm text-light-primary uppercase">
                  // AUDIT_LOG &amp; ARCHIVE
                </p>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Generated Course Sheets
                </h2>
              </div>
              <button
                type="button"
                disabled={isZipping || auditRecords.length === 0}
                onClick={handleDownloadAll}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  folder_zip
                </span>
                <span>{isZipping ? 'Archiving...' : 'Download All Sheets'}</span>
              </button>
            </header>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-1 p-1 rounded bg-light-surface-container-low border border-light-outline-variant">
                {(['all', 'theory', 'lit', 'lab'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-gutter-sm py-1 rounded-sm font-mono text-mono-sm uppercase transition-colors duration-state-change cursor-pointer ${
                      typeFilter === t
                        ? 'bg-light-surface-container-lowest text-light-primary border border-light-outline-variant'
                        : 'text-light-on-surface-variant hover:text-light-on-surface border border-transparent'
                    }`}
                  >
                    {t === 'all' ? 'All' : t}
                  </button>
                ))}
              </div>
              <div className="relative flex items-center flex-1 sm:flex-initial min-w-[200px]">
                <span
                  className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-2.5 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter course or faculty"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-9 pr-gutter-sm py-1.5 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </div>
            </div>

            {/* Generated Sheets Table */}
            <div className="w-full overflow-x-auto rounded border border-light-outline-variant">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th scope="col" className="px-gutter-md py-gutter-sm">
                      <span className="font-mono text-label-sm text-light-on-surface-variant uppercase">
                        Course
                      </span>
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm">
                      <span className="font-mono text-label-sm text-light-on-surface-variant uppercase">
                        Type
                      </span>
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm">
                      <span className="font-mono text-label-sm text-light-on-surface-variant uppercase">
                        Batch / Sem
                      </span>
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm">
                      <span className="font-mono text-label-sm text-light-on-surface-variant uppercase">
                        Generated By
                      </span>
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm text-right">
                      <span className="font-mono text-label-sm text-light-on-surface-variant uppercase">
                        Sheets
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-gutter-md py-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant"
                      >
                        No generated course sheets match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((rec) => (
                      <tr
                        key={rec.id}
                        className="hover:bg-light-surface-container-low/60 transition-colors duration-state-change"
                      >
                        <td className="px-gutter-md py-gutter-sm">
                          <button
                            type="button"
                            onClick={() => setPreviewRecord(rec)}
                            className="font-mono text-mono-md text-light-on-surface hover:text-light-primary tabular-nums cursor-pointer"
                            title={`Preview ${rec.courseCode}`}
                          >
                            {rec.courseCode}
                          </button>
                        </td>
                        <td className="px-gutter-md py-gutter-sm">
                          <span className="font-mono text-mono-sm px-gutter-sm py-0.5 rounded-sm bg-light-surface-container-low text-light-on-surface-variant uppercase">
                            {rec.courseType}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-sm">
                          <span className="font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
                            {formatBatchShort(rec.batch)} · {formatSemesterShort(rec.semester)}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-sm">
                          <span className="font-body text-body-md text-light-on-surface">
                            {rec.generatedBy}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-sm text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setPreviewRecord(rec)}
                            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary mr-gutter-md cursor-pointer"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadPair(rec)}
                            className="font-body text-label-lg text-light-primary underline underline-offset-4 hover:text-light-primary-container cursor-pointer"
                          >
                            Download
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </main>

      {previewRecord && (
        <WorkbookPreviewModal
          record={previewRecord}
          onClose={() => setPreviewRecord(null)}
        />
      )}
    </div>
  );
}
