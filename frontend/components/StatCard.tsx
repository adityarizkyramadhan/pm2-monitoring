import clsx from 'clsx';

export default function StatCard({
  label, value, hint, accent,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  accent?: 'emerald' | 'red' | 'amber' | 'sky' | 'indigo';
}) {
  return (
    <div className="card p-4">
      <div className="text-xs uppercase tracking-wide text-fg-muted">{label}</div>
      <div className={clsx(
        'text-2xl font-semibold mt-1 tabular-nums',
        accent === 'emerald' && 'text-emerald-500',
        accent === 'red' && 'text-red-500',
        accent === 'amber' && 'text-amber-500',
        accent === 'sky' && 'text-sky-500',
        accent === 'indigo' && 'text-indigo-500',
      )}>{value}</div>
      {hint && <div className="text-xs text-fg-muted mt-1">{hint}</div>}
    </div>
  );
}
