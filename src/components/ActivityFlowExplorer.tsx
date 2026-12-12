import React, { useState } from 'react';
import { ArrowDown, ArrowRight, RotateCcw } from 'lucide-react';
import { ActivityNodeId } from '../types/uml';

interface FlowStepInfo {
  id: ActivityNodeId;
  swimlane: 'Student' | 'System';
  label: string;
  javaMethod: string;
  file: string;
  explanation: string;
}

const FLOW_NODES: Record<ActivityNodeId, FlowStepInfo> = {
  start: {
    id: 'start',
    swimlane: 'Student',
    label: 'Start',
    javaMethod: 'StudentDashboardFrame.openTaskDialog(null)',
    file: 'src/gui/StudentDashboardFrame.java',
    explanation: 'Student clicks "+ Add Task" in the Swing GUI.',
  },
  add_task_details: {
    id: 'add_task_details',
    swimlane: 'Student',
    label: 'Add task details',
    javaMethod: 'new Task(id, title, description, priority, subject, student)',
    file: 'src/model/Task.java',
    explanation: 'Student enters Title, Description, Subject, and Priority in the task dialog.',
  },
  set_due_date: {
    id: 'set_due_date',
    swimlane: 'Student',
    label: 'Set due date',
    javaMethod: 'new Deadline(id, dueDate, dueTime)',
    file: 'src/model/Deadline.java',
    explanation: 'Includes <<include>> Set deadline use case with LocalDate and LocalTime.',
  },
  set_reminder: {
    id: 'set_reminder',
    swimlane: 'Student',
    label: 'Set reminder',
    javaMethod: 'new Reminder(id, remindAt, channel, task)',
    file: 'src/model/Reminder.java',
    explanation: 'Student selects reminder timestamp and notification channel (Desktop Popup, Email, SMS).',
  },
  validate_and_save: {
    id: 'validate_and_save',
    swimlane: 'System',
    label: 'Validate and save',
    javaMethod: 'SystemController.validateAndSave(...)',
    file: 'src/service/SystemController.java',
    explanation: 'System validates required fields, links Task -> Deadline -> Reminder, and stores them.',
  },
  monitor_deadline: {
    id: 'monitor_deadline',
    swimlane: 'System',
    label: 'Monitor deadline',
    javaMethod: 'SystemController.monitorDeadline()',
    file: 'src/service/SystemController.java',
    explanation: 'Swing Timer checks pending tasks every 15s (or manually via Check Reminders).',
  },
  send_reminder: {
    id: 'send_reminder',
    swimlane: 'System',
    label: 'Send reminder',
    javaMethod: 'SystemController.sendReminder(reminder, task)',
    file: 'src/service/SystemController.java',
    explanation: 'Calls reminder.send() when current time reaches remindAt.',
  },
  view_reminder: {
    id: 'view_reminder',
    swimlane: 'Student',
    label: 'View reminder',
    javaMethod: 'StudentDashboardFrame.triggerReminderDecisionFlow()',
    file: 'src/gui/StudentDashboardFrame.java',
    explanation: 'Student sees the reminder prompt in the GUI and evaluates completion.',
  },
  decision_done: {
    id: 'decision_done',
    swimlane: 'Student',
    label: 'Done?',
    javaMethod: 'JOptionPane.showConfirmDialog(...)',
    file: 'src/gui/StudentDashboardFrame.java',
    explanation: 'Decision diamond: choose Yes if finished, or No to check the deadline.',
  },
  mark_as_complete: {
    id: 'mark_as_complete',
    swimlane: 'Student',
    label: 'Mark as complete',
    javaMethod: 'Task.markComplete()',
    file: 'src/model/Task.java',
    explanation: 'Sets task status to "Completed" and deadline status to "Met".',
  },
  decision_deadline_passed: {
    id: 'decision_deadline_passed',
    swimlane: 'System',
    label: 'Deadline passed?',
    javaMethod: 'Deadline.isOverdue()',
    file: 'src/model/Deadline.java',
    explanation: 'Compares LocalDateTime.now() against dueDate + dueTime.',
  },
  wait_for_next_check: {
    id: 'wait_for_next_check',
    swimlane: 'System',
    label: 'Wait for next check',
    javaMethod: 'Reminder.snooze(30) -> Timer loop',
    file: 'src/model/Reminder.java',
    explanation: 'Deadline has not passed yet; snoozes reminder and returns to Monitor deadline.',
  },
  send_overdue_alert: {
    id: 'send_overdue_alert',
    swimlane: 'System',
    label: 'Send overdue alert',
    javaMethod: 'SystemController.sendOverdueAlert(task, deadline)',
    file: 'src/service/SystemController.java',
    explanation: 'Triggers overdue notification (<<extend>> Send overdue alert use case).',
  },
  mark_as_overdue: {
    id: 'mark_as_overdue',
    swimlane: 'System',
    label: 'Mark as overdue',
    javaMethod: 'deadline.setStatus("Overdue")',
    file: 'src/model/Deadline.java',
    explanation: 'Flags both Deadline and Task as Overdue.',
  },
  save_task_status: {
    id: 'save_task_status',
    swimlane: 'System',
    label: 'Save task status',
    javaMethod: 'SystemController.saveTaskStatus(task, status)',
    file: 'src/service/SystemController.java',
    explanation: 'Persists final status ("Completed" or "Overdue") and refreshes the Swing JTable.',
  },
  end: {
    id: 'end',
    swimlane: 'System',
    label: 'End',
    javaMethod: 'SwingUtilities.invokeLater(refreshTable)',
    file: 'src/gui/StudentDashboardFrame.java',
    explanation: 'Workflow cycle finishes with updated UI and progress bar.',
  },
};

export const ActivityFlowExplorer: React.FC = () => {
  const [activeNode, setActiveNode] = useState<ActivityNodeId>('add_task_details');
  const [branchHistory, setBranchHistory] = useState<string[]>([
    'Started workflow at Student: Add task details',
  ]);

  const info = FLOW_NODES[activeNode];

  const selectNode = (id: ActivityNodeId, note?: string) => {
    setActiveNode(id);
    const node = FLOW_NODES[id];
    setBranchHistory((prev) => [
      `${node.swimlane} · ${node.label}${note ? ` (${note})` : ''}`,
      ...prev.slice(0, 9),
    ]);
  };

  const nodeButtonClass = (id: ActivityNodeId, tone: 'emerald' | 'indigo' | 'amber') => {
    const isActive = activeNode === id;
    const base =
      'w-full px-3.5 py-2.5 rounded-lg text-xs font-medium text-left transition-all border cursor-pointer';
    if (tone === 'emerald') {
      return `${base} ${
        isActive
          ? 'bg-emerald-700 text-white border-emerald-500 ring-2 ring-emerald-500/40'
          : 'bg-emerald-950/80 text-emerald-100 border-emerald-800 hover:bg-emerald-900'
      }`;
    }
    if (tone === 'amber') {
      return `${base} ${
        isActive
          ? 'bg-amber-700 text-white border-amber-500 ring-2 ring-amber-500/40'
          : 'bg-amber-950/80 text-amber-100 border-amber-800 hover:bg-amber-900'
      }`;
    }
    return `${base} ${
      isActive
        ? 'bg-indigo-600 text-white border-indigo-400 ring-2 ring-indigo-500/40'
        : 'bg-indigo-950/80 text-indigo-100 border-indigo-800 hover:bg-indigo-900'
    }`;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Interactive Swimlane Diagram */}
      <div className="lg:col-span-8 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-[#15171A] text-slate-100">
        {/* Swimlane Headers */}
        <div className="grid grid-cols-12 border-b border-slate-800 text-xs font-semibold">
          <div className="col-span-4 py-3 px-4 text-center border-r border-slate-800 text-emerald-300">
            Student
          </div>
          <div className="col-span-8 py-3 px-4 text-center text-indigo-300">System</div>
        </div>

        {/* Swimlane Body */}
        <div className="grid grid-cols-12 p-5 gap-4">
          {/* STUDENT SWIMLANE */}
          <div className="col-span-4 border-r border-slate-800 pr-4 space-y-2.5 flex flex-col items-center">
            <button
              type="button"
              onClick={() => selectNode('start')}
              className="w-6 h-6 rounded-full bg-slate-500 hover:bg-slate-400 border-2 border-slate-300 transition-colors"
              title="Start"
            />
            <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
            <button
              type="button"
              onClick={() => selectNode('add_task_details')}
              className={nodeButtonClass('add_task_details', 'emerald')}
            >
              Add task details
            </button>
            <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
            <button
              type="button"
              onClick={() => selectNode('set_due_date')}
              className={nodeButtonClass('set_due_date', 'emerald')}
            >
              Set due date
            </button>
            <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
            <div className="w-full flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectNode('set_reminder')}
                className={nodeButtonClass('set_reminder', 'emerald')}
              >
                Set reminder
              </button>
              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
            </div>

            <div className="h-14" />

            <button
              type="button"
              onClick={() => selectNode('view_reminder')}
              className={nodeButtonClass('view_reminder', 'emerald')}
            >
              View reminder
            </button>
            <ArrowDown className="w-3.5 h-3.5 text-slate-500" />

            <button
              type="button"
              onClick={() => selectNode('decision_done')}
              className={nodeButtonClass('decision_done', 'amber')}
            >
              Decision: Done?
            </button>

            <div className="w-full flex items-center justify-between text-[11px] text-slate-400 px-1">
              <span>Yes ↓</span>
              <span>No →</span>
            </div>

            <button
              type="button"
              onClick={() => selectNode('mark_as_complete', 'Done = Yes')}
              className={nodeButtonClass('mark_as_complete', 'emerald')}
            >
              Mark as complete
            </button>
          </div>

          {/* SYSTEM SWIMLANE */}
          <div className="col-span-8 pl-2 space-y-2.5 flex flex-col">
            <div className="h-28 hidden sm:block" />

            <div className="grid grid-cols-2 gap-3 items-center">
              <button
                type="button"
                onClick={() => selectNode('validate_and_save')}
                className={nodeButtonClass('validate_and_save', 'indigo')}
              >
                Validate and save
              </button>
              <div />
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div className="flex flex-col items-center space-y-2">
                <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
                <button
                  type="button"
                  onClick={() => selectNode('monitor_deadline')}
                  className={nodeButtonClass('monitor_deadline', 'indigo')}
                >
                  Monitor deadline
                </button>
                <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
                <button
                  type="button"
                  onClick={() => selectNode('send_reminder')}
                  className={nodeButtonClass('send_reminder', 'indigo')}
                >
                  ← Send reminder
                </button>
              </div>

              <div className="flex flex-col items-center space-y-2">
                <span className="text-[11px] text-slate-400">← Loop back</span>
                <button
                  type="button"
                  onClick={() => selectNode('wait_for_next_check', 'Deadline passed = No')}
                  className={nodeButtonClass('wait_for_next_check', 'indigo')}
                >
                  Wait for next check
                </button>
                <span className="text-[11px] text-slate-400">↑ If No</span>
              </div>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-3 items-center">
              <button
                type="button"
                onClick={() => selectNode('decision_deadline_passed', 'Done = No')}
                className={nodeButtonClass('decision_deadline_passed', 'amber')}
              >
                Decision: Deadline passed?
              </button>
              <div className="text-[11px] text-slate-400">No → Wait for next check</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center space-y-2">
                <span className="text-[11px] text-slate-400">Yes ↓</span>
                <button
                  type="button"
                  onClick={() => selectNode('send_overdue_alert', 'Deadline passed = Yes')}
                  className={nodeButtonClass('send_overdue_alert', 'indigo')}
                >
                  Send overdue alert
                </button>
                <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
                <button
                  type="button"
                  onClick={() => selectNode('mark_as_overdue')}
                  className={nodeButtonClass('mark_as_overdue', 'indigo')}
                >
                  Mark as overdue
                </button>
                <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
                <button
                  type="button"
                  onClick={() => selectNode('save_task_status')}
                  className={nodeButtonClass('save_task_status', 'indigo')}
                >
                  Save task status
                </button>
                <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
                <button
                  type="button"
                  onClick={() => selectNode('end')}
                  className="w-7 h-7 rounded-full border-2 border-slate-400 flex items-center justify-center hover:border-white transition-colors"
                  title="End"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-slate-400" />
                </button>
              </div>
              <div />
            </div>
          </div>
        </div>
      </div>

      {/* Right Node Inspector & Step Controls */}
      <div className="lg:col-span-4 space-y-4">
        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              {info.swimlane} Swimlane
            </span>
            <button
              type="button"
              onClick={() => selectNode('add_task_details', 'Reset')}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{info.label}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{info.explanation}</p>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Java Method Execution</span>
              <code className="block p-2 rounded bg-slate-100 dark:bg-slate-950 font-mono text-slate-900 dark:text-emerald-300 break-all">
                {info.javaMethod}
              </code>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Source File</span>
              <code className="font-mono text-slate-700 dark:text-slate-300">{info.file}</code>
            </div>
          </div>

          {/* Quick Branch Walkthrough Buttons */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Test Activity Decision Branches
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => selectNode('mark_as_complete', 'Branch: Done = Yes')}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-700 text-white hover:bg-emerald-800"
              >
                Done? Yes
              </button>
              <button
                type="button"
                onClick={() => selectNode('wait_for_next_check', 'Branch: Done = No -> Passed = No')}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-amber-700 text-white hover:bg-amber-800"
              >
                Not Done · Not Passed
              </button>
              <button
                type="button"
                onClick={() => selectNode('send_overdue_alert', 'Branch: Done = No -> Passed = Yes')}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-red-700 text-white hover:bg-red-800"
              >
                Not Done · Overdue
              </button>
            </div>
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4">
          <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Trace History
          </h4>
          <ul className="space-y-1.5 text-xs font-mono text-slate-600 dark:text-slate-400">
            {branchHistory.map((item, i) => (
              <li key={i} className="truncate">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
