import { STATUS_LABELS } from "@/lib/constants";

const TONE: Record<string, string> = {
  COMPLETED: "bg-emerald-100 text-emerald-800", BOOKED: "bg-emerald-100 text-emerald-800", BOUNCED: "bg-red-100 text-red-700",
  SCHEDULED: "bg-amber-100 text-amber-800", SENT: "bg-sky-100 text-sky-800", FOLLOWUP_ACTIVE: "bg-sky-100 text-sky-800",
};
export default function StatusChip({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${TONE[status] ?? "bg-periwinkle-100 text-royal-dark"}`}>{STATUS_LABELS[status] ?? status}</span>;
}
