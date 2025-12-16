import React, { useMemo } from 'react';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  isToday, 
  addMonths, 
  subMonths 
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import { TasksByDate } from '../types';

interface CalendarProps {
  currentDate: Date;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  tasksByDate: TasksByDate;
}

export const Calendar: React.FC<CalendarProps> = ({ 
  currentDate, 
  selectedDate, 
  onSelectDate, 
  tasksByDate 
}) => {
  // We use local state to track which month is currently viewed in the calendar,
  // independent of the selectedDate (which might be in a different month).
  const [viewDate, setViewDate] = React.useState(currentDate);

  // Sync view date if selected date changes drastically (optional UX choice)
  // For now, we keep them independent to allow browsing.

  const days = useMemo(() => {
    const monthStart = startOfMonth(viewDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [viewDate]);

  const hasTasks = (day: Date) => {
    const key = format(day, 'yyyy-MM-dd');
    const tasks = tasksByDate[key];
    return tasks && tasks.length > 0;
  };

  const getDayStatus = (day: Date) => {
    const key = format(day, 'yyyy-MM-dd');
    const tasks = tasksByDate[key] || [];
    if (tasks.length === 0) return 'empty';
    const allComplete = tasks.every(t => t.completed);
    return allComplete ? 'complete' : 'incomplete';
  };

  return (
    <div className="w-full p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-slate-900 dark:text-slate-100">
          {format(viewDate, 'MMMM yyyy')}
        </h2>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => setViewDate(subMonths(viewDate, 1))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setViewDate(addMonths(viewDate, 1))}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => (
          <div key={day} className="text-center text-xs text-slate-400 font-medium">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const isSelected = isSameDay(day, selectedDate);
          const isCurrentMonth = isSameMonth(day, viewDate);
          const isTodayDate = isToday(day);
          const status = getDayStatus(day);

          return (
            <button
              key={day.toISOString()}
              onClick={() => onSelectDate(day)}
              className={`
                h-8 w-8 mx-auto flex items-center justify-center rounded-full text-xs relative transition-all
                ${!isCurrentMonth ? 'text-slate-300 dark:text-slate-600' : 'text-slate-700 dark:text-slate-300'}
                ${isSelected ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-bold shadow-md' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}
                ${isTodayDate && !isSelected ? 'text-blue-600 dark:text-blue-400 font-bold' : ''}
              `}
            >
              {format(day, 'd')}
              
              {/* Dot indicator for tasks */}
              {status !== 'empty' && !isSelected && (
                <span className={`absolute bottom-1 w-1 h-1 rounded-full 
                  ${status === 'complete' ? 'bg-green-500' : 'bg-slate-400 dark:bg-slate-500'}
                `} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};