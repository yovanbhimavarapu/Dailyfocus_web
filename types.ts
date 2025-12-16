export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark',
}

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  priority: Priority;
  color: string;
  createdAt: number;
}

export type TasksByDate = Record<string, Task[]>;

export interface UndoAction {
  type: 'DELETE' | 'TOGGLE' | 'ADD';
  task: Task;
  dateKey: string;
}

export interface SearchResult {
  date: string;
  task: Task;
}