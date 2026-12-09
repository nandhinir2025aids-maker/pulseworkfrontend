import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import { deleteTask, getTasks, updateTask } from '../services/taskService';
import { PriorityBadge, StatusBadge } from '../components/TaskBadges';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../hooks/useAuth';
import { formatDueShort } from '../utils/formatters';

const TaskListPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortBy, setSortBy] = useState('dueDate');
  const [sortOrder, setSortOrder] = useState('asc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sortBy, sortOrder };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'All') params.status = statusFilter;
      if (priorityFilter !== 'All') params.priority = priorityFilter;

      const data = await getTasks(params);
      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch tasks.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, sortBy, sortOrder]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleQuickStatus = async (taskId, newStatus) => {
    try {
      const res = await updateTask(taskId, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.task : t)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await deleteTask(taskToDelete._id);
      setTasks((prev) => prev.filter((t) => t._id !== taskToDelete._id));
      setTaskToDelete(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <WorkspaceLayout
      searchValue={search}
      onSearchChange={(val) => {
        setSearch(val);
        setSearchParams(val ? { search: val } : {});
      }}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Task List</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Search, filter, sort, and manage authorized workspace tasks
            </p>
          </div>
          <Link
            to="/tasks/new"
            className="inline-flex items-center gap-2 rounded-lg bg-[#203E63] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C47] transition"
          >
            <Plus className="h-4 w-4" /> New Task
          </Link>
        </div>

        {/* Filters & Sorting Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by task title..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-[#203E63] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#203E63] focus:outline-none"
          >
            <option value="All">Status: All</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#203E63] focus:outline-none"
          >
            <option value="All">Priority: All</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-[#203E63] focus:outline-none"
            >
              <option value="dueDate">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
              <option value="updatedAt">Sort: Updated</option>
              <option value="createdAt">Sort: Created</option>
            </select>
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              className="rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
              title={`Order: ${sortOrder.toUpperCase()}`}
            >
              <ArrowUpDown className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-12 flex items-center justify-center text-slate-500 gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-[#203E63]" />
              <span className="text-sm">Loading tasks...</span>
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              No tasks match your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4">Assigned To</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {tasks.map((task) => (
                    <tr key={task._id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        <Link
                          to={`/tasks/${task._id}`}
                          className="hover:text-[#203E63] hover:underline"
                        >
                          {task.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={task.status}
                          onChange={(e) => handleQuickStatus(task._id, e.target.value)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-[#203E63] focus:outline-none"
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {formatDueShort(task.dueDate)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        {task.assignedTo?.name || 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/tasks/${task._id}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#203E63]"
                            title="View Details"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/tasks/${task._id}/edit`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#203E63]"
                            title="Edit Task"
                          >
                            <Edit3 className="h-4 w-4" />
                          </Link>
                          {user?.role === 'ADMIN' && (
                            <button
                              type="button"
                              onClick={() => setTaskToDelete(task)}
                              className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              title="Delete Task"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(taskToDelete)}
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${taskToDelete?.title}"?`}
        confirmLabel="Delete Task"
        loading={deleting}
        onCancel={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </WorkspaceLayout>
  );
};

export default TaskListPage;

