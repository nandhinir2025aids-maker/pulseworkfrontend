import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Building2, Loader2, Mail, Shield, User as UserIcon } from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import { getUserById } from '../services/userService';
import { PriorityBadge, StatusBadge } from '../components/TaskBadges';
import { useAuth } from '../hooks/useAuth';
import { formatDueShort, getInitials } from '../utils/formatters';

const ProfilePage = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(user);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user?._id) return;
      try {
        const res = await getUserById(user._id);
        setProfile(res.user);
        setAssignedTasks(res.assignedTasks || []);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [user?._id]);

  return (
    <WorkspaceLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-[#203E63] text-white text-xl font-bold flex items-center justify-center">
              {getInitials(profile?.name)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">{profile?.name}</h1>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                <Mail className="h-3.5 w-3.5" /> {profile?.email}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold text-[#203E63]">
                  <Shield className="h-3.5 w-3.5" /> {profile?.role}
                </span>
                {profile?.jobTitle && (
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" /> {profile.jobTitle}
                  </span>
                )}
                {profile?.department && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" /> {profile.department}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link
            to="/settings"
            className="rounded-lg bg-[#203E63] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162C47]"
          >
            Edit Profile &amp; Settings
          </Link>
        </div>

        {/* Assigned Tasks */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <UserIcon className="h-4 w-4 text-[#203E63]" />
            My Assigned Tasks ({assignedTasks.length})
          </h2>

          {loading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#203E63]" />
              <span className="text-sm">Loading assigned tasks...</span>
            </div>
          ) : assignedTasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              You have no assigned tasks right now.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assignedTasks.map((task) => (
                <Link
                  key={task._id}
                  to={`/tasks/${task._id}`}
                  className="rounded-xl border border-slate-200 p-4 hover:border-[#203E63] transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {task.title}
                    </h3>
                    <span className="text-xs text-slate-400 shrink-0">
                      Due {formatDueShort(task.dueDate)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <StatusBadge status={task.status} />
                    <PriorityBadge priority={task.priority} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};

export default ProfilePage;

