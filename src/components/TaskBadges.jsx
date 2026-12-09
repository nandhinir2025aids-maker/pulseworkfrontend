export const StatusBadge = ({ status }) => {
  const styles = {
    Pending: 'bg-slate-600 text-white',
    'In Progress': 'bg-[#203E63] text-white',
    Completed: 'bg-emerald-700 text-white',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${
        styles[status] || 'bg-slate-600 text-white'
      }`}
    >
      {status}
    </span>
  );
};

export const PriorityBadge = ({ priority }) => {
  const styles = {
    Low: 'bg-slate-100 text-slate-700 border border-slate-200',
    Medium: 'bg-amber-600 text-white',
    High: 'bg-red-700 text-white',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${
        styles[priority] || 'bg-amber-600 text-white'
      }`}
    >
      {priority}
    </span>
  );
};

