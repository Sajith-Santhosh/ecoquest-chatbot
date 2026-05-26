export function StatPill({ icon, label, value }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border-2 bg-white px-3 py-2 shadow-[0_4px_0_#e5e7eb]">
      {icon}
      <div>
        <p className="text-sm font-black leading-none text-emerald-800">{value}</p>
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      </div>
    </div>
  );
}
