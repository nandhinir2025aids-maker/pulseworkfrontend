import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import { useSocket } from '../hooks/useSocket';
import { formatFullDateTime } from '../utils/formatters';

const NotificationsPage = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();

  return (
    <WorkspaceLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <CheckCheck className="h-4 w-4 text-[#203E63]" />
              Mark all as read
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="p-12 text-center">
              <Bell className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">All caught up</p>
              <p className="text-xs text-slate-500 mt-1">
                Task assignments, updates, and new messages will appear here in real time.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className={`p-4 flex items-start justify-between gap-4 ${
                  !n.isRead ? 'bg-blue-50/40' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-[#203E63]" />
                    )}
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  </div>
                  <p className="text-xs text-slate-600">{n.message}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatFullDateTime(n.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.task?._id && (
                    <Link
                      to={`/tasks/${n.task._id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#203E63] hover:bg-slate-50"
                    >
                      View <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => markAsRead(n._id)}
                      className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};

export default NotificationsPage;

