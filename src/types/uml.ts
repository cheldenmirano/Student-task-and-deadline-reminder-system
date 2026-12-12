export type UserRole = 'STUDENT' | 'ADMIN';

export interface User {
  userId: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive: boolean;
}

export interface Admin extends User {
  role: 'ADMIN';
  adminId: number;
}

export interface Student extends User {
  role: 'STUDENT';
  studentId: number;
  course: string;
  yearLevel: number;
  enrolledSubjectIds: number[];
}

export type AppUser = Admin | Student;

export interface Subject {
  subjectId: number;
  code: string;
  name: string;
}

export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed' | 'Overdue';

export interface Task {
  taskId: number;
  studentId: number;
  subjectId: number;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string; // YYYY-MM-DD
}

export type DeadlineStatus = 'Upcoming' | 'Due Soon' | 'Overdue' | 'Met';

export interface Deadline {
  deadlineId: number;
  taskId: number;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  status: DeadlineStatus;
}

export type ReminderChannel = 'Desktop Popup' | 'Email' | 'SMS';

export interface Reminder {
  reminderId: number;
  studentId: number;
  deadlineId: number;
  remindAt: string; // YYYY-MM-DDTHH:mm
  channel: ReminderChannel;
  isSent: boolean;
}

export type ActivityNodeId =
  | 'start'
  | 'add_task_details'
  | 'set_due_date'
  | 'set_reminder'
  | 'validate_and_save'
  | 'monitor_deadline'
  | 'send_reminder'
  | 'view_reminder'
  | 'decision_done'
  | 'mark_as_complete'
  | 'decision_deadline_passed'
  | 'wait_for_next_check'
  | 'send_overdue_alert'
  | 'mark_as_overdue'
  | 'save_task_status'
  | 'end';

export interface ActivityEvent {
  id: string;
  timestamp: string;
  actor: 'Student' | 'System' | 'Admin';
  method: string;
  message: string;
  taskId?: number;
  nodeId?: ActivityNodeId;
}

export interface SystemState {
  users: AppUser[];
  subjects: Subject[];
  tasks: Task[];
  deadlines: Deadline[];
  reminders: Reminder[];
  simulatedNow: string; // YYYY-MM-DDTHH:mm
  activityLog: ActivityEvent[];
}
