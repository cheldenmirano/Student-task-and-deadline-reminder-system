import React, { useState } from 'react';
import { Maximize2, X } from 'lucide-react';

interface DiagramItem {
  id: string;
  title: string;
  subtitle: string;
  src: string;
  mappedFiles: string[];
}

const DIAGRAMS: DiagramItem[] = [
  {
    id: 'activity',
    title: 'Activity Diagram',
    subtitle: 'Student & System swimlanes for task creation, deadline monitoring, reminders, and overdue alerts.',
    src: '/assets/aistudio/Screenshot_2026-12-12_at_7.53.08_PM_ee649be9.png',
    mappedFiles: ['src/service/SystemController.java', 'src/gui/StudentDashboardFrame.java'],
  },
  {
    id: 'class',
    title: 'Class Diagram',
    subtitle: 'Domain model hierarchy (User, Admin, Student, Subject, Task, Deadline, Reminder) and associations.',
    src: '/assets/aistudio/Screenshot_2026-12-12_at_8.21.48_PM_9405e3ee.png',
    mappedFiles: [
      'src/model/User.java',
      'src/model/Admin.java',
      'src/model/Student.java',
      'src/model/Subject.java',
      'src/model/Task.java',
      'src/model/Deadline.java',
      'src/model/Reminder.java',
    ],
  },
  {
    id: 'usecase',
    title: 'Use Case Diagram',
    subtitle: 'Student & Admin actor use cases including <<include>> Set deadline and <<extend>> Send overdue alert.',
    src: '/assets/aistudio/Screenshot_2026-12-12_at_7.54.56_PM_82db8327.png',
    mappedFiles: [
      'src/gui/LoginFrame.java',
      'src/gui/StudentDashboardFrame.java',
      'src/gui/AdminDashboardFrame.java',
    ],
  },
];

const TRACEABILITY_ROWS = [
  {
    umlElement: 'User (userId, name, email, password, role)',
    methods: 'login(), logout(), register()',
    javaClass: 'src/model/User.java + LoginFrame.java',
  },
  {
    umlElement: 'Admin extends User (adminId)',
    methods: 'manageUsers(), generateReport(), backupData()',
    javaClass: 'src/model/Admin.java + AdminDashboardFrame.java',
  },
  {
    umlElement: 'Student extends User (studentId, course, yearLevel)',
    methods: 'addTask(), editTask(), deleteTask(), viewTasks(), trackProgress()',
    javaClass: 'src/model/Student.java + StudentDashboardFrame.java',
  },
  {
    umlElement: 'Subject (subjectId, code, name)',
    methods: 'getTasks()',
    javaClass: 'src/model/Subject.java',
  },
  {
    umlElement: 'Task (taskId, title, description, priority, status, createdAt)',
    methods: 'markComplete(), updateTask(), deleteTask()',
    javaClass: 'src/model/Task.java',
  },
  {
    umlElement: 'Deadline (deadlineId, dueDate, dueTime, status)',
    methods: 'isOverdue(), extend()',
    javaClass: 'src/model/Deadline.java',
  },
  {
    umlElement: 'Reminder (reminderId, remindAt, channel, isSent)',
    methods: 'send(), snooze()',
    javaClass: 'src/model/Reminder.java',
  },
  {
    umlElement: 'System Swimlane (Validate, Monitor, Alert, Save)',
    methods: 'validateAndSave(), monitorDeadline(), sendReminder(), sendOverdueAlert()',
    javaClass: 'src/service/SystemController.java',
  },
];

export const UmlReferenceView: React.FC = () => {
  const [zoomed, setZoomed] = useState<DiagramItem | null>(null);

  return (
    <div className="space-y-8">
      {/* 3 Provided UML Diagrams */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {DIAGRAMS.map((d) => (
          <div
            key={d.id}
            className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 flex flex-col"
          >
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{d.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{d.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomed(d)}
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                title={`Expand ${d.title}`}
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#15171A] p-3 flex-1 flex items-center justify-center">
              <img
                src={d.src}
                alt={d.title}
                referrerPolicy="no-referrer"
                onClick={() => setZoomed(d)}
                className="w-full h-64 object-contain cursor-zoom-in rounded"
              />
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-xs text-slate-600 dark:text-slate-400 font-mono truncate">
              {d.mappedFiles.join(' · ')}
            </div>
          </div>
        ))}
      </div>

      {/* Traceability Matrix */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            UML-to-Java Traceability Matrix
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Every class, attribute, method, and relationship from your diagrams mapped directly to the Swing codebase.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4 font-medium">UML Element</th>
                <th className="py-2.5 px-4 font-medium">Methods Implemented</th>
                <th className="py-2.5 px-4 font-medium">Java Source File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {TRACEABILITY_ROWS.map((row) => (
                <tr key={row.umlElement} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    {row.umlElement}
                  </td>
                  <td className="py-3 px-4 font-mono text-indigo-600 dark:text-indigo-400">{row.methods}</td>
                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">{row.javaClass}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Zoom Modal */}
      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoomed(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-[#15171A] border border-slate-700 rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 text-slate-100">
              <span className="font-semibold text-sm">{zoomed.title}</span>
              <button
                type="button"
                onClick={() => setZoomed(null)}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[82vh] overflow-auto flex justify-center">
              <img
                src={zoomed.src}
                alt={zoomed.title}
                referrerPolicy="no-referrer"
                className="max-w-full h-auto rounded"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
