export function SkeletonCards({ count = 4, height = "h-[92px]" }: { count?: number; height?: string }) {
  return <div aria-busy="true" aria-label="Loading" className="space-y-3">{Array.from({ length: count }, (_, i) => <div key={i} className={`skeleton ${height}`} />)}</div>;
}
