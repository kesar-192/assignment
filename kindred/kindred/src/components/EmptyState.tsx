export default function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="grid place-items-center px-6 py-14 text-center">
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true" className="mb-4 text-periwinkle-400">
        <circle cx="17" cy="22" r="11" stroke="currentColor" strokeWidth="2" />
        <circle cx="27" cy="22" r="11" stroke="currentColor" strokeWidth="2" opacity=".55" />
      </svg>
      <p className="font-serif text-xl">{title}</p>
      {body && <p className="muted mt-1.5 max-w-sm">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
