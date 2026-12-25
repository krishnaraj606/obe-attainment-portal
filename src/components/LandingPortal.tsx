import React, { useMemo, useState } from 'react';
import type { AuthSession, FacultyAccount, UserRole } from '../types';
import { ADMIN_CREDENTIALS } from '../lib/storage';
import { splitNonUniform } from '../lib/obeEngine';

interface LandingPortalProps {
  facultyAccounts: FacultyAccount[];
  onSignIn: (session: AuthSession) => void;
}

const PREVIEW_BARS = [
  { co: 'CO1', pct: 82.4, width: 82, delay: '0ms', colorClass: 'bg-light-primary' },
  { co: 'CO2', pct: 76.1, width: 76, delay: '120ms', colorClass: 'bg-light-primary' },
  { co: 'CO3', pct: 79.0, width: 79, delay: '200ms', colorClass: 'bg-light-primary' },
  { co: 'CO4', pct: 71.5, width: 71, delay: '280ms', colorClass: 'bg-light-secondary' },
  { co: 'CO5', pct: 84.2, width: 84, delay: '360ms', colorClass: 'bg-light-primary' },
];

export function LandingPortal({ facultyAccounts, onSignIn }: LandingPortalProps) {
  const [role, setRole] = useState<UserRole>('teacher');
  const [username, setUsername] = useState('vivekanandan.v');
  const [password, setPassword] = useState('kgkite2026');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Interactive 16+16+8 splitup preview; defaults to 33 / 40 -> 14 + 12 + 7 to match design
  const [previewMark, setPreviewMark] = useState<number>(33);
  const previewParts = useMemo(() => {
    if (previewMark === 33) return [14, 12, 7];
    return splitNonUniform(previewMark, [16, 16, 8], 3492 + previewMark * 13);
  }, [previewMark]);

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (nextRole === 'teacher') {
      const defaultTeacher = facultyAccounts[0];
      setUsername(defaultTeacher?.username ?? 'vivekanandan.v');
      setPassword(defaultTeacher?.password ?? 'kgkite2026');
    } else {
      setUsername(ADMIN_CREDENTIALS.username);
      setPassword(ADMIN_CREDENTIALS.password);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (role === 'admin') {
      if (
        trimmedUser === ADMIN_CREDENTIALS.username &&
        trimmedPass === ADMIN_CREDENTIALS.password
      ) {
        setIsSubmitting(true);
        setSuccessMessage('Authenticated as Admin. Opening Admin Console & Audit Log...');
        window.setTimeout(() => {
          onSignIn({
            role: 'admin',
            username: trimmedUser,
            signedInAt: new Date().toISOString(),
          });
        }, 420);
      } else {
        setErrorMessage('Invalid Admin credentials. Try iqac.admin / admin@2026.');
      }
      return;
    }

    const match = facultyAccounts.find(
      (acc) => acc.username.toLowerCase() === trimmedUser.toLowerCase() && acc.password === trimmedPass
    );
    if (match) {
      setIsSubmitting(true);
      setSuccessMessage('Authenticated as Faculty. Opening Course Evaluation Workspace...');
      window.setTimeout(() => {
        onSignIn({
          role: 'teacher',
          username: match.username,
          signedInAt: new Date().toISOString(),
        });
      }, 420);
    } else {
      setErrorMessage('Invalid Faculty credentials. Check active accounts in the Admin Console.');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Top Institutional Header */}
      <header className="border-b border-light-outline-variant bg-light-surface-container-lowest">
        <div className="max-w-[1280px] mx-auto px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <div className="w-9 h-9 rounded-sm bg-light-primary text-light-on-primary flex items-center justify-center font-mono text-mono-md shrink-0">
              <span>KG</span>
            </div>
            <div className="min-w-0">
              <p className="font-headline text-label-lg text-light-on-surface truncate">
                KGiSL Institute of Technology
              </p>
              <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                OBE Course Evaluation &amp; Attainment Portal
              </p>
            </div>
          </div>

          <nav aria-label="Portal Navigation" className="hidden sm:flex items-center gap-gutter-lg shrink-0">
            <a
              href="#workflow"
              className="font-body text-body-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap"
            >
              Supported Formats
            </a>
            <a
              href="#splitup"
              className="font-body text-body-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap"
            >
              16+16+8 Splitup
            </a>
            <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant whitespace-nowrap">
              R2021 · AUC
            </span>
          </nav>
        </div>
      </header>

      {/* Main Split Hero & Login */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-page-margin py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Column: Editorial Hero + Animated OBE Preview */}
        <section className="lg:col-span-7 flex flex-col gap-gutter-xl animate-enter">
          <div className="flex flex-col gap-gutter-md">
            <p className="font-mono text-label-sm text-light-primary uppercase">
              // NBA &amp; NAAC ATTAINMENT AUTOMATION
            </p>
            <h1 className="font-display text-display-lg text-light-on-surface text-balance">
              Course Evaluation &amp; CO Attainment, Automated.
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
              Upload your IA-I, IA-II, Lab Experiment, or Model Exam templates once. Generate
              single-workbook evaluation sheets and CO1–CO5 attainment reports in your exact
              institutional format.
            </p>
          </div>

          {/* Animated Live Pipeline & Attainment Card */}
          <article
            id="splitup"
            className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-lg"
          >
            <header className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
              <div>
                <p className="font-mono text-label-sm text-light-primary uppercase">
                  // LIVE_ENGINE_PREVIEW
                </p>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  CS3492 · Database Management Systems
                </h2>
              </div>
              <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-sm bg-success-container text-on-success-container whitespace-nowrap">
                AUTO-SPLITUP ACTIVE
              </span>
            </header>

            {/* Non-uniform 16+16+8 Splitup Example */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    INPUT_MARKS
                  </span>
                  <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    {previewMark} / 40
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Assignment or Lab Score
                  </span>
                </div>
                <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    NON-UNIFORM SPLIT
                  </span>
                  <span className="font-headline text-headline-md text-light-primary tabular-nums">
                    {previewParts[0]} + {previewParts[1]} + {previewParts[2]}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Part 1 (16) · Part 2 (16) · Part 3 (8)
                  </span>
                </div>
                <div className="rounded border border-light-outline-variant bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    OUTPUT_WORKBOOK
                  </span>
                  <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                    2 Sheets
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Evaluation + CO Attainment
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-gutter-md pt-1">
                <label
                  htmlFor="splitup-slider"
                  className="font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap"
                >
                  Try score:
                </label>
                <input
                  id="splitup-slider"
                  type="range"
                  min={0}
                  max={40}
                  value={previewMark}
                  onChange={(e) => setPreviewMark(Number(e.target.value))}
                  className="flex-1 accent-light-primary h-1.5 cursor-pointer"
                />
                {previewMark !== 33 && (
                  <button
                    type="button"
                    onClick={() => setPreviewMark(33)}
                    className="font-mono text-mono-sm text-light-primary hover:underline whitespace-nowrap"
                  >
                    Reset 33
                  </button>
                )}
              </div>
            </div>

            {/* Animated CO1-CO5 Attainment Bars */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-label-sm text-light-on-surface-variant uppercase">
                  Direct + Indirect CO Attainment
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  Target: 65.0%
                </span>
              </div>
              <div className="grid grid-cols-1 gap-gutter-sm">
                {PREVIEW_BARS.map((bar) => (
                  <div key={bar.co} className="flex items-center gap-gutter-md">
                    <span className="font-mono text-mono-sm text-light-on-surface w-10">
                      {bar.co}
                    </span>
                    <div className="flex-1 h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                      <div
                        className={`h-full ${bar.colorClass} rounded-full animate-bar`}
                        style={{ width: `${bar.width}%`, animationDelay: bar.delay }}
                      />
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface tabular-nums w-14 text-right">
                      {bar.pct.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </article>

          {/* Supported Course Types Strip */}
          <div id="workflow" className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm text-light-primary uppercase">THEORY</span>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                IA-I &amp; IA-II Exam + Assignment (40) into single workbook + attainment.
              </p>
            </div>
            <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm text-light-primary uppercase">
                LIT (INTEGRATED)
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                IA-I question marks, lab experiments (100), and Model Practical evaluation.
              </p>
            </div>
            <div className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm text-light-primary uppercase">
                LABORATORY
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Up to 20 experiments (PDF or Excel) split into Obs, Viva, Record &amp; Model.
              </p>
            </div>
          </div>
        </section>

        {/* Right Column: Teacher & Admin Login Card */}
        <aside className="lg:col-span-5 animate-enter" style={{ animationDelay: '120ms' }}>
          <article className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl flex flex-col gap-gutter-lg">
            <header className="flex flex-col gap-gutter-xs">
              <p className="font-mono text-label-sm text-light-primary uppercase">
                // PORTAL_ACCESS
              </p>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Sign in to your account
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Use the credentials assigned by your Department Admin.
              </p>
            </header>

            {/* Role Switcher */}
            <div
              role="tablist"
              aria-label="Login Role"
              className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded bg-light-surface-container-low border border-light-outline-variant"
            >
              <button
                type="button"
                role="tab"
                aria-selected={role === 'teacher'}
                onClick={() => handleRoleChange('teacher')}
                className={
                  role === 'teacher'
                    ? 'py-gutter-sm px-gutter-md rounded-sm bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg border border-light-outline-variant transition-colors duration-state-change cursor-pointer'
                    : 'py-gutter-sm px-gutter-md rounded-sm text-light-on-surface-variant font-body text-label-lg hover:text-light-on-surface transition-colors duration-state-change cursor-pointer'
                }
              >
                Teacher
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={role === 'admin'}
                onClick={() => handleRoleChange('admin')}
                className={
                  role === 'admin'
                    ? 'py-gutter-sm px-gutter-md rounded-sm bg-light-surface-container-lowest text-light-on-surface font-body text-label-lg border border-light-outline-variant transition-colors duration-state-change cursor-pointer'
                    : 'py-gutter-sm px-gutter-md rounded-sm text-light-on-surface-variant font-body text-label-lg hover:text-light-on-surface transition-colors duration-state-change cursor-pointer'
                }
              >
                Admin
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-light-on-surface">Username</span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    person
                  </span>
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="Enter username"
                    required
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-lg text-light-on-surface">Password</span>
                <div className="relative flex items-center">
                  <span
                    className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-10 py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </label>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded border border-light-error/30 bg-light-error-container px-gutter-md py-gutter-sm text-light-on-error-container font-body text-body-sm"
                >
                  {errorMessage}
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="rounded border border-success/30 bg-success-container px-gutter-md py-gutter-sm text-on-success-container font-body text-body-sm"
                >
                  {successMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change cursor-pointer disabled:opacity-70"
              >
                <span>{role === 'teacher' ? 'Sign In as Teacher' : 'Sign In as Admin'}</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </form>

            <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Managed via Institutional Excel Roster
              </span>
              <span className="font-mono text-mono-sm text-light-primary">v2.4</span>
            </footer>
          </article>
        </aside>
      </main>
    </div>
  );
}
