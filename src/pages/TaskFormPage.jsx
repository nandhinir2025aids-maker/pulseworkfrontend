import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Paperclip, Upload, X } from 'lucide-react';
import WorkspaceLayout from '../layouts/WorkspaceLayout';
import {
  createTask,
  getTaskById,
  updateTask,
  uploadTaskAttachment,
} from '../services/taskService';
import { getUserDirectory } from '../services/userService';
import { useAuth } from '../hooks/useAuth';
import { formatDateInput, formatFileSize } from '../utils/formatters';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];

const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be 3-120 characters')
    .max(120, 'Title must be 3-120 characters'),
  description: z
    .string()
    .trim()
    .max(5000, 'Description cannot exceed 5000 characters')
    .optional()
    .default(''),
  status: z.enum(['Pending', 'In Progress', 'Completed']),
  priority: z.enum(['Low', 'Medium', 'High']),
  dueDate: z
    .string()
    .min(1, 'Due date is required')
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Please enter a valid due date'),
  assignedTo: z.string().optional().default(''),
});

const TaskFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [users, setUsers] = useState([]);
  const [pageLoading, setPageLoading] = useState(isEdit);
  const [serverError, setServerError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'Pending',
      priority: 'Medium',
      dueDate: '',
      assignedTo: '',
    },
  });

  useEffect(() => {
    const loadInitial = async () => {
      try {
        if (user?.role === 'ADMIN') {
          const dir = await getUserDirectory();
          setUsers(dir.users || []);
        }
        if (isEdit) {
          const data = await getTaskById(id);
          const t = data.task;
          reset({
            title: t.title || '',
            description: t.description || '',
            status: t.status || 'Pending',
            priority: t.priority || 'Medium',
            dueDate: formatDateInput(t.dueDate),
            assignedTo: t.assignedTo?._id || '',
          });
        }
      } catch (err) {
        setServerError(err.response?.data?.message || 'Failed to load task form.');
      } finally {
        setPageLoading(false);
      }
    };
    loadInitial();
  }, [id, isEdit, reset, user?.role]);

  const handleFileChange = (e) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError('Only PNG, JPG, JPEG, and PDF files are allowed.');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_SIZE) {
      setFileError('Maximum attachment size is 5 MB.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = {
        title: values.title,
        description: values.description,
        status: values.status,
        priority: values.priority,
        dueDate: values.dueDate,
        ...(user?.role === 'ADMIN' && {
          assignedTo: values.assignedTo || null,
        }),
      };

      const res = isEdit
        ? await updateTask(id, payload)
        : await createTask(payload);

      const savedTaskId = res.task._id;

      if (selectedFile) {
        try {
          await uploadTaskAttachment(savedTaskId, selectedFile);
        } catch (uploadErr) {
          navigate(`/tasks/${savedTaskId}`, {
            state: {
              bannerMessage: `Task saved, but attachment upload failed: ${
                uploadErr.response?.data?.message || uploadErr.message
              }`,
            },
          });
          return;
        }
      }

      navigate(`/tasks/${savedTaskId}`, {
        state: {
          bannerMessage: isEdit
            ? 'Task updated successfully.'
            : 'Task created successfully.',
        },
      });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Failed to save task.');
    }
  };

  return (
    <WorkspaceLayout>
      <div className="max-w-2xl mx-auto py-2">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <h1 className="text-xl font-bold text-slate-900 mb-6">
            {isEdit ? 'Edit Task' : 'New Task'}
          </h1>

          {pageLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#203E63]" />
              <span className="text-sm">Loading task...</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
              {/* Title */}
              <div>
                <label
                  htmlFor="title"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Title
                </label>
                <input
                  id="title"
                  type="text"
                  placeholder="Prepare Q4 financial report"
                  {...register('title')}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 transition ${
                    errors.title
                      ? 'border-red-500 focus:ring-red-200'
                      : 'border-slate-300 focus:border-[#203E63] focus:ring-[#203E63]/15'
                  }`}
                />
                {errors.title && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.title.message}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="description"
                  rows={4}
                  placeholder="Describe task objectives, deliverables, and context..."
                  {...register('description')}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 transition ${
                    errors.description
                      ? 'border-red-500 focus:ring-red-200'
                      : 'border-slate-300 focus:border-[#203E63] focus:ring-[#203E63]/15'
                  }`}
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.description.message}
                  </p>
                )}
              </div>

              {/* 3-Column Row matching Screen C: Status, Priority, Due date */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="status"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Status
                  </label>
                  <select
                    id="status"
                    {...register('status')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#203E63] focus:outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="priority"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="priority"
                    {...register('priority')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#203E63] focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dueDate"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Due date
                  </label>
                  <input
                    id="dueDate"
                    type="date"
                    {...register('dueDate')}
                    className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 focus:outline-none ${
                      errors.dueDate
                        ? 'border-red-500'
                        : 'border-slate-300 focus:border-[#203E63]'
                    }`}
                  />
                  {errors.dueDate && (
                    <p className="mt-1 text-xs text-red-600">{errors.dueDate.message}</p>
                  )}
                </div>
              </div>

              {/* Assign to User */}
              <div>
                <label
                  htmlFor="assignedTo"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Assign to user
                </label>
                {user?.role === 'ADMIN' ? (
                  <select
                    id="assignedTo"
                    {...register('assignedTo')}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#203E63] focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email}) — {u.role}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                    Assigned to you ({user?.name}). Only Admins can assign tasks to other
                    team members.
                  </div>
                )}
              </div>

              {/* Optional Attachment Upload */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Attachment (Optional · PNG, JPG, PDF max 5 MB)
                </label>
                <div className="rounded-lg border border-dashed border-slate-300 p-4 flex items-center justify-between gap-3 bg-slate-50/50">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#203E63] cursor-pointer hover:underline">
                    <Upload className="h-4 w-4" />
                    <span>{selectedFile ? 'Replace selected file' : 'Choose a file to attach'}</span>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  {selectedFile && (
                    <div className="flex items-center gap-2 text-xs text-slate-700">
                      <Paperclip className="h-3.5 w-3.5" />
                      <span className="truncate max-w-[180px]">{selectedFile.name}</span>
                      <span className="text-slate-400">
                        {formatFileSize(selectedFile.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
                {fileError && (
                  <p className="mt-1.5 text-xs text-red-600">{fileError}</p>
                )}
              </div>

              {serverError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {serverError}
                </p>
              )}

              {/* Footer Buttons matching Screen C */}
              <div className="pt-4 flex items-center justify-between">
                <Link
                  to={isEdit ? `/tasks/${id}` : '/dashboard'}
                  className="text-sm font-semibold text-slate-600 hover:text-slate-900 px-3 py-2"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#203E63] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162C47] transition disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? 'Saving...' : 'Save task'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};

export default TaskFormPage;

