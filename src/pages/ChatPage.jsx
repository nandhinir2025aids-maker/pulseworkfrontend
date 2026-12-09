import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import {
  getConversations,
  getMessagesWithUser,
  sendMessageRest,
} from '../services/chatService';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { formatFullDateTime, getInitials } from '../utils/formatters';

const ChatPage = () => {
  const { user } = useAuth();
  const { socket, onlineUserIds } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await getConversations();
      const list = res.conversations || [];
      setConversations(list);
      setSelectedUser((prev) => prev || list[0]?.user || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load workspace members.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(async (peerId) => {
    if (!peerId) return;
    setLoadingThread(true);
    setError('');
    try {
      const res = await getMessagesWithUser(peerId);
      setMessages(res.messages || []);
      setConversations((prev) =>
        prev.map((c) =>
          c.user._id === peerId ? { ...c, unreadCount: 0 } : c
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load message history.');
    } finally {
      setLoadingThread(false);
    }
  }, []);

  useEffect(() => {
    if (selectedUser?._id) {
      loadMessages(selectedUser._id);
    }
  }, [selectedUser?._id, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!socket) return;
    const handleReceive = (msg) => {
      const senderId = msg.sender?._id || msg.sender;
      const receiverId = msg.receiver?._id || msg.receiver;
      const peerId = senderId === user?._id ? receiverId : senderId;

      if (selectedUser?._id === peerId) {
        setMessages((prev) =>
          prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]
        );
      }

      setConversations((prev) =>
        prev.map((c) =>
          c.user._id === peerId
            ? {
                ...c,
                lastMessage: msg,
                unreadCount:
                  selectedUser?._id === peerId || senderId === user?._id
                    ? c.unreadCount
                    : (c.unreadCount || 0) + 1,
              }
            : c
        )
      );
    };

    socket.on('receiveMessage', handleReceive);
    return () => {
      socket.off('receiveMessage', handleReceive);
    };
  }, [socket, selectedUser?._id, user?._id]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!selectedUser?._id || !draft.trim() || sending) return;
    const text = draft.trim();
    setDraft('');
    setSending(true);
    setError('');

    try {
      if (socket?.connected) {
        await new Promise((resolve, reject) => {
          socket.emit(
            'sendMessage',
            { receiverId: selectedUser._id, content: text },
            (ack) => {
              if (ack?.success) resolve(ack.data);
              else reject(new Error(ack?.message || 'Failed to send message'));
            }
          );
        });
      } else {
        await sendMessageRest(selectedUser._id, text);
      }
    } catch (err) {
      setError(err.message || 'Could not send message.');
      setDraft(text);
    } finally {
      setSending(false);
    }
  };

  const onlineSet = new Set(onlineUserIds);

  return (
    <WorkspaceLayout>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[600px]">
        {/* Left Users List */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-200">
            <h1 className="text-base font-bold text-slate-900">Team Messages</h1>
            <p className="text-xs text-slate-500">Private real-time workspace chat</p>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingList ? (
              <div className="p-8 flex items-center justify-center text-slate-500 gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#203E63]" />
                <span className="text-xs">Loading members...</span>
              </div>
            ) : conversations.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No other active workspace members yet.
              </p>
            ) : (
              conversations.map(({ user: peer, lastMessage, unreadCount }) => {
                const isOnline = onlineSet.has(peer._id);
                const active = selectedUser?._id === peer._id;
                return (
                  <button
                    key={peer._id}
                    type="button"
                    onClick={() => setSelectedUser(peer)}
                    className={`w-full text-left px-4 py-3.5 flex items-center gap-3 hover:bg-slate-50 transition cursor-pointer ${
                      active ? 'bg-blue-50/70' : ''
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="h-10 w-10 rounded-full bg-[#203E63] text-white text-xs font-semibold flex items-center justify-center">
                        {getInitials(peer.name)}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                          isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                        title={isOnline ? 'Online' : 'Offline'}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {peer.name}
                        </p>
                        {unreadCount > 0 && (
                          <span className="rounded-full bg-[#203E63] text-white text-[10px] font-bold px-2 py-0.5">
                            {unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {lastMessage?.content || `${peer.role} · ${isOnline ? 'Online' : 'Offline'}`}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Conversation Pane */}
        <div className="md:col-span-8 flex flex-col h-[600px]">
          {!selectedUser ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8">
              <MessageSquare className="h-10 w-10 mb-2 text-slate-300" />
              <p className="text-sm font-medium text-slate-600">
                Select a teammate to start chatting
              </p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">{selectedUser.name}</p>
                  <p className="text-xs text-slate-500">
                    {onlineSet.has(selectedUser._id) ? (
                      <span className="text-emerald-600 font-medium">● Online</span>
                    ) : (
                      <span>○ Offline</span>
                    )}{' '}
                    · {selectedUser.role}
                  </p>
                </div>
              </div>

              {error && (
                <div className="mx-4 mt-3 rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/50">
                {loadingThread ? (
                  <div className="py-10 flex items-center justify-center text-slate-500 gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#203E63]" />
                    <span className="text-xs">Loading messages...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-10">
                    No messages yet. Say hello to {selectedUser.name}!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = (m.sender?._id || m.sender) === user?._id;
                    return (
                      <div
                        key={m._id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-xl px-4 py-2.5 text-sm shadow-xs ${
                            isMine
                              ? 'bg-[#203E63] text-white'
                              : 'bg-white border border-slate-200 text-slate-800'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.content}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                          {isMine ? 'You' : m.sender?.name} ·{' '}
                          {formatFullDateTime(m.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 border-t border-slate-200 bg-white flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${selectedUser.name}...`}
                  className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#203E63] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#203E63] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C47] disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};

export default ChatPage;

