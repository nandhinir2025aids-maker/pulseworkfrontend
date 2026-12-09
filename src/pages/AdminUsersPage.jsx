import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Loader2, Search, Shield, UserCheck, UserX, X } from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import {
  getAllUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
} from '../services/userService';
import ConfirmModal from '../components/ConfirmModal';
import { PriorityBadge, StatusBadge } from '../components/TaskBadges';
import { useAuth } from '../hooks/useAuth';
import { formatDueShort } from '../utils/formatters';

const AdminUsersPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Status confirmation modal
  const [statusTarget, setStatusTarget] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // User details drawer/modal
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAllUsers(search.trim() ? { search: search.trim() } : {});
      setUsers(res.users || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load workspace users.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (userId, newRole) => {
    setError('');
    setFeedback('');
    try {
      const res = await updateUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, role: res.user.role } : u))
      );
      setFeedback(res.message);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role.');
    }
  };

  const handleConfirmStatusToggle = async () => {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    setError('');
    setFeedback('');
    try {
      const nextActive = !statusTarget.isActive;
      const res = await updateUserStatus(statusTarget._id, nextActive);
      setUsers((prev) =>
        prev.map((u) =>
          u._id === statusTarget._id ? { ...u, isActive: res.user.isActive } : u
        )
      );
      setFeedback(res.message);
      setStatusTarget(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
      setStatusTarget(null);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const openUserDetails = async (userId) => {
    setLoadingProfile(true);
    try {
      const res = await getUserById(userId);
      setSelectedProfile(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load user details.');
    } finally {
      setLoadingProfile(false);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Shield className="h-6 w-6 text-[#203E63]" />
              User Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage workspace roles, account status, and assigned tasks
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-[#203E63] focus:outline-none"
            />
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            {feedback}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#203E63]" />
              <span className="text-sm">Loading users...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">No users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4">Assigned Tasks</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => {
                    const isSelf = u._id === currentUser?._id;
                    return (
                      <tr key={u._id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-900">
                            {u.name} {isSelf && <span className="text-xs text-slate-400">(You)</span>}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#203E63] disabled:opacity-50"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="MEMBER">MEMBER</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.isActive
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {u.isActive ? (
                              <UserCheck className="h-3 w-3" />
                            ) : (
                              <UserX className="h-3 w-3" />
                            )}
                            {u.isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">
                          {u.assignedTaskCount || 0} total ({u.completedTaskCount || 0} done)
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openUserDetails(u._id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" /> Details
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => setStatusTarget(u)}
                                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                                  u.isActive
                                    ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* User Details Modal */}
      {(selectedProfile || loadingProfile) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-lg p-6 max-h-[85vh] overflow-y-auto">
            {loadingProfile ? (
              <div className="py-10 flex items-center justify-center gap-2 text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-[#203E63]" />
                <span className="text-sm">Loading profile...</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedProfile.user.name}
                    </h3>
                    <p className="text-xs text-slate-500">{selectedProfile.user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProfile(null)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div>
                    <span className="text-slate-400">Role:</span>{' '}
                    <strong className="text-[#203E63]">{selectedProfile.user.role}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Status:</span>{' '}
                    <strong>
                      {selectedProfile.user.isActive ? 'Active' : 'Deactivated'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Job Title:</span>{' '}
                    <strong>{selectedProfile.user.jobTitle || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400">Department:</span>{' '}
                    <strong>{selectedProfile.user.department || '—'}</strong>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase text-slate-500 mb-2">
                    Assigned Tasks ({selectedProfile.assignedTasks?.length || 0})
                  </h4>
                  {selectedProfile.assignedTasks?.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3">
                      No tasks assigned to this user.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedProfile.assignedTasks.map((t) => (
                        <Link
                          key={t._id}
                          to={`/tasks/${t._id}`}
                          onClick={() => setSelectedProfile(null)}
                          className="block rounded-lg border border-slate-200 p-3 hover:border-[#203E63]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-slate-900">
                              {t.title}
                            </span>
                            <span className="text-xs text-slate-400">
                              Due {formatDueShort(t.dueDate)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <StatusBadge status={t.status} />
                            <PriorityBadge priority={t.priority} />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(statusTarget)}
        title={statusTarget?.isActive ? 'Deactivate User' : 'Activate User'}
        message={
          statusTarget?.isActive
            ? `Deactivating ${statusTarget?.name} will immediately revoke their API and Socket.IO access.`
            : `Restore workspace access for ${statusTarget?.name}?`
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={updatingStatus}
        onCancel={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatusToggle}
      />
    </WorkspaceLayout>
  );
};

export default AdminUsersPage;

