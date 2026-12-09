import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, FolderKanban, Loader2, TrendingUp } from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import { getDashboardStats } from '../services/taskService';
import { useAuth } from '../hooks/useAuth';

const STATUS_COLORS = ['#64748B', '#203E63', '#059669'];
const PRIORITY_COLORS = ['#94A3B8', '#D97706', '#DC2626'];

const AnalyticsPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadStats = async () => {
      try {
        const res = await getDashboardStats();
        setData(res);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load analytics.');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  const stats = data?.stats || { total: 0, pending: 0, inProgress: 0, completed: 0 };
  const completionRate =
    stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <WorkspaceLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {user?.role === 'ADMIN'
              ? 'Live MongoDB workspace metrics across all tasks and members'
              : 'Live metrics for your assigned and created tasks'}
          </p>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#203E63]" />
            <span className="text-sm">Calculating analytics...</span>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>Total Tasks</span>
                  <FolderKanban className="h-4 w-4 text-[#203E63]" />
                </div>
                <p className="text-2xl font-bold text-slate-900 mt-2">{stats.total}</p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>Pending</span>
                  <Clock className="h-4 w-4 text-slate-500" />
                </div>
                <p className="text-2xl font-bold text-slate-900 mt-2">{stats.pending}</p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>In Progress</span>
                  <TrendingUp className="h-4 w-4 text-[#203E63]" />
                </div>
                <p className="text-2xl font-bold text-slate-900 mt-2">
                  {stats.inProgress}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <span>Completed ({completionRate}%)</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-bold text-emerald-700 mt-2">
                  {stats.completed}
                </p>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Tasks by Priority */}
              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <h2 className="text-base font-bold text-slate-900 mb-4">
                  Tasks by Priority
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.byPriority || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {(data?.byPriority || []).map((_, index) => (
                          <Cell
                            key={`prio-${index}`}
                            fill={PRIORITY_COLORS[index % PRIORITY_COLORS.length]}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Tasks by Status */}
              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <h2 className="text-base font-bold text-slate-900 mb-4">
                  Tasks by Status
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data?.byStatus || []}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                        label={({ name, count }) => `${name}: ${count}`}
                      >
                        {(data?.byStatus || []).map((_, index) => (
                          <Cell
                            key={`stat-${index}`}
                            fill={STATUS_COLORS[index % STATUS_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* User Task Statistics Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-base font-bold text-slate-900">
                  User Task Statistics
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Assigned</th>
                      <th className="py-3 px-4">Pending</th>
                      <th className="py-3 px-4">In Progress</th>
                      <th className="py-3 px-4">Completed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {(data?.userStats || []).map((u) => (
                      <tr key={u.userId} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#203E63]">
                          {u.role}
                        </td>
                        <td className="py-3 px-4 font-semibold">{u.assignedCount}</td>
                        <td className="py-3 px-4 text-slate-600">{u.pendingCount}</td>
                        <td className="py-3 px-4 text-[#203E63]">{u.inProgressCount}</td>
                        <td className="py-3 px-4 text-emerald-700 font-semibold">
                          {u.completedCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
};

export default AnalyticsPage;

