import { db } from "@/lib/db";
import { can, STAFF_ROLES, type Permission } from "@/lib/rbac";
import { assigneeLabel } from "@/lib/revenue";

/* Assignee picker shared by Delivery and the client profile, copying the
   Support triage pattern: the stored value is a staff email (or "" for
   unassigned), the label is "Name (ROLE)" so no raw email is shown, and a
   legacy free-text value is kept as its own option so saving another field
   never silently wipes the current assignee. Only staff who can actually
   work the item (the given edit permission) are offered. The server
   actions still accept the same `assignee` field as before — this is a
   form-UI change only, no behaviour or permission change. */

export type AssignableStaff = { name: string; email: string; role: string };

export async function loadAssignableStaff(permission: Permission): Promise<AssignableStaff[]> {
  const rows = await db.user.findMany({
    where: { role: { in: STAFF_ROLES }, disabled: false },
    select: { name: true, email: true, role: true },
    orderBy: { name: "asc" },
  });
  return rows.filter((u) => can(u.role, permission));
}

export function AssigneeSelect({
  staff, value = "", id, className, ariaLabel = "Assignee",
}: {
  staff: AssignableStaff[];
  value?: string;
  id?: string;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <select id={id} name="assignee" defaultValue={value} aria-label={ariaLabel} className={className}>
      <option value="">Unassigned</option>
      {value && !staff.some((u) => u.email === value) && (
        <option value={value}>{assigneeLabel(value)} (current)</option>
      )}
      {staff.map((u) => (
        <option key={u.email} value={u.email}>{u.name} ({u.role})</option>
      ))}
    </select>
  );
}
