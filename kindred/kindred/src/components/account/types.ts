export interface Conn { id: string; kind: "EMAIL" | "CALENDAR"; provider: "google" | "microsoft"; email: string; status: string }
export interface Group { id: string; name: string; category: string }
export interface Account {
  user: {
    email: string; name: string | null; displayName: string | null; orgName: string | null; provider: string; hasPassword: boolean;
    affinityEnabled: boolean; weeklyGoal: number; goalMetric: string; dailyLimit: number; sendVia: string; includeBookingLink: boolean; testEmail: string | null; sendMode: string;
    timezone: string; bookingUrl: string; deactivatedAt: string | null; deletionScheduledAt: string | null;
  };
  connections: Conn[];
  availability: { weekday: number; startMin: number; endMin: number }[];
  groups: Group[];
  providers: { google: boolean; microsoft: boolean };
  weekly: { sent: number; booked: number; goal: number; metric: string };
}
export interface SectionProps { acct: Account; reload: () => Promise<void> }
