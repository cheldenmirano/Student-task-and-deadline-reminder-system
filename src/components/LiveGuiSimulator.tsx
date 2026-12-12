import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Download,
  Edit3,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  ActivityEvent,
  Admin,
  AppUser,
  Deadline,
  Reminder,
  ReminderChannel,
  Student,
  SystemState,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types/uml';
import { triggerDownload } from '../utils/zipExport';

interface LiveGuiSimulatorProps {
  state: SystemState;
  setState: React.Dispatch<React.SetStateAction<SystemState>>;
  currentUser: AppUser | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<AppUser | null>>;
  onResetDemo: () => void;
}

export const LiveGuiSimulator: React.FC<LiveGuiSimulatorProps> = ({
  state,
  setState,
  currentUser,
  setCurrentUser,
  onResetDemo,
}) => {
  // Auth state
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('alex.rivera@university.edu');
  const [loginPassword, setLoginPassword] = useState('password123');
  const [authError, setAuthError] = useState<string | null>(null);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'STUDENT' | 'ADMIN'>('STUDENT');
  const [regCourse, setRegCourse] = useState('BS Computer Science');
  const [regYear, setRegYear] = useState(1);

  // Student workspace state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TaskStatus>('All');
  const [subjectFilter, setSubjectFilter] = useState<number | 'All'>('All');
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [activeReminderPrompt, setActiveReminderPrompt] = useState<{
    task: Task;
    deadline: Deadline;
    reminder: Reminder;
  } | null>(null);

  // Task form fields (Activity Diagram: Add task details -> Set due date -> Set reminder)
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formSubjectId, setFormSubjectId] = useState<number>(state.subjects[0]?.subjectId ?? 101);
  const [formPriority, setFormPriority] = useState<TaskPriority>('High');
  const [formDueDate, setFormDueDate] = useState('2026-12-15');
  const [formDueTime, setFormDueTime] = useState('17:00');
  const [formRemindAt, setFormRemindAt] = useState('2026-12-15T09:00');
  const [formChannel, setFormChannel] = useState<ReminderChannel>('Desktop Popup');
  const [formError, setFormError] = useState<string | null>(null);

  // Admin workspace state
  const [adminTab, setAdminTab] = useState<'users' | 'reports' | 'backup'>('users');
  const [newUserModal, setNewUserModal] = useState(false);
  const [adminNewName, setAdminNewName] = useState('');
  const [adminNewEmail, setAdminNewEmail] = useState('');
  const [adminNewRole, setAdminNewRole] = useState<'STUDENT' | 'ADMIN'>('STUDENT');
  const [adminNewCourse, setAdminNewCourse] = useState('BS Computer Science');
  const [adminNewYear, setAdminNewYear] = useState(2);

  const appendLog = (
    prev: SystemState,
    actor: ActivityEvent['actor'],
    method: string,
    message: string,
    taskId?: number,
    nodeId?: ActivityEvent['nodeId']
  ): ActivityEvent[] => {
    const entry: ActivityEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: prev.simulatedNow,
      actor,
      method,
      message,
      taskId,
      nodeId,
    };
    return [entry, ...prev.activityLog].slice(0, 25);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = state.users.find(
      (u) =>
        u.isActive &&
        u.email.toLowerCase() === loginEmail.trim().toLowerCase() &&
        u.password === loginPassword
    );
    if (!matched) {
      setAuthError('Invalid credentials or inactive account.');
      return;
    }
    setAuthError(null);
    setCurrentUser(matched);
    setState((prev) => ({
      ...prev,
      activityLog: appendLog(
        prev,
        matched.role === 'ADMIN' ? 'Admin' : 'Student',
        'User.login()',
        `Authenticated ${matched.name} (${matched.role}).`
      ),
    }));
  };

  const handleQuickLogin = (role: 'STUDENT' | 'ADMIN') => {
    const user = state.users.find((u) => u.role === role && u.isActive);
    if (!user) return;
    setAuthError(null);
    setCurrentUser(user);
    setState((prev) => ({
      ...prev,
      activityLog: appendLog(
        prev,
        role === 'ADMIN' ? 'Admin' : 'Student',
        'User.login()',
        `Quick-signed in as ${user.name} (${role}).`
      ),
    }));
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.includes('@') || regPassword.length < 4) {
      setAuthError('Enter a valid name, email address, and password (min 4 characters).');
      return;
    }
    if (state.users.some((u) => u.email.toLowerCase() === regEmail.trim().toLowerCase())) {
      setAuthError('An account with that email already exists.');
      return;
    }

    const nextUserId = Math.max(0, ...state.users.map((u) => u.userId)) + 1;
    let created: AppUser;
    if (regRole === 'ADMIN') {
      const nextAdminId =
        Math.max(9000, ...state.users.filter((u): u is Admin => u.role === 'ADMIN').map((a) => a.adminId)) + 1;
      created = {
        userId: nextUserId,
        adminId: nextAdminId,
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        role: 'ADMIN',
        isActive: true,
      };
    } else {
      const nextStudentId =
        Math.max(202400, ...state.users.filter((u): u is Student => u.role === 'STUDENT').map((s) => s.studentId)) + 1;
      created = {
        userId: nextUserId,
        studentId: nextStudentId,
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        role: 'STUDENT',
        course: regCourse.trim() || 'BS Computer Science',
        yearLevel: regYear,
        enrolledSubjectIds: state.subjects.map((s) => s.subjectId),
        isActive: true,
      };
    }

    setState((prev) => ({
      ...prev,
      users: [...prev.users, created],
      activityLog: appendLog(
        prev,
        created.role === 'ADMIN' ? 'Admin' : 'Student',
        'User.register()',
        `Registered new ${created.role} account: ${created.name}.`
      ),
    }));
    setAuthError(null);
    setCurrentUser(created);
  };

  const handleLogout = () => {
    if (currentUser) {
      setState((prev) => ({
        ...prev,
        activityLog: appendLog(
          prev,
          currentUser.role === 'ADMIN' ? 'Admin' : 'Student',
          'User.logout()',
          `Signed out ${currentUser.name}.`
        ),
      }));
    }
    setCurrentUser(null);
    setActiveReminderPrompt(null);
  };

  // SystemController.monitorDeadline() simulation
  const runMonitorCycle = (customNow?: string) => {
    setState((prev) => {
      const nowStr = customNow ?? prev.simulatedNow;
      let logs = [...prev.activityLog];
      const updatedDeadlines = prev.deadlines.map((d) => ({ ...d }));
      const updatedReminders = prev.reminders.map((r) => ({ ...r }));
      const updatedTasks = prev.tasks.map((t) => {
        if (t.status === 'Completed') return t;
        const deadline = updatedDeadlines.find((d) => d.taskId === t.taskId);
        if (!deadline) return t;

        const dueIso = `${deadline.dueDate}T${deadline.dueTime}`;
        const reminder = updatedReminders.find((r) => r.deadlineId === deadline.deadlineId);

        if (reminder && !reminder.isSent && nowStr >= reminder.remindAt) {
          reminder.isSent = true;
          logs = [
            {
              id: `evt-${Date.now()}-${t.taskId}-rem`,
              timestamp: nowStr,
              actor: 'System',
              method: 'SystemController.sendReminder()',
              message: `Sent ${reminder.channel} reminder for "${t.title}".`,
              taskId: t.taskId,
              nodeId: 'send_reminder',
            },
            ...logs,
          ];
        }

        if (nowStr > dueIso && t.status !== 'Overdue') {
          deadline.status = 'Overdue';
          logs = [
            {
              id: `evt-${Date.now()}-${t.taskId}-ovd`,
              timestamp: nowStr,
              actor: 'System',
              method: 'SystemController.sendOverdueAlert()',
              message: `Deadline passed for "${t.title}". Marked Overdue.`,
              taskId: t.taskId,
              nodeId: 'mark_as_overdue',
            },
            ...logs,
          ];
          return { ...t, status: 'Overdue' as TaskStatus };
        }
        return t;
      });

      return {
        ...prev,
        simulatedNow: nowStr,
        tasks: updatedTasks,
        deadlines: updatedDeadlines,
        reminders: updatedReminders,
        activityLog: logs.slice(0, 25),
      };
    });
  };

  const advanceSimulatedTime = (hoursToAdd: number) => {
    const dt = new Date(state.simulatedNow);
    dt.setHours(dt.getHours() + hoursToAdd);
    const pad = (n: number) => String(n).padStart(2, '0');
    const nextIso = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(
      dt.getMinutes()
    )}`;
    runMonitorCycle(nextIso);
  };

  const openAddTaskModal = () => {
    setEditingTaskId(null);
    setFormTitle('');
    setFormDesc('');
    setFormSubjectId(state.subjects[0]?.subjectId ?? 101);
    setFormPriority('High');
    const baseDate = state.simulatedNow.slice(0, 10);
    setFormDueDate(baseDate);
    setFormDueTime('18:00');
    setFormRemindAt(`${baseDate}T12:00`);
    setFormChannel('Desktop Popup');
    setFormError(null);
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    const deadline = state.deadlines.find((d) => d.taskId === task.taskId);
    const reminder = deadline ? state.reminders.find((r) => r.deadlineId === deadline.deadlineId) : undefined;
    setEditingTaskId(task.taskId);
    setFormTitle(task.title);
    setFormDesc(task.description);
    setFormSubjectId(task.subjectId);
    setFormPriority(task.priority);
    setFormDueDate(deadline?.dueDate ?? '2026-12-15');
    setFormDueTime(deadline?.dueTime ?? '17:00');
    setFormRemindAt(reminder?.remindAt ?? `${deadline?.dueDate ?? '2026-12-15'}T09:00`);
    setFormChannel(reminder?.channel ?? 'Desktop Popup');
    setFormError(null);
    setTaskModalOpen(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || currentUser.role !== 'STUDENT') return;
    if (!formTitle.trim() || !formDueDate || !formDueTime) {
      setFormError('Task title, due date, and due time are required by System.validateAndSave().');
      return;
    }

    if (editingTaskId !== null) {
      setState((prev) => {
        const updatedTasks = prev.tasks.map((t) =>
          t.taskId === editingTaskId
            ? {
                ...t,
                title: formTitle.trim(),
                description: formDesc.trim(),
                subjectId: formSubjectId,
                priority: formPriority,
              }
            : t
        );
        const updatedDeadlines = prev.deadlines.map((d) =>
          d.taskId === editingTaskId
            ? {
                ...d,
                dueDate: formDueDate,
                dueTime: formDueTime,
                status: `${formDueDate}T${formDueTime}` > prev.simulatedNow ? ('Upcoming' as const) : ('Overdue' as const),
              }
            : d
        );
        const targetDeadline = updatedDeadlines.find((d) => d.taskId === editingTaskId);
        const updatedReminders = prev.reminders.map((r) =>
          targetDeadline && r.deadlineId === targetDeadline.deadlineId
            ? { ...r, remindAt: formRemindAt, channel: formChannel, isSent: false }
            : r
        );
        return {
          ...prev,
          tasks: updatedTasks,
          deadlines: updatedDeadlines,
          reminders: updatedReminders,
          activityLog: appendLog(
            prev,
            'Student',
            'Student.editTask()',
            `Updated task #${editingTaskId}: "${formTitle.trim()}".`,
            editingTaskId,
            'validate_and_save'
          ),
        };
      });
    } else {
      const nextTaskId = Math.max(0, ...state.tasks.map((t) => t.taskId)) + 1;
      const nextDeadlineId = Math.max(0, ...state.deadlines.map((d) => d.deadlineId)) + 1;
      const nextReminderId = Math.max(0, ...state.reminders.map((r) => r.reminderId)) + 1;

      const dueIso = `${formDueDate}T${formDueTime}`;
      const isAlreadyOverdue = state.simulatedNow > dueIso;

      const newTask: Task = {
        taskId: nextTaskId,
        studentId: currentUser.studentId,
        subjectId: formSubjectId,
        title: formTitle.trim(),
        description: formDesc.trim(),
        priority: formPriority,
        status: isAlreadyOverdue ? 'Overdue' : 'Pending',
        createdAt: state.simulatedNow.slice(0, 10),
      };
      const newDeadline: Deadline = {
        deadlineId: nextDeadlineId,
        taskId: nextTaskId,
        dueDate: formDueDate,
        dueTime: formDueTime,
        status: isAlreadyOverdue ? 'Overdue' : 'Upcoming',
      };
      const newReminder: Reminder = {
        reminderId: nextReminderId,
        studentId: currentUser.studentId,
        deadlineId: nextDeadlineId,
        remindAt: formRemindAt,
        channel: formChannel,
        isSent: state.simulatedNow >= formRemindAt,
      };

      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
        deadlines: [newDeadline, ...prev.deadlines],
        reminders: [newReminder, ...prev.reminders],
        activityLog: appendLog(
          prev,
          'System',
          'SystemController.validateAndSave()',
          `Saved "${newTask.title}" with deadline ${formDueDate} ${formDueTime} & ${formChannel} reminder.`,
          nextTaskId,
          'validate_and_save'
        ),
      }));
    }

    setTaskModalOpen(false);
  };

  const handleMarkComplete = (taskId: number) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.taskId === taskId ? { ...t, status: 'Completed' } : t)),
      deadlines: prev.deadlines.map((d) => (d.taskId === taskId ? { ...d, status: 'Met' } : d)),
      activityLog: appendLog(
        prev,
        'Student',
        'Task.markComplete()',
        `Marked task #${taskId} as Completed and saved status.`,
        taskId,
        'mark_as_complete'
      ),
    }));
    if (activeReminderPrompt?.task.taskId === taskId) {
      setActiveReminderPrompt(null);
    }
  };

  const handleExtendDeadline = (taskId: number) => {
    setState((prev) => {
      const updatedDeadlines = prev.deadlines.map((d) => {
        if (d.taskId !== taskId) return d;
        const dt = new Date(`${d.dueDate}T${d.dueTime}`);
        dt.setDate(dt.getDate() + 2);
        const pad = (n: number) => String(n).padStart(2, '0');
        const nextDate = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
        return {
          ...d,
          dueDate: nextDate,
          status: `${nextDate}T${d.dueTime}` > prev.simulatedNow ? ('Upcoming' as const) : ('Overdue' as const),
        };
      });
      return {
        ...prev,
        deadlines: updatedDeadlines,
        tasks: prev.tasks.map((t) => (t.taskId === taskId && t.status === 'Overdue' ? { ...t, status: 'Pending' } : t)),
        activityLog: appendLog(
          prev,
          'Student',
          'Deadline.extend(2)',
          `Extended deadline for task #${taskId} by +2 days.`,
          taskId
        ),
      };
    });
  };

  const handleDeleteTask = (taskId: number) => {
    setState((prev) => {
      const deadlineIds = prev.deadlines.filter((d) => d.taskId === taskId).map((d) => d.deadlineId);
      return {
        ...prev,
        tasks: prev.tasks.filter((t) => t.taskId !== taskId),
        deadlines: prev.deadlines.filter((d) => d.taskId !== taskId),
        reminders: prev.reminders.filter((r) => !deadlineIds.includes(r.deadlineId)),
        activityLog: appendLog(prev, 'Student', 'Student.deleteTask()', `Deleted task #${taskId}.`, taskId),
      };
    });
  };

  const handleViewReminderFlow = (task: Task) => {
    const deadline = state.deadlines.find((d) => d.taskId === task.taskId);
    const reminder = deadline ? state.reminders.find((r) => r.deadlineId === deadline.deadlineId) : undefined;
    if (!deadline || !reminder) return;
    setActiveReminderPrompt({ task, deadline, reminder });
  };

  const handleReminderNotDone = () => {
    if (!activeReminderPrompt) return;
    const { task, deadline, reminder } = activeReminderPrompt;
    const dueIso = `${deadline.dueDate}T${deadline.dueTime}`;
    const passed = state.simulatedNow > dueIso;

    if (passed) {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.taskId === task.taskId ? { ...t, status: 'Overdue' } : t)),
        deadlines: prev.deadlines.map((d) => (d.deadlineId === deadline.deadlineId ? { ...d, status: 'Overdue' } : d)),
        activityLog: appendLog(
          prev,
          'System',
          'SystemController.sendOverdueAlert()',
          `Deadline passed for "${task.title}". Overdue alert sent and status saved.`,
          task.taskId,
          'send_overdue_alert'
        ),
      }));
    } else {
      const dt = new Date(state.simulatedNow);
      dt.setMinutes(dt.getMinutes() + 30);
      const pad = (n: number) => String(n).padStart(2, '0');
      const nextRemind = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
        dt.getHours()
      )}:${pad(dt.getMinutes())}`;

      setState((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          r.reminderId === reminder.reminderId ? { ...r, remindAt: nextRemind, isSent: false } : r
        ),
        activityLog: appendLog(
          prev,
          'System',
          'Reminder.snooze(30)',
          `Deadline not passed. Waiting for next check (snoozed "${task.title}" +30m).`,
          task.taskId,
          'wait_for_next_check'
        ),
      }));
    }
    setActiveReminderPrompt(null);
  };

  // Student filtered tasks & progress
  const studentTasks = useMemo(() => {
    if (!currentUser || currentUser.role !== 'STUDENT') return [];
    return state.tasks.filter((t) => t.studentId === currentUser.studentId);
  }, [state.tasks, currentUser]);

  const filteredTasks = useMemo(() => {
    return studentTasks.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (subjectFilter !== 'All' && t.subjectId !== subjectFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const subj = state.subjects.find((s) => s.subjectId === t.subjectId);
        const matches =
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          (subj?.code.toLowerCase().includes(q) ?? false);
        if (!matches) return false;
      }
      return true;
    });
  }, [studentTasks, statusFilter, subjectFilter, searchQuery, state.subjects]);

  const studentStats = useMemo(() => {
    const total = studentTasks.length;
    const completed = studentTasks.filter((t) => t.status === 'Completed').length;
    const overdue = studentTasks.filter((t) => t.status === 'Overdue').length;
    const active = total - completed - overdue;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, overdue, active, progress };
  }, [studentTasks]);

  const activeAlerts = useMemo(() => {
    if (!currentUser || currentUser.role !== 'STUDENT') return [];
    return studentTasks.filter((t) => {
      if (t.status === 'Completed') return false;
      const d = state.deadlines.find((dl) => dl.taskId === t.taskId);
      const r = d ? state.reminders.find((rm) => rm.deadlineId === d.deadlineId) : undefined;
      return t.status === 'Overdue' || (r && r.isSent);
    });
  }, [studentTasks, state.deadlines, state.reminders, currentUser]);

  // Admin actions
  const handleToggleUserActive = (userId: number) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.userId === userId ? { ...u, isActive: !u.isActive } : u)),
      activityLog: appendLog(prev, 'Admin', 'Admin.manageUsers()', `Toggled active state for User #${userId}.`),
    }));
  };

  const handleRemoveUser = (userId: number) => {
    if (currentUser && currentUser.userId === userId) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.userId !== userId),
      activityLog: appendLog(prev, 'Admin', 'Admin.manageUsers()', `Removed User #${userId}.`),
    }));
  };

  const handleAdminCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminNewName.trim() || !adminNewEmail.includes('@')) return;
    const nextUserId = Math.max(0, ...state.users.map((u) => u.userId)) + 1;
    const created: AppUser =
      adminNewRole === 'ADMIN'
        ? {
            userId: nextUserId,
            adminId: 9000 + nextUserId,
            name: adminNewName.trim(),
            email: adminNewEmail.trim(),
            password: 'password123',
            role: 'ADMIN',
            isActive: true,
          }
        : {
            userId: nextUserId,
            studentId: 202400 + nextUserId,
            name: adminNewName.trim(),
            email: adminNewEmail.trim(),
            password: 'password123',
            role: 'STUDENT',
            course: adminNewCourse,
            yearLevel: adminNewYear,
            enrolledSubjectIds: state.subjects.map((s) => s.subjectId),
            isActive: true,
          };

    setState((prev) => ({
      ...prev,
      users: [...prev.users, created],
      activityLog: appendLog(prev, 'Admin', 'Admin.manageUsers()', `Added ${created.role} user: ${created.name}.`),
    }));
    setAdminNewName('');
    setAdminNewEmail('');
    setNewUserModal(false);
  };

  const handleDownloadCsvReport = () => {
    const header = 'TaskID,Title,StudentID,Subject,Priority,Status,DueDate,DueTime\n';
    const rows = state.tasks
      .map((t) => {
        const subj = state.subjects.find((s) => s.subjectId === t.subjectId);
        const dl = state.deadlines.find((d) => d.taskId === t.taskId);
        return `${t.taskId},"${t.title.replace(/"/g, '""')}",${t.studentId},"${subj?.code ?? ''}",${t.priority},${t.status},${dl?.dueDate ?? ''},${dl?.dueTime ?? ''}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' });
    triggerDownload(blob, 'student-tasks-report.csv');
    setState((prev) => ({
      ...prev,
      activityLog: appendLog(prev, 'Admin', 'Admin.generateReport()', 'Exported CSV task report.'),
    }));
  };

  const handleDownloadJsonBackup = () => {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    triggerDownload(blob, 'task-reminder-system-backup.json');
    setState((prev) => ({
      ...prev,
      activityLog: appendLog(prev, 'Admin', 'Admin.backupData()', 'Exported full JSON system backup.'),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Top Simulation Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5 rounded-lg">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div>
            <span className="text-slate-500 dark:text-slate-400 mr-2">System Clock:</span>
            <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
              {state.simulatedNow.replace('T', ' ')}
            </span>
          </div>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => advanceSimulatedTime(6)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              +6 Hours
            </button>
            <button
              type="button"
              onClick={() => advanceSimulatedTime(24)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              +1 Day
            </button>
            <button
              type="button"
              onClick={() => runMonitorCycle()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Clock className="w-3.5 h-3.5" />
              Monitor Deadlines
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentUser && (
            <button
              type="button"
              onClick={() => handleQuickLogin(currentUser.role === 'STUDENT' ? 'ADMIN' : 'STUDENT')}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Switch to {currentUser.role === 'STUDENT' ? 'Admin' : 'Student'}
            </button>
          )}
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
        </div>
      </div>

      {/* Simulated Java Swing JFrame Window */}
      <div className="border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-[#15171A] shadow-sm">
        {/* Desktop Window Titlebar */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-100 dark:bg-[#1E2228] border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
            </div>
            <span className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate">
              {currentUser
                ? currentUser.role === 'ADMIN'
                  ? `AdminDashboardFrame.java — ${currentUser.name}`
                  : `StudentDashboardFrame.java — ${currentUser.name}`
                : 'LoginFrame.java — Student Task & Deadline Reminder System'}
            </span>
          </div>

          {currentUser && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          )}
        </div>

        {/* Window Content */}
        {!currentUser ? (
          /* LOGIN / REGISTER JFRAME */
          <div className="p-8 md:p-12 max-w-2xl mx-auto">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
                Student Task &amp; Deadline Reminder System
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Sign in with an existing Student or Admin account, or register a new profile.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-fit mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError(null);
                }}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  authTab === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setAuthError(null);
                }}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  authTab === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Register Account
              </button>
            </div>

            {authError && (
              <div className="mb-5 px-4 py-3 rounded-md border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
                {authError}
              </div>
            )}

            {authTab === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickLogin('STUDENT')}
                      className="px-3.5 py-2 text-sm font-medium rounded-md border border-emerald-700/30 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 transition-colors whitespace-nowrap shrink-0"
                    >
                      Demo Student
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickLogin('ADMIN')}
                      className="px-3.5 py-2 text-sm font-medium rounded-md border border-indigo-700/30 dark:border-indigo-700/60 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 transition-colors whitespace-nowrap shrink-0"
                    >
                      Demo Admin
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign In
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
                  Student: alex.rivera@university.edu / password123 · Admin: elena.vance@university.edu / admin123
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Jordan Santos"
                      className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Role
                    </label>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as 'STUDENT' | 'ADMIN')}
                      className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="STUDENT">Student</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="jordan@university.edu"
                      className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 4 characters"
                      className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      required
                    />
                  </div>
                </div>

                {regRole === 'STUDENT' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Course
                      </label>
                      <input
                        type="text"
                        value={regCourse}
                        onChange={(e) => setRegCourse(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Year Level
                      </label>
                      <select
                        value={regYear}
                        onChange={(e) => setRegYear(Number(e.target.value))}
                        className="w-full px-3.5 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {[1, 2, 3, 4, 5].map((y) => (
                          <option key={y} value={y}>
                            Year {y}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    Register &amp; Open GUI
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : currentUser.role === 'STUDENT' ? (
          /* STUDENT DASHBOARD JFRAME */
          <div className="p-6 space-y-6">
            {/* Student Header & Progress Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {currentUser.name}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  Student #{currentUser.studentId} · {currentUser.course} · Year {currentUser.yearLevel}
                </p>
              </div>
              <button
                type="button"
                onClick={openAddTaskModal}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add Task
              </button>
            </div>

            {/* 4-Column KPI Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="text-xs text-slate-500 dark:text-slate-400">Total Tasks</div>
                <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  {studentStats.total}
                </div>
              </div>
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="text-xs text-slate-500 dark:text-slate-400">Completion Progress</div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {studentStats.progress}%
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {studentStats.completed}/{studentStats.total} done
                  </span>
                </div>
              </div>
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="text-xs text-slate-500 dark:text-slate-400">Active / Pending</div>
                <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                  {studentStats.active}
                </div>
              </div>
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="text-xs text-slate-500 dark:text-slate-400">Overdue Alerts</div>
                <div className="text-2xl font-semibold text-red-600 dark:text-red-400 mt-1 tabular-nums">
                  {studentStats.overdue}
                </div>
              </div>
            </div>

            {/* Active Reminders / Activity Diagram Decision Strip */}
            {activeAlerts.length > 0 && (
              <div className="border border-amber-300 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/20 rounded-lg p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-sm font-medium text-amber-900 dark:text-amber-200">
                    <Bell className="w-4 h-4 shrink-0" />
                    <span>
                      {activeAlerts.length} task reminder{activeAlerts.length > 1 ? 's' : ''} ready for review
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {activeAlerts.slice(0, 3).map((t) => (
                      <button
                        key={t.taskId}
                        type="button"
                        onClick={() => handleViewReminderFlow(t)}
                        className="px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/50 transition-colors whitespace-nowrap"
                      >
                        View Reminder: {t.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Search & Filter Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks or subject code..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={subjectFilter}
                  onChange={(e) =>
                    setSubjectFilter(e.target.value === 'All' ? 'All' : Number(e.target.value))
                  }
                  className="px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                >
                  <option value="All">All Subjects</option>
                  {state.subjects.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.code} · {s.name}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
                  {(['All', 'Pending', 'In Progress', 'Completed', 'Overdue'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        statusFilter === status
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Task Table (JTable Simulation) */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3 font-medium">ID</th>
                    <th className="py-2.5 px-3 font-medium">Task &amp; Subject</th>
                    <th className="py-2.5 px-3 font-medium">Priority</th>
                    <th className="py-2.5 px-3 font-medium">Due Date</th>
                    <th className="py-2.5 px-3 font-medium">Reminder</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        <p className="mb-3">No tasks match the current filter.</p>
                        <button
                          type="button"
                          onClick={openAddTaskModal}
                          className="px-4 py-2 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
                        >
                          Add First Task
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task) => {
                      const subj = state.subjects.find((s) => s.subjectId === task.subjectId);
                      const deadline = state.deadlines.find((d) => d.taskId === task.taskId);
                      const reminder = deadline
                        ? state.reminders.find((r) => r.deadlineId === deadline.deadlineId)
                        : undefined;

                      return (
                        <tr
                          key={task.taskId}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 px-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            #{task.taskId}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-slate-900 dark:text-slate-100">{task.title}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {subj ? `${subj.code} · ${subj.name}` : 'General'}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                            {task.priority}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                            {deadline ? `${deadline.dueDate} ${deadline.dueTime}` : '-'}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                            {reminder ? (
                              <span>
                                {reminder.channel} · {reminder.isSent ? 'Sent' : reminder.remindAt.replace('T', ' ')}
                              </span>
                            ) : (
                              'None'
                            )}
                          </td>
                          <td className="py-3 px-3 text-xs font-semibold whitespace-nowrap">
                            {task.status === 'Completed' && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                <Check className="w-3.5 h-3.5" />
                                Completed
                              </span>
                            )}
                            {task.status === 'Overdue' && (
                              <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Overdue
                              </span>
                            )}
                            {(task.status === 'Pending' || task.status === 'In Progress') && (
                              <span className="text-amber-700 dark:text-amber-400">{task.status}</span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              {task.status !== 'Completed' && (
                                <button
                                  type="button"
                                  title="Mark as Complete"
                                  onClick={() => handleMarkComplete(task.taskId)}
                                  className="p-1.5 rounded hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 transition-colors"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              )}
                              {task.status === 'Overdue' && (
                                <button
                                  type="button"
                                  title="Extend Deadline +2 Days"
                                  onClick={() => handleExtendDeadline(task.taskId)}
                                  className="px-2 py-1 text-xs font-medium rounded border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 whitespace-nowrap"
                                >
                                  +2d
                                </button>
                              )}
                              <button
                                type="button"
                                title="Edit Task"
                                onClick={() => openEditTaskModal(task)}
                                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Delete Task"
                                onClick={() => handleDeleteTask(task.taskId)}
                                className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ADMIN CONSOLE JFRAME */
          <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Admin Console · {currentUser.name}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  Admin #{currentUser.adminId} · Manage Users, Generate Reports, Back Up Data
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
                {(['users', 'reports', 'backup'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setAdminTab(tab)}
                    className={`px-3 py-1.5 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap ${
                      adminTab === tab
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab === 'users' ? 'Manage Users' : tab === 'reports' ? 'Generate Reports' : 'Back Up Data'}
                  </button>
                ))}
              </div>
            </div>

            {adminTab === 'users' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Manage Student and Admin user accounts (`Admin.manageUsers()`).
                  </p>
                  <button
                    type="button"
                    onClick={() => setNewUserModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Add User
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                        <th className="py-2.5 px-3 font-medium">User ID</th>
                        <th className="py-2.5 px-3 font-medium">Name</th>
                        <th className="py-2.5 px-3 font-medium">Email</th>
                        <th className="py-2.5 px-3 font-medium">Role &amp; Profile</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-3 font-medium text-right">Manage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {state.users.map((u) => (
                        <tr key={u.userId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-3 font-mono text-xs text-slate-500 tabular-nums">#{u.userId}</td>
                          <td className="py-3 px-3 font-medium text-slate-900 dark:text-slate-100">{u.name}</td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-400">{u.email}</td>
                          <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                            {u.role === 'ADMIN' ? `Admin #${u.adminId}` : `Student · ${u.course} Y${u.yearLevel}`}
                          </td>
                          <td className="py-3 px-3 text-xs font-medium">
                            <span className={u.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'}>
                              {u.isActive ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => handleToggleUserActive(u.userId)}
                              className="px-2.5 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {u.isActive ? 'Disable' : 'Activate'}
                            </button>
                            {u.userId !== currentUser.userId && (
                              <button
                                type="button"
                                onClick={() => handleRemoveUser(u.userId)}
                                className="px-2.5 py-1 text-xs font-medium rounded border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                              >
                                Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {adminTab === 'reports' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    System-wide task completion &amp; overdue summary (`Admin.generateReport()`).
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadCsvReport}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV Report
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Registered Users</div>
                    <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                      {state.users.length}
                    </div>
                  </div>
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">All Tasks Tracked</div>
                    <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                      {state.tasks.length}
                    </div>
                  </div>
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                    <div className="text-xs text-slate-500 dark:text-slate-400">System Overdue Rate</div>
                    <div className="text-2xl font-semibold text-red-600 dark:text-red-400 mt-1 tabular-nums">
                      {state.tasks.length === 0
                        ? '0%'
                        : `${Math.round(
                            (state.tasks.filter((t) => t.status === 'Overdue').length / state.tasks.length) * 100
                          )}%`}
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                    Tasks Breakdown by Subject
                  </h3>
                  <div className="space-y-3">
                    {state.subjects.map((s) => {
                      const subjTasks = state.tasks.filter((t) => t.subjectId === s.subjectId);
                      const completed = subjTasks.filter((t) => t.status === 'Completed').length;
                      const pct = subjTasks.length === 0 ? 0 : Math.round((completed / subjTasks.length) * 100);
                      return (
                        <div key={s.subjectId} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {s.code} · {s.name}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                              {completed}/{subjTasks.length} completed ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {adminTab === 'backup' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Snapshot all users, subjects, tasks, deadlines, and reminders (`Admin.backupData()`).
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadJsonBackup}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download JSON Backup
                  </button>
                </div>
                <pre className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-mono text-slate-800 dark:text-slate-200 overflow-x-auto max-h-80">
                  {JSON.stringify(
                    {
                      exportedAt: state.simulatedNow,
                      exportedByAdminId: currentUser.adminId,
                      counts: {
                        users: state.users.length,
                        subjects: state.subjects.length,
                        tasks: state.tasks.length,
                        deadlines: state.deadlines.length,
                        reminders: state.reminders.length,
                      },
                      tasks: state.tasks,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Method Execution History */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recent Method &amp; Activity Log
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.activityLog.length} recorded events
          </span>
        </div>
        <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
          {state.activityLog.map((evt) => (
            <div
              key={evt.id}
              className="flex flex-wrap items-baseline justify-between gap-2 text-xs py-1.5 border-b border-slate-100 dark:border-slate-800/70 last:border-0"
            >
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-mono text-indigo-600 dark:text-indigo-400 shrink-0">{evt.method}</span>
                <span className="text-slate-700 dark:text-slate-300 truncate">{evt.message}</span>
              </div>
              <span className="font-mono text-slate-400 tabular-nums shrink-0">
                {evt.actor} · {evt.timestamp.replace('T', ' ')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Add / Edit Task Modal (Student + System Validate & Save) */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {editingTaskId !== null ? 'Edit Task & Deadline' : 'Add Task, Deadline & Reminder'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
              Follows Activity Diagram: Add task details → Set due date → Set reminder → Validate and save.
            </p>

            {formError && (
              <div className="mb-4 px-3 py-2 rounded text-xs bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveTask} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Complete Java Swing Lab Report"
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Task requirements or submission notes"
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Subject
                  </label>
                  <select
                    value={formSubjectId}
                    onChange={(e) => setFormSubjectId(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {state.subjects.map((s) => (
                      <option key={s.subjectId} value={s.subjectId}>
                        {s.code} · {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Due Date (Deadline)
                  </label>
                  <input
                    type="date"
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Due Time
                  </label>
                  <input
                    type="time"
                    value={formDueTime}
                    onChange={(e) => setFormDueTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Remind At
                  </label>
                  <input
                    type="datetime-local"
                    value={formRemindAt}
                    onChange={(e) => setFormRemindAt(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Reminder Channel
                  </label>
                  <select
                    value={formChannel}
                    onChange={(e) => setFormChannel(e.target.value as ReminderChannel)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Desktop Popup">Desktop Popup</option>
                    <option value="Email">Email</option>
                    <option value="SMS">SMS</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Validate and Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activity Diagram Reminder Decision Modal ("View reminder -> Done?") */}
      {activeReminderPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <Bell className="w-5 h-5" />
              <h3 className="text-base font-semibold">View Reminder · Decision: Done?</h3>
            </div>
            <div className="text-sm text-slate-700 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {activeReminderPrompt.task.title}
              </p>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Due: {activeReminderPrompt.deadline.dueDate} {activeReminderPrompt.deadline.dueTime} · Channel:{' '}
                {activeReminderPrompt.reminder.channel}
              </p>
              <p className="pt-2">
                Have you completed this task? Selecting <strong>No</strong> checks whether the deadline has passed.
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveReminderPrompt(null)}
                className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleReminderNotDone}
                className="px-3.5 py-2 text-xs font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700"
              >
                No (Check Deadline)
              </button>
              <button
                type="button"
                onClick={() => handleMarkComplete(activeReminderPrompt.task.taskId)}
                className="px-3.5 py-2 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800"
              >
                Yes (Mark Complete)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Add User Modal */}
      {newUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Add New User</h3>
            </div>
            <form onSubmit={handleAdminCreateUser} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
                <input
                  type="text"
                  value={adminNewName}
                  onChange={(e) => setAdminNewName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  value={adminNewEmail}
                  onChange={(e) => setAdminNewEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Role</label>
                  <select
                    value={adminNewRole}
                    onChange={(e) => setAdminNewRole(e.target.value as 'STUDENT' | 'ADMIN')}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="STUDENT">Student</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                {adminNewRole === 'STUDENT' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Year</label>
                    <select
                      value={adminNewYear}
                      onChange={(e) => setAdminNewYear(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {[1, 2, 3, 4, 5].map((y) => (
                        <option key={y} value={y}>
                          Year {y}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              {adminNewRole === 'STUDENT' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Course</label>
                  <input
                    type="text"
                    value={adminNewCourse}
                    onChange={(e) => setAdminNewCourse(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setNewUserModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
