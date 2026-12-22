-- Support triage (SQLite twin of the Postgres migration).
ALTER TABLE "SupportTicket" ADD COLUMN "priority" TEXT NOT NULL DEFAULT 'MEDIUM';
ALTER TABLE "SupportTicket" ADD COLUMN "assignee" TEXT NOT NULL DEFAULT '';
