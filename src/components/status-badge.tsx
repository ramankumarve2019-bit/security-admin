import * as React from "react";
import { Badge } from "@/components/ui/badge";

type Tone = "success" | "warning" | "danger" | "info" | "primary" | "neutral" | "default";

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  // generic
  ACTIVE: { label: "Active", tone: "success" },
  INACTIVE: { label: "Inactive", tone: "neutral" },
  DELETED: { label: "Deleted", tone: "neutral" },
  PENDING: { label: "Pending", tone: "warning" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  DRAFT: { label: "Draft", tone: "neutral" },
  PUBLISHED: { label: "Published", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },

  // employees
  SUSPENDED: { label: "Suspended", tone: "danger" },
  RESIGNED: { label: "Resigned", tone: "neutral" },
  TERMINATED: { label: "Terminated", tone: "danger" },
  RETIRED: { label: "Retired", tone: "neutral" },

  // applications
  SUBMITTED: { label: "Submitted", tone: "info" },
  UNDER_REVIEW: { label: "Under review", tone: "warning" },
  DOCUMENTS_REQUIRED: { label: "Documents required", tone: "warning" },
  SHORTLISTED: { label: "Shortlisted", tone: "primary" },
  INTERVIEW_SCHEDULED: { label: "Interview scheduled", tone: "primary" },
  JOINED: { label: "Joined", tone: "success" },

  // contracts
  EXPIRED: { label: "Expired", tone: "danger" },
  RENEWED: { label: "Renewed", tone: "success" },

  // assignments
  SCHEDULED: { label: "Scheduled", tone: "info" },
  RELIEVED: { label: "Relieved", tone: "neutral" },
  REPLACED: { label: "Replaced", tone: "warning" },
  TRANSFERRED: { label: "Transferred", tone: "info" },

  // rosters
  VACANT: { label: "Vacant", tone: "danger" },
  LEAVE: { label: "On leave", tone: "warning" },
  ASSIGNED: { label: "Assigned", tone: "success" },

  // attendance
  PRESENT: { label: "Present", tone: "success" },
  ABSENT: { label: "Absent", tone: "danger" },
  LATE: { label: "Late", tone: "warning" },
  EARLY_DEPARTURE: { label: "Early departure", tone: "warning" },
  HALF_DAY: { label: "Half day", tone: "warning" },
  ON_LEAVE: { label: "On leave", tone: "info" },
  WEEKLY_OFF: { label: "Weekly off", tone: "neutral" },
  HOLIDAY: { label: "Holiday", tone: "neutral" },

  // corrections
  REQUESTED: { label: "Requested", tone: "info" },

  // payroll
  PROCESSED: { label: "Processed", tone: "info" },
  PAID: { label: "Paid", tone: "success" },

  // invoices / payments
  ISSUED: { label: "Issued", tone: "info" },
  SENT: { label: "Sent", tone: "info" },
  PARTIALLY_PAID: { label: "Partially paid", tone: "warning" },
  OVERDUE: { label: "Overdue", tone: "danger" },
  PARTIAL: { label: "Partial", tone: "warning" },
  FAILED: { label: "Failed", tone: "danger" },
  REFUNDED: { label: "Refunded", tone: "neutral" },

  // incidents
  OPEN: { label: "Open", tone: "danger" },
  UNDER_INVESTIGATION: { label: "Under investigation", tone: "warning" },
  RESOLVED: { label: "Resolved", tone: "success" },
  CLOSED: { label: "Closed", tone: "neutral" },
  ESCALATED: { label: "Escalated", tone: "danger" },
  IN_PROGRESS: { label: "In progress", tone: "warning" },
  DISMISSED: { label: "Dismissed", tone: "neutral" },

  // clients
  PROSPECT: { label: "Prospect", tone: "info" },
};

export function StatusBadge({
  status,
  label,
  tone,
}: {
  status: string;
  label?: string;
  tone?: Tone;
}) {
  const entry = STATUS_MAP[status];
  return (
    <Badge variant={tone ?? entry?.tone ?? "default"}>
      {label ?? entry?.label ?? status.replace(/_/g, " ")}
    </Badge>
  );
}

export function severityTone(severity: string): Tone {
  switch (severity) {
    case "CRITICAL":
    case "HIGH":
      return "danger";
    case "MEDIUM":
      return "warning";
    default:
      return "neutral";
  }
}
