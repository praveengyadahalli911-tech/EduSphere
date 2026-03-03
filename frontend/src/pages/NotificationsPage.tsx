import { useEffect, useState } from 'react';
import api from '../lib/api';
import type { Notification } from '../types';
import { Bell, Check, CheckCheck, Trash2, Mail, MailOpen } from 'lucide-react';
import { cn, formatDate } from '../lib/utils';
import toast from 'react-hot-toast';

const typeIcons: Record<string, string> = {
  enrollment: '📋',
  course_update: '📚',
  quiz_result: '📝',
  assignment_due: '📌',
  certificate: '🏅',
  announcement: '📢',
  reminder: '⏰',
  system: '⚙️',
  ai_recommendation: '🤖',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = () => {
    api
      .get('/notifications/my?limit=50')
      .then((res) => {
        setNotifications(res.data.data || []);
        setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      fetchNotifications();
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      toast.success('All notifications marked as read');
      fetchNotifications();
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      toast.success('Notification deleted');
      fetchNotifications();
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-sm text-gray-500">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn-secondary text-sm flex items-center gap-2">
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="card flex flex-col items-center py-16">
          <Bell className="mb-4 h-12 w-12 text-gray-300" />
          <p className="text-lg font-medium text-gray-500">No notifications</p>
          <p className="text-sm text-gray-400">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={cn(
                'card flex items-start gap-4 transition-all p-4',
                !notif.isRead && 'border-l-4 border-l-primary-500 bg-primary-50/30',
              )}
            >
              <span className="mt-0.5 text-lg">
                {typeIcons[notif.type] || '📬'}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3
                    className={cn(
                      'text-sm font-medium',
                      notif.isRead ? 'text-gray-600' : 'text-gray-900',
                    )}
                  >
                    {notif.title}
                  </h3>
                  {!notif.isRead && (
                    <span className="h-2 w-2 rounded-full bg-primary-500" />
                  )}
                </div>
                <p className="mt-0.5 text-sm text-gray-500 line-clamp-2">{notif.message}</p>
                <p className="mt-1 text-xs text-gray-400">{formatDate(notif.createdAt)}</p>
              </div>
              <div className="flex items-center gap-1">
                {!notif.isRead && (
                  <button
                    onClick={() => markAsRead(notif.id)}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-primary-100 hover:text-primary-600"
                    title="Mark as read"
                  >
                    <MailOpen className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => deleteNotification(notif.id)}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-red-100 hover:text-red-600"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
