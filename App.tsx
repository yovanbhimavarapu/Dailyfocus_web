import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { format, isSameDay, startOfToday, parseISO } from 'date-fns';
import { 
  Menu, 
  Search, 
  Moon, 
  Sun, 
  Calendar as CalendarIcon, 
  X,
  Plus,
  Undo,
  Check
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid'; // Actually we need a simple ID generator if we can't use libraries, but I'll make a helper.

import { Calendar } from './components/Calendar';
import { WeeklyChart } from './components/Charts';
import { TaskItem } from './components/TaskItem';
import { Button } from './components/Button';
import { 
  Task, 
  TasksByDate, 
  Priority, 
  Theme, 
  UndoAction,
  SearchResult
} from './types';
import { 
  TASK_COLORS, 
  PRIORITY_WEIGHTS, 
  STORAGE_KEYS,
  PRIORITY_LABELS
} from './constants';
import { 
  loadTasks, 
  saveTasks, 
  loadTheme, 
  saveTheme, 
  searchTasks 
} from './services/storage';

// Simple UUID generator since we can't easily import 'uuid' without a package.json in this specific format
const generateId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

function App() {
  // State
  const [tasksByDate, setTasksByDate] = useState<TasksByDate>(loadTasks());
  const [selectedDate, setSelectedDate] = useState<Date>(startOfToday());
  const [theme, setTheme] = useState<Theme>(loadTheme());
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [showUndoToast, setShowUndoToast] = useState(false);
  const [now, setNow] = useState(new Date());

  // Input State
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>(Priority.MEDIUM);
  const [newTaskColor, setNewTaskColor] = useState(TASK_COLORS[4]); // Blue default

  // --- Effects ---

  // Persistence
  useEffect(() => {
    saveTasks(tasksByDate);
  }, [tasksByDate]);

  useEffect(() => {
    saveTheme(theme);
    if (theme === Theme.DARK) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Midnight Sync
  useEffect(() => {
    const interval = setInterval(() => {
      const current = new Date();
      if (!isSameDay(current, now)) {
        setNow(current);
        // Optional: Auto-switch to today if user was on "yesterday"
        // keeping it simple: just update the "today" reference
      }
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [now]);

  // --- Computed ---

  const selectedDateKey = useMemo(() => format(selectedDate, 'yyyy-MM-dd'), [selectedDate]);
  
  const currentTasks = useMemo(() => {
    const list = tasksByDate[selectedDateKey] || [];
    // Sort: Incomplete first, then by priority (High to Low), then by Creation Time
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.priority !== b.priority) return PRIORITY_WEIGHTS[b.priority] - PRIORITY_WEIGHTS[a.priority];
      return a.createdAt - b.createdAt;
    });
  }, [tasksByDate, selectedDateKey]);

  const searchResults = useMemo(() => {
    if (!isSearchMode) return [];
    return searchTasks(tasksByDate, searchQuery);
  }, [tasksByDate, searchQuery, isSearchMode]);

  const stats = useMemo(() => {
    const total = currentTasks.length;
    const completed = currentTasks.filter(t => t.completed).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, percent };
  }, [currentTasks]);

  // --- Handlers ---

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;

    const newTask: Task = {
      id: generateId(),
      text: newTaskText.trim(),
      completed: false,
      priority: newTaskPriority,
      color: newTaskColor,
      createdAt: Date.now(),
    };

    setTasksByDate(prev => ({
      ...prev,
      [selectedDateKey]: [...(prev[selectedDateKey] || []), newTask]
    }));

    setNewTaskText('');
    // Keep priority/color settings for rapid entry
  };

  const toggleTask = (taskId: string) => {
    const task = currentTasks.find(t => t.id === taskId);
    if (!task) return;

    // Add to undo stack
    addToUndo({ type: 'TOGGLE', task: { ...task }, dateKey: selectedDateKey });

    setTasksByDate(prev => ({
      ...prev,
      [selectedDateKey]: prev[selectedDateKey].map(t => 
        t.id === taskId ? { ...t, completed: !t.completed } : t
      )
    }));
  };

  const deleteTask = (taskId: string) => {
    const task = currentTasks.find(t => t.id === taskId);
    if (!task) return;

    addToUndo({ type: 'DELETE', task: { ...task }, dateKey: selectedDateKey });

    setTasksByDate(prev => ({
      ...prev,
      [selectedDateKey]: prev[selectedDateKey].filter(t => t.id !== taskId)
    }));
  };

  const addToUndo = (action: UndoAction) => {
    setUndoStack(prev => [action, ...prev].slice(0, 10)); // Keep last 10
    setShowUndoToast(true);
    setTimeout(() => setShowUndoToast(false), 5000);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const [action, ...rest] = undoStack;
    setUndoStack(rest);
    setShowUndoToast(false);

    setTasksByDate(prev => {
      const dateKey = action.dateKey;
      const dayTasks = prev[dateKey] || [];

      if (action.type === 'DELETE') {
        // Restore deleted task
        return {
          ...prev,
          [dateKey]: [...dayTasks, action.task]
        };
      } else if (action.type === 'TOGGLE') {
        // Restore previous completion state
        return {
          ...prev,
          [dateKey]: dayTasks.map(t => t.id === action.task.id ? action.task : t)
        };
      }
      return prev;
    });
  };

  const handleJumpToResult = (result: SearchResult) => {
    setSelectedDate(parseISO(result.date));
    setIsSearchMode(false);
    setSearchQuery('');
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSearchMode) {
          setIsSearchMode(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchMode]);


  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-black transition-colors duration-300 font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* Sidebar - Desktop */}
      <aside className="w-full md:w-80 bg-white dark:bg-zinc-950 border-r border-slate-200 dark:border-zinc-800 flex flex-col h-auto md:h-screen sticky top-0 z-10">
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-slate-900 dark:bg-white rounded-lg flex items-center justify-center">
              <CalendarIcon className="w-5 h-5 text-white dark:text-black" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">DailyFocus</h1>
          </div>
          <button 
            onClick={() => setTheme(t => t === Theme.LIGHT ? Theme.DARK : Theme.LIGHT)}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {theme === Theme.LIGHT ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
        </div>

        <div className="px-6 pb-6">
           <div className="relative">
             <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
             <input 
               type="text" 
               placeholder="Search tasks..."
               className="w-full pl-9 pr-4 py-2 text-sm bg-slate-100 dark:bg-zinc-900 border-none rounded-lg focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-100 transition-all outline-none"
               value={searchQuery}
               onChange={(e) => {
                 setSearchQuery(e.target.value);
                 if(e.target.value) setIsSearchMode(true);
                 else setIsSearchMode(false);
               }}
               onFocus={() => { if(searchQuery) setIsSearchMode(true) }}
             />
             {isSearchMode && (
               <button 
                onClick={() => { setIsSearchMode(false); setSearchQuery(''); }}
                className="absolute right-3 top-2.5"
               >
                 <X className="w-4 h-4 text-slate-400 hover:text-slate-600" />
               </button>
             )}
           </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isSearchMode ? (
            <div className="px-4 space-y-2">
              <h3 className="px-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Search Results</h3>
              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-sm text-slate-500">No tasks found</div>
              ) : (
                searchResults.map((res, idx) => (
                  <div 
                    key={`${res.date}-${res.task.id}`}
                    onClick={() => handleJumpToResult(res)}
                    className="p-3 bg-white dark:bg-zinc-900 rounded-lg border border-slate-100 dark:border-zinc-800 cursor-pointer hover:border-slate-300 dark:hover:border-zinc-600 group"
                  >
                    <div className="text-sm font-medium mb-1 line-clamp-1">{res.task.text}</div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{res.date}</span>
                      {res.task.completed && <Check className="w-3 h-3 text-green-500" />}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              <Calendar 
                currentDate={now}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                tasksByDate={tasksByDate}
              />
              <div className="px-6 mt-4">
                 <Button 
                   variant="secondary" 
                   className="w-full justify-center"
                   onClick={() => setSelectedDate(startOfToday())}
                 >
                   Jump to Today
                 </Button>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Header */}
        <header className="px-8 py-6 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-black/50 backdrop-blur-sm z-10">
          <div>
            <div className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-1">
              {isSameDay(selectedDate, now) ? 'Today' : format(selectedDate, 'EEEE')}
            </div>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-50">
              {format(selectedDate, 'MMMM do, yyyy')}
            </h2>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-2xl font-bold tabular-nums">
                {stats.completed}<span className="text-slate-400 text-lg font-normal">/{stats.total}</span>
              </div>
              <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Completed</div>
            </div>
            <div className="w-32 h-2 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-slate-900 dark:bg-slate-100 transition-all duration-500"
                style={{ width: `${stats.percent}%` }}
              />
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto p-8 pb-32">
          <div className="max-w-3xl mx-auto space-y-8">
            
            {/* Task Input */}
            <form onSubmit={handleAddTask} className="group">
              <div className="relative">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                  <Plus className="w-5 h-5 text-slate-400" />
                </div>
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder="Add a new task..."
                  className="w-full py-4 pl-12 pr-4 bg-white dark:bg-zinc-900 border-2 border-slate-100 dark:border-zinc-800 rounded-2xl text-lg shadow-sm placeholder:text-slate-400 focus:outline-none focus:border-slate-300 dark:focus:border-zinc-700 transition-all"
                />
              </div>
              
              {/* Controls appearing on focus/input */}
              <div className="flex items-center justify-between mt-3 px-2 animate-in fade-in slide-in-from-top-1 duration-200">
                 <div className="flex items-center gap-4">
                   {/* Priority Selector */}
                   <div className="flex gap-1 p-1 bg-slate-100 dark:bg-zinc-800 rounded-lg">
                     {(Object.keys(PRIORITY_LABELS) as Priority[]).map(p => (
                       <button
                         key={p}
                         type="button"
                         onClick={() => setNewTaskPriority(p)}
                         className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
                           newTaskPriority === p 
                             ? 'bg-white dark:bg-zinc-700 shadow-sm text-slate-900 dark:text-white' 
                             : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                         }`}
                       >
                         {PRIORITY_LABELS[p]}
                       </button>
                     ))}
                   </div>

                   {/* Color Selector */}
                   <div className="flex gap-1">
                     {TASK_COLORS.map(c => (
                       <button
                         key={c}
                         type="button"
                         onClick={() => setNewTaskColor(c)}
                         className={`w-5 h-5 rounded-full transition-transform hover:scale-110 ${newTaskColor === c ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : ''}`}
                         style={{ backgroundColor: c }}
                       />
                     ))}
                   </div>
                 </div>
                 
                 <Button type="submit" disabled={!newTaskText.trim()}>
                   Add Task
                 </Button>
              </div>
            </form>

            {/* Task List */}
            <div className="space-y-3">
              {currentTasks.length === 0 ? (
                 <div className="text-center py-12 opacity-50">
                    <div className="inline-block p-4 rounded-full bg-slate-100 dark:bg-zinc-900 mb-4">
                      <Check className="w-8 h-8 text-slate-300" />
                    </div>
                    <p className="text-slate-500">No tasks for this day. Enjoy your free time!</p>
                 </div>
              ) : (
                currentTasks.map(task => (
                  <TaskItem 
                    key={task.id} 
                    task={task} 
                    onToggle={toggleTask} 
                    onDelete={deleteTask}
                  />
                ))
              )}
            </div>

            {/* Chart */}
            <div className="pt-8 border-t border-slate-200 dark:border-zinc-800">
               <WeeklyChart selectedDate={selectedDate} tasksByDate={tasksByDate} isDarkMode={theme === Theme.DARK} />
            </div>

          </div>
        </div>

        {/* Undo Toast */}
        {showUndoToast && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-3 rounded-full shadow-lg animate-in slide-in-from-bottom-4 duration-300">
            <span className="text-sm font-medium">Task updated</span>
            <div className="w-px h-4 bg-white/20 dark:bg-black/20" />
            <button 
              onClick={handleUndo}
              className="flex items-center gap-1.5 text-sm font-bold hover:underline"
            >
              <Undo className="w-4 h-4" />
              Undo
            </button>
          </div>
        )}

      </main>
    </div>
  );
}

export default App;