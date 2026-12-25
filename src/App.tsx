/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import type { AuthSession, FacultyAccount, GeneratedCourseRecord } from './types';
import {
  loadAuditRecords,
  loadFacultyAccounts,
  loadSession,
  saveAuditRecords,
  saveFacultyAccounts,
  saveSession,
} from './lib/storage';
import { LandingPortal } from './components/LandingPortal';
import { CourseWorkspace } from './components/CourseWorkspace';
import { AdminConsole } from './components/AdminConsole';

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadSession());
  const [facultyAccounts, setFacultyAccounts] = useState<FacultyAccount[]>(() =>
    loadFacultyAccounts()
  );
  const [auditRecords, setAuditRecords] = useState<GeneratedCourseRecord[]>(() =>
    loadAuditRecords()
  );

  function handleSignIn(nextSession: AuthSession) {
    setSession(nextSession);
    saveSession(nextSession);
  }

  function handleSignOut() {
    setSession(null);
    saveSession(null);
  }

  function handleUpdateFacultyAccounts(nextAccounts: FacultyAccount[]) {
    setFacultyAccounts(nextAccounts);
    saveFacultyAccounts(nextAccounts);
  }

  function handleRecordGenerated(record: GeneratedCourseRecord) {
    setAuditRecords((prev) => {
      // Prepend newest record so Admin immediately sees it at top of Audit Log
      const updated = [record, ...prev];
      saveAuditRecords(updated);
      return updated;
    });
  }

  if (!session) {
    return (
      <LandingPortal
        facultyAccounts={facultyAccounts}
        onSignIn={handleSignIn}
      />
    );
  }

  if (session.role === 'admin') {
    return (
      <AdminConsole
        session={session}
        facultyAccounts={facultyAccounts}
        auditRecords={auditRecords}
        onUpdateFacultyAccounts={handleUpdateFacultyAccounts}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <CourseWorkspace
      session={session}
      initialRecord={auditRecords[0]}
      onRecordGenerated={handleRecordGenerated}
      onSignOut={handleSignOut}
    />
  );
}
