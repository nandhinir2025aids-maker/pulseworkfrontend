import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  Loader2,
  Plus,
  User as UserIcon,
} from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import { getDashboardStats, getTasks } from '../services/taskService';
import { PriorityBadge, StatusBadge } from '../components/TaskBadges';
import { useSocket } from '../hooks/useSocket';
import { useAuth } from '../hooks/useAuth';
import {
  formatDueShort,
  formatRelativeTime,
  getInitials,
} from '../utils/formatters';

const STATUS_FILTERS = ['All', 'Pending', 'In Progress', 'Completed'];

const DashboardPage = () => {
  const { user } = useAuth();
  const { activities, socket } = useSocket();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });
  const [tasks, setTasks] = useState([]);
  const [activeStatus, setActiveStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (activeStatus !== 'All') params.status = activeStatus;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const [statsData, tasksData] = await Promise.all([
        getDashboardStats(),
        getTasks(params),
      ]);

      setStats(statsData.stats || { total: 0, pending: 0, inProgress: 0, completed: 0 });
      setTasks(tasksData.tasks || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [activeStatus, searchQuery]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadDashboard();
    socket.on('taskAssigned', refresh);
    socket.on('taskUpdated', refresh);
    return () => {
      socket.off('taskAssigned', refresh);
      socket.off('taskUpdated', refresh);
    };
  }, [socket, loadDashboard]);

  const statCards = [
    {
      label: 'Total Tasks',
      value: stats.total,
      icon: FolderKanban,
      accent: 'text-[#203E63] bg-slate-100',
    },
    {
      label: 'Pending',
      value: stats.pending,
      icon: Clock,
      accent: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: Activity,
      accent: 'text-[#203E63] bg-blue-50',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50',
    },
  ];

  return (
    <WorkspaceLayout searchValue={searchQuery} onSearchChange={setSearchQuery}>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Main Left/Center Section */}
        <div className="xl:col-span-8 space-y-6">
          {/* Header Row matching Screen B */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Tasks</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {user?.role === 'ADMIN'
                  ? 'Workspace-wide task overview and team activity'
                  : 'Your assigned and created tasks'}
              </p>
            </div>
            <Link
              to="/tasks/new"
              className="inline-flex items-center gap-2 rounded-lg bg-[#203E63] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C47] transition shadow-xs"
            >
              <Plus className="h-4 w-4" />
              New Task
            </Link>
          </div>

          {/* Dashboard Statistics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-medium text-slate-500">{card.label}</p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
                  </div>
                  <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center ${card.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Status Filter Pills matching Screen B */}
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((status) => {
              const active = activeStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setActiveStatus(status)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#203E63] text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>

          {/* Error State */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Task Grid */}
          {loading ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 flex flex-col items-center justify-center text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-[#203E63] mb-2" />
              <p className="text-sm">Loading workspace tasks...</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
              <FolderKanban className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-slate-800">No tasks found</h3>
              <p className="text-xs text-slate-500 mt-1">
                {searchQuery
                  ? 'Try adjusting your search query or status filter.'
                  : 'Create your first task to start collaborating.'}
              </p>
              <Link
                to="/tasks/new"
                className="inline-flex items-center gap-1.5 mt-4 rounded-lg bg-[#203E63] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162C47]"
              >
                <Plus className="h-3.5 w-3.5" /> Create Task
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tasks.map((task) => (
                <Link
                  key={task._id}
                  to={`/tasks/${task._id}`}
                  className="group bg-white rounded-xl border border-slate-200 p-4 hover:border-[#203E63]/40 hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#203E63] line-clamp-2">
                      {task.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Due {formatDueShort(task.dueDate)}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate max-w-[120px]">
                      <UserIcon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      {task.assignedTo?.name || 'Unassigned'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right Side Activity Feed matching Screen B */}
        <aside className="xl:col-span-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 sticky top-24">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Activity feed</h2>
              <span className="text-[11px] font-medium text-slate-400">Real-time</span>
            </div>

            {activities.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No recent workspace activity yet.
              </p>
            ) : (
              <div className="space-y-4 max-h-[540px] overflow-y-auto pr-1">
                {activities.map((item) => (
                  <div key={item._id} className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-200 text-[#203E63] text-xs font-semibold flex items-center justify-center shrink-0">
                      {getInitials(item.actor?.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {item.description}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </WorkspaceLayout>
  );
};

export default DashboardPage;
