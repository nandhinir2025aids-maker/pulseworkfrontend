import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Download,
  Edit3,
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import {
  deleteTask,
  deleteTaskAttachment,
  getTaskById,
  updateTask,
  uploadTaskAttachment,
} from '../services/taskService';
import { askDocuments, summarizeTask } from '../services/aiService';
import { PriorityBadge, StatusBadge } from '../components/TaskBadges';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../hooks/useAuth';
import { formatDueShort, formatFileSize, formatFullDateTime } from '../utils/formatters';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];

const TaskDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(location.state?.bannerMessage || '');

  // Attachment states
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [attachmentToRemove, setAttachmentToRemove] = useState(null);
  const [removingAtt, setRemovingAtt] = useState(false);

  // Task delete confirm
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingTask, setDeletingTask] = useState(false);

  // AI Summary states
  const [summary, setSummary] = useState('');
  const [summaryMeta, setSummaryMeta] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  // Ask your documents states
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askResult, setAskResult] = useState(null);
  const [askError, setAskError] = useState('');

  const loadTask = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getTaskById(id);
      setTask(data.task);
      if (data.task.aiSummary) {
        setSummary(data.task.aiSummary);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load task details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await updateTask(id, { status: newStatus });
      setTask(res.task);
      setBanner(`Status updated to ${newStatus}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update status.');
    }
  };

  const processFileUpload = async (file) => {
    setUploadError('');
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      setUploadError('Only PNG, JPG, JPEG, and PDF files are allowed.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError('Maximum file size is 5 MB.');
      return;
    }

    setUploading(true);
    try {
      const res = await uploadTaskAttachment(id, file);
      setTask(res.task);
      setBanner(`Uploaded "${file.name}" to Cloudinary.`);
    } catch (err) {
      setUploadError(
        err.response?.data?.message || 'Attachment upload failed.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAttachment = async () => {
    if (!attachmentToRemove) return;
    setRemovingAtt(true);
    try {
      const res = await deleteTaskAttachment(id, attachmentToRemove._id);
      setTask(res.task);
      setAttachmentToRemove(null);
      setBanner('Attachment removed.');
    } catch (err) {
      setUploadError(err.response?.data?.message || 'Failed to remove attachment.');
    } finally {
      setRemovingAtt(false);
    }
  };

  const handleDeleteTask = async () => {
    setDeletingTask(true);
    try {
      await deleteTask(id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task.');
      setConfirmDeleteOpen(false);
    } finally {
      setDeletingTask(false);
    }
  };

  const handleSummarize = async () => {
    setSummaryError('');
    if (!task?.description || task.description.trim().length < 5) {
      setSummaryError('Add a task description (at least 5 characters) before summarizing.');
      return;
    }
    setSummarizing(true);
    try {
      const res = await summarizeTask({
        taskId: task._id,
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: task.status,
      });
      setSummary(res.summary);
      setSummaryMeta(`Generated via ${res.provider} (${res.model})`);
    } catch (err) {
      setSummaryError(
        err.response?.data?.message || 'Unable to generate AI summary.'
      );
    } finally {
      setSummarizing(false);
    }
  };

  const handleAskDocuments = async (e) => {
    e.preventDefault();
    setAskError('');
    if (!question.trim() || question.trim().length < 3) {
      setAskError('Please enter a question (at least 3 characters).');
      return;
    }
    setAsking(true);
    try {
      const res = await askDocuments({
        taskId: task._id,
        question: question.trim(),
      });
      setAskResult(res);
    } catch (err) {
      setAskError(err.response?.data?.message || 'Unable to answer question.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#203E63]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Tasks
          </Link>

          {task && (
            <div className="flex items-center gap-2">
              <Link
                to={`/tasks/${task._id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </Link>
              {user?.role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              )}
            </div>
          )}
        </div>

        {banner && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-medium text-[#203E63] flex items-center justify-between">
            <span>{banner}</span>
            <button
              type="button"
              onClick={() => setBanner('')}
              className="text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#203E63]" />
            <span className="text-sm">Loading task details...</span>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : (
          /* Two-column layout matching Screen D */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Main Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900">{task.title}</h1>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                    </div>
                  </div>
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#203E63] focus:outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <div>
                      <span className="text-slate-400 block">Due date</span>
                      <span className="font-semibold text-slate-800">
                        {formatDueShort(task.dueDate)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <UserIcon className="h-4 w-4 text-slate-400" />
                    <div>
                      <span className="text-slate-400 block">Assigned to</span>
                      <span className="font-semibold text-slate-800">
                        {task.assignedTo?.name || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <UserIcon className="h-4 w-4 text-slate-400" />
                    <div>
                      <span className="text-slate-400 block">Created by</span>
                      <span className="font-semibold text-slate-800">
                        {task.createdBy?.name || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Description
                  </h2>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {task.description || 'No description provided for this task.'}
                  </p>
                </div>

                <p className="text-[11px] text-slate-400">
                  Created {formatFullDateTime(task.createdAt)} · Updated{' '}
                  {formatFullDateTime(task.updatedAt)}
                </p>
              </div>

              {/* Attachments Card matching Screen D */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Attachments</h2>
                  <span className="text-xs text-slate-400">
                    {task.attachments?.length || 0} file(s)
                  </span>
                </div>

                {task.attachments?.length > 0 && (
                  <div className="space-y-2.5">
                    {task.attachments.map((att) => (
                      <div
                        key={att._id}
                        className="rounded-lg border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="h-4 w-4 text-[#203E63] shrink-0" />
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm font-medium text-slate-800 hover:text-[#203E63] hover:underline truncate"
                          >
                            {att.filename}
                          </a>
                          <span className="text-xs text-slate-400 shrink-0">
                            {formatFileSize(att.size)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-[#203E63]"
                            title="View / Download"
                          >
                            <Download className="h-4 w-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setAttachmentToRemove(att)}
                            className="rounded-md p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                            title="Remove attachment"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Dropzone matching Screen D */}
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragActive(false);
                    const file = e.dataTransfer.files?.[0];
                    processFileUpload(file);
                  }}
                  className={`block rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition ${
                    dragActive
                      ? 'border-[#203E63] bg-blue-50/50'
                      : 'border-slate-300 hover:border-[#203E63]/60 bg-slate-50/60'
                  }`}
                >
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.pdf"
                    disabled={uploading}
                    onChange={(e) => {
                      processFileUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  {uploading ? (
                    <div className="flex items-center justify-center gap-2 text-sm text-[#203E63]">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Uploading to Cloudinary...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-slate-500">
                      <Upload className="h-5 w-5 text-[#203E63]" />
                      <span className="text-xs font-medium">
                        Drop PNG / JPG / PDF here (max 5 MB)
                      </span>
                    </div>
                  )}
                </label>

                {uploadError && (
                  <p className="text-xs font-medium text-red-600">{uploadError}</p>
                )}
              </div>
            </div>

            {/* Right AI Column matching Screen D */}
            <div className="lg:col-span-5 space-y-6">
              {/* AI Summary Panel */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">AI summary</h2>
                  <Sparkles className="h-4 w-4 text-[#203E63]" />
                </div>

                <button
                  type="button"
                  onClick={handleSummarize}
                  disabled={summarizing}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#203E63] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162C47] transition disabled:opacity-60 cursor-pointer"
                >
                  {summarizing && <Loader2 className="h-4 w-4 animate-spin" />}
                  {summarizing ? 'Summarising...' : 'Summarise'}
                </button>

                {summaryError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {summaryError}
                  </div>
                )}

                {summary ? (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2">
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {summary}
                    </p>
                    {summaryMeta && (
                      <p className="text-[11px] text-slate-400">{summaryMeta}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Click Summarise to generate a concise AI summary from this task&apos;s
                    description.
                  </p>
                )}
              </div>

              {/* Ask Your Documents Panel */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">Ask your documents</h2>

                <form onSubmit={handleAskDocuments} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Question"
                    className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#203E63] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={asking}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#203E63] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162C47] transition disabled:opacity-60 cursor-pointer"
                  >
                    {asking && <Loader2 className="h-4 w-4 animate-spin" />}
                    Ask
                  </button>
                </form>

                {askError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {askError}
                  </div>
                )}

                {askResult ? (
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {askResult.answer}
                    </p>
                    {askResult.sources?.length > 0 && (
                      <p className="text-xs text-slate-500 pt-1">
                        <strong>Sources:</strong> {askResult.sources.join(', ')}
                      </p>
                    )}
                    {askResult.limitationNote && (
                      <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                        {askResult.limitationNote}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Ask a question about uploaded PDF documents or this task&apos;s
                    details.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(attachmentToRemove)}
        title="Remove Attachment"
        message={`Remove "${attachmentToRemove?.filename}" from this task?`}
        confirmLabel="Remove"
        loading={removingAtt}
        onCancel={() => setAttachmentToRemove(null)}
        onConfirm={handleRemoveAttachment}
      />

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${task?.title}"?`}
        confirmLabel="Delete Task"
        loading={deletingTask}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteTask}
      />
    </WorkspaceLayout>
  );
};

export default TaskDetailsPage;

