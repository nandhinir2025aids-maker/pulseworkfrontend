const SystemBanner = () => {
  const envLabel = import.meta.env.MODE || 'development';

  return (
    <header className="w-full bg-white border-b border-slate-200 px-6 py-2.5 flex items-center justify-between">
      <div className="text-xs sm:text-sm text-slate-600 font-medium">
        <span className="text-[#203E63] font-semibold">SystemBanner:</span>{' '}
        PulseWorks AI <span className="text-slate-400 mx-1">|</span> {envLabel}
      </div>
      <span className="hidden sm:inline-block text-xs text-slate-400">
        Secure Enterprise Workspace
      </span>
    </header>
  );
};

export default SystemBanner;

