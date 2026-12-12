/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Code2, Download, GitBranch, Layers, Monitor, Moon, Sun } from 'lucide-react';
import { ActivityFlowExplorer } from './components/ActivityFlowExplorer';
import { JavaSourceViewer } from './components/JavaSourceViewer';
import { LiveGuiSimulator } from './components/LiveGuiSimulator';
import { UmlReferenceView } from './components/UmlReferenceView';
import { JAVA_PROJECT_FILES } from './data/javaCodebase';
import { INITIAL_SYSTEM_STATE } from './data/seedData';
import { AppUser, SystemState } from './types/uml';
import { createZipBlob, triggerDownload } from './utils/zipExport';

type WorkspaceTab = 'gui' | 'code' | 'activity' | 'uml';

const STORAGE_KEY = 'taskguard_java_studio_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('gui');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('taskguard_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [state, setState] = useState<SystemState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as SystemState;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_SYSTEM_STATE;
  });

  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    return INITIAL_SYSTEM_STATE.users.find((u) => u.role === 'STUDENT') ?? null;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('taskguard_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const handleDownloadZip = () => {
    const zipBlob = createZipBlob(
      JAVA_PROJECT_FILES.map((f) => ({
        path: f.path,
        content: f.content,
      }))
    );
    triggerDownload(zipBlob, 'StudentTaskReminderJavaGUI.zip');
  };

  const handleResetDemo = () => {
    setState(INITIAL_SYSTEM_STATE);
    setCurrentUser(INITIAL_SYSTEM_STATE.users.find((u) => u.role === 'STUDENT') ?? null);
  };

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'gui', label: 'Live GUI' },
    { id: 'code', label: 'Java Source' },
    { id: 'activity', label: 'Activity Flow' },
    { id: 'uml', label: 'UML Diagrams' },
  ];

  const overdueCount = state.tasks.filter((t) => t.status === 'Overdue').length;
  const completedCount = state.tasks.filter((t) => t.status === 'Completed').length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#15171A] border-b border-slate-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('gui');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 font-display"
        >
          TaskGuard Java Studio
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-indigo-600 text-slate-900 dark:text-slate-100'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Java ZIP
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar */}
      <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#15171A] px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === item.id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Workspace Canvas */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row gap-6 p-6">
        {/* Left Sidebar (256px) */}
        <aside className="w-full lg:w-64 shrink-0 space-y-5">
          {/* Workspace Mode Switcher */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#15171A] p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Workspace Views
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('gui')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'gui'
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Monitor className="w-4 h-4 shrink-0" />
              <span>Interactive Swing GUI</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'code'
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Code2 className="w-4 h-4 shrink-0" />
              <span>Java Source Code</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'activity'
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <GitBranch className="w-4 h-4 shrink-0" />
              <span>Activity Swimlanes</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('uml')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                activeTab === 'uml'
                  ? 'bg-slate-900 dark:bg-indigo-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>UML Diagrams &amp; Map</span>
            </button>
          </div>

          {/* System Snapshot */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#15171A] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Active Session
              </span>
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                title="Toggle Light / Dark Theme"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{darkMode ? 'Light' : 'Dark'}</span>
              </button>
            </div>

            <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {currentUser ? currentUser.name : 'Signed Out'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {currentUser
                ? currentUser.role === 'ADMIN'
                  ? `Admin #${currentUser.adminId}`
                  : `Student · ${currentUser.course}`
                : 'Select Student or Admin in LoginFrame'}
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 grid grid-cols-2 gap-y-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Java Files</span>
              <span className="text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {JAVA_PROJECT_FILES.length - 1}
              </span>
              <span className="text-slate-500 dark:text-slate-400">Tasks</span>
              <span className="text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {state.tasks.length}
              </span>
              <span className="text-slate-500 dark:text-slate-400">Completed</span>
              <span className="text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {completedCount}
              </span>
              <span className="text-slate-500 dark:text-slate-400">Overdue</span>
              <span className="text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                {overdueCount}
              </span>
            </div>
          </div>

          {/* Use Case Coverage */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#15171A] p-4">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
              Implemented Use Cases
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <li>Student · Register / log in</li>
              <li>Student · Add task &amp; set deadline</li>
              <li>Student · Edit / delete task</li>
              <li>Student · Set reminder &amp; alerts</li>
              <li>Student · Mark as complete</li>
              <li>Student · View list &amp; track progress</li>
              <li>Admin · Manage users</li>
              <li>Admin · Generate reports</li>
              <li>Admin · Back up data</li>
            </ul>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
                {activeTab === 'gui' && 'Student Task & Deadline Reminder GUI'}
                {activeTab === 'code' && 'Java Swing Source Code'}
                {activeTab === 'activity' && 'Activity Diagram Execution Flow'}
                {activeTab === 'uml' && 'UML Diagrams & Java Traceability'}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                {activeTab === 'gui' &&
                  'Interactive Swing desktop simulation implementing every Student, Admin, Task, Deadline, and Reminder use case.'}
                {activeTab === 'code' &&
                  'Complete pure Java 17+ Swing codebase ready to compile with javac and run locally.'}
                {activeTab === 'activity' &&
                  'Step through the Student and System swimlanes to inspect the Java methods behind each node and decision.'}
                {activeTab === 'uml' &&
                  'Inspect your Activity, Class, and Use Case diagrams alongside their exact Java package mappings.'}
              </p>
            </div>
          </div>

          {activeTab === 'gui' && (
            <LiveGuiSimulator
              state={state}
              setState={setState}
              currentUser={currentUser}
              setCurrentUser={setCurrentUser}
              onResetDemo={handleResetDemo}
            />
          )}

          {activeTab === 'code' && <JavaSourceViewer onDownloadAllZip={handleDownloadZip} />}

          {activeTab === 'activity' && <ActivityFlowExplorer />}

          {activeTab === 'uml' && <UmlReferenceView />}
        </main>
      </div>
    </div>
  );
}
