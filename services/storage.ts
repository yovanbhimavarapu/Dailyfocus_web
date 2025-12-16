import { TasksByDate, Theme, Task } from '../types';
import { STORAGE_KEYS } from '../constants';

export const loadTasks = (): TasksByDate => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.DATA);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Failed to load tasks:', error);
    return {};
  }
};

export const saveTasks = (tasks: TasksByDate): void => {
  try {
    localStorage.setItem(STORAGE_KEYS.DATA, JSON.stringify(tasks));
  } catch (error) {
    console.error('Failed to save tasks:', error);
  }
};

export const loadTheme = (): Theme => {
  const theme = localStorage.getItem(STORAGE_KEYS.THEME);
  return (theme === Theme.DARK || theme === Theme.LIGHT) ? theme : Theme.LIGHT;
};

export const saveTheme = (theme: Theme): void => {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
};

export const searchTasks = (tasks: TasksByDate, query: string): { date: string, task: Task }[] => {
  if (!query.trim()) return [];
  const lowerQuery = query.toLowerCase();
  const results: { date: string, task: Task }[] = [];

  Object.entries(tasks).forEach(([date, dayTasks]) => {
    dayTasks.forEach(task => {
      if (task.text.toLowerCase().includes(lowerQuery)) {
        results.push({ date, task });
      }
    });
  });

  // Sort by date descending
  return results.sort((a, b) => b.date.localeCompare(a.date));
};