import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../hooks/useAuth';
import {
  getActivities,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService';

export const SocketContext = createContext(null);

const getSocketUrl = () => {
  if (import.meta.env.VITE_SOCKET_URL) return import.meta.env.VITE_SOCKET_URL;
  const apiUrl = import.meta.env.API_URL || 'https://pulseworkbackend.onrender.com/';
  return apiUrl.replace(/\/api\/?$/, '');
};

export const SocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activities, setActivities] = useState([]);
  const [toast, setToast] = useState(null);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await getNotifications();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore on initial unmount/logout
    }
  }, [isAuthenticated]);

  const refreshActivities = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await getActivities();
      setActivities(data.activities || []);
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  const markAsRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const markAllAsRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      setOnlineUserIds([]);
      setNotifications([]);
      setUnreadCount(0);
      setActivities([]);
      return;
    }

    refreshNotifications();
    refreshActivities();

    const socket = io(getSocketUrl(), {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('onlineUsers', (ids) => {
      setOnlineUserIds(Array.isArray(ids) ? ids : []);
    });

    socket.on('newNotification', (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((prev) => prev + 1);
      setToast({
        id: notif._id || Date.now(),
        title: notif.title,
        message: notif.message,
      });
      setTimeout(() => {
        setToast((current) =>
          current?.id === (notif._id || Date.now()) ? null : current
        );
      }, 4500);
    });

    socket.on('activityCreated', (activity) => {
      setActivities((prev) => [activity, ...prev].slice(0, 20));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, refreshNotifications, refreshActivities]);

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        connected,
        onlineUserIds,
        notifications,
        unreadCount,
        activities,
        toast,
        dismissToast: () => setToast(null),
        refreshNotifications,
        refreshActivities,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

