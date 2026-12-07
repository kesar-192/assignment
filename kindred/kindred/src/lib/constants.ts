export const FACT_LABELS: Record<string, string> = {
  UNIVERSITY: "University",
  MAJOR: "Degree / major",
  HIGH_SCHOOL: "High school",
  HOMETOWN: "Hometown",
  NATIONALITY: "Nationality",
  INTEREST: "Interest",
  COMPANY: "Past company",
  ROLE: "Past role",
  SKILL: "Skill",
  GROUP: "Group",
};

export const STATUSES = ["NEW", "DRAFTED", "SCHEDULED", "SENT", "FOLLOWUP_ACTIVE", "BOOKED", "COMPLETED", "BOUNCED"] as const;
export const STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  DRAFTED: "Drafted",
  SCHEDULED: "Scheduled",
  SENT: "Sent",
  FOLLOWUP_ACTIVE: "Follow-up active",
  BOOKED: "Booked",
  COMPLETED: "Completed",
  BOUNCED: "Bounced",
};

export const TEMPLATE_KINDS = ["INITIAL", "FOLLOWUP_1", "FOLLOWUP_2", "FOLLOWUP_3", "THANKS", "SIGNATURE"] as const;
export const TEMPLATE_LABELS: Record<string, string> = {
  INITIAL: "Initial outreach",
  FOLLOWUP_1: "Follow-up 1 (day 7)",
  FOLLOWUP_2: "Follow-up 2 (day 14)",
  FOLLOWUP_3: "Follow-up 3 (day 21)",
  THANKS: "Thank-you note",
  SIGNATURE: "Global signature",
};
