import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { format, subDays, eachDayOfInterval } from 'date-fns';
import { TasksByDate } from '../types';

interface ChartProps {
  selectedDate: Date;
  tasksByDate: TasksByDate;
  isDarkMode: boolean;
}

export const WeeklyChart: React.FC<ChartProps> = ({ selectedDate, tasksByDate, isDarkMode }) => {
  // Generate last 7 days ending with selectedDate
  const data = React.useMemo(() => {
    // If we want the chart to always show the week surrounding the selected date
    // or just the last 7 days relative to the selected date. 
    // Let's do last 6 days + selected day for "History" context.
    const end = selectedDate;
    const start = subDays(end, 6);
    const interval = eachDayOfInterval({ start, end });

    return interval.map(date => {
      const dateKey = format(date, 'yyyy-MM-dd');
      const tasks = tasksByDate[dateKey] || [];
      const total = tasks.length;
      const completed = tasks.filter(t => t.completed).length;
      const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

      return {
        day: format(date, 'EEE'), // Mon, Tue...
        fullDate: format(date, 'MMM d'),
        percentage,
        total,
        completed
      };
    });
  }, [selectedDate, tasksByDate]);

  const barColor = isDarkMode ? '#e2e8f0' : '#1e293b'; // slate-200 : slate-800
  const activeBarColor = isDarkMode ? '#3b82f6' : '#2563eb'; // blue-500 : blue-600 for current day

  return (
    <div className="w-full h-48 mt-6">
       <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4 px-1">
        7-Day Progress
      </h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis 
            dataKey="day" 
            tick={{ fontSize: 10, fill: isDarkMode ? '#94a3b8' : '#64748b' }} 
            axisLine={false}
            tickLine={false}
          />
          <Tooltip 
            cursor={{ fill: 'transparent' }}
            contentStyle={{ 
              backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', 
              borderColor: isDarkMode ? '#334155' : '#e2e8f0',
              borderRadius: '8px',
              fontSize: '12px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
            }}
            labelStyle={{ color: isDarkMode ? '#e2e8f0' : '#0f172a', fontWeight: 'bold' }}
            formatter={(value: number, name: string, props: any) => [
              `${value}% (${props.payload.completed}/${props.payload.total})`, 
              'Completion'
            ]}
          />
          <Bar dataKey="percentage" radius={[4, 4, 4, 4]} barSize={24}>
             {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={index === 6 ? activeBarColor : barColor} 
                  fillOpacity={index === 6 ? 1 : 0.3}
                />
              ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};