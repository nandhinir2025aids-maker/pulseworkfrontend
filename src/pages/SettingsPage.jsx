import { useState } from 'react';
import { Loader2, Lock, Save, UserCheck } from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import { changeOwnPassword, updateOwnProfile } from '../services/userService';
import { useAuth } from '../hooks/useAuth';

const SettingsPage = () => {
  const { user, refreshUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [prefs, setPrefs] = useState({
    emailNotifications: user?.notificationPreferences?.emailNotifications ?? true,
    taskAssignments: user?.notificationPreferences?.taskAssignments ?? true,
    taskUpdates: user?.notificationPreferences?.taskUpdates ?? true,
    directMessages: user?.notificationPreferences?.directMessages ?? true,
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    if (name.trim().length < 2) {
      setProfileErr('Full name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await updateOwnProfile({
        name: name.trim(),
        jobTitle: jobTitle.trim(),
        department: department.trim(),
        notificationPreferences: prefs,
      });
      await refreshUser();
      setProfileMsg(res.message || 'Settings saved.');
    } catch (err) {
      setProfileErr(err.response?.data?.message || 'Failed to update settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    setPwErr('');
    if (newPassword.length < 6) {
      setPwErr('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwErr('New passwords do not match.');
      return;
    }

    setSavingPw(true);
    try {
      const res = await changeOwnPassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      });
      setPwMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setPwErr(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your account profile, notification preferences, and password
          </p>
        </div>

        {/* Profile & Preferences Form */}
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-5"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserCheck className="h-4 w-4 text-[#203E63]" />
            <h2 className="text-base font-bold text-slate-900">
              Account &amp; Notification Preferences
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#203E63] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email (read-only)
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Job Title
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="e.g. Product Analyst"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#203E63] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Operations"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#203E63] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <p className="text-xs font-semibold uppercase text-slate-500">
              Notifications
            </p>
            {[
              ['taskAssignments', 'Task assignment alerts'],
              ['taskUpdates', 'Task status & update alerts'],
              ['directMessages', 'Direct message notifications'],
              ['emailNotifications', 'Email digest summaries'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) =>
                    setPrefs((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#203E63]"
                />
                {label}
              </label>
            ))}
          </div>

          {profileErr && <p className="text-xs text-red-600">{profileErr}</p>}
          {profileMsg && <p className="text-xs text-emerald-700">{profileMsg}</p>}

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-lg bg-[#203E63] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162C47] disabled:opacity-60 cursor-pointer"
          >
            {savingProfile ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Settings
          </button>
        </form>

        {/* Change Password Form */}
        <form
          onSubmit={handleChangePassword}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Lock className="h-4 w-4 text-[#203E63]" />
            <h2 className="text-base font-bold text-slate-900">Change Password</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Current password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#203E63] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                New password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#203E63] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Confirm new password
              </label>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#203E63] focus:outline-none"
              />
            </div>
          </div>

          {pwErr && <p className="text-xs text-red-600">{pwErr}</p>}
          {pwMsg && <p className="text-xs text-emerald-700">{pwMsg}</p>}

          <button
            type="submit"
            disabled={savingPw}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>
        </form>
      </div>
    </WorkspaceLayout>
  );
};

export default SettingsPage;

