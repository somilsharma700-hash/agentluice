# Persona P0 round (user-type mistakes, khud nikali)
Base live b2bc082; every edited file remote-hash verified before edit (admin/page fetched from remote main, MFA banner preserved).
Fixed:
- Deliverable status truth: CRM/Client360/Delivery select shows current APPROVED/CHANGES_REQUESTED/DELIVERED; unchanged Save is a no-op (backend allows current client-decision status, transitions unchanged); Client360 lead QUALIFIED/PROPOSAL options restored.
- Blind destructive buttons: Cancel order, Refund & revoke, Void invoice (only when VOID chosen), Release/Deactivate domain, Disable staff/client, Reset 2FA, Set password, Switch off 2FA — confirm with entity name + consequence.
- Clients filter in DB query (active/no-plan/expiring/disabled) so pagination + chip counts are honest; demo paid partitioned from "Paid total (real)" in Clients + Client360, labelled excluded.
- Role render: CRM tabs + Export CSV hidden without permission; domain/deliverable actions hidden without edit/delete permission; Settings Connections & database only with settings:view.
- Overview queue doors exact: follow-ups overdue view, domains tab, expiring-soon filter.
- Natural URLs /website /social /services /samples redirect instead of 404; MFA "coming soon" copy removed.
Not done (honest): forgot-password dead end needs email provider + contact number (owner-deferred, no fake number); remaining P1/P2 from persona hunt report next slices; authenticated phone visual NOT TESTED.
Tests: tsc clean, next build PASS, security-regression 55/55.
Independent checker round: CHANGES_REQUESTED invalid QUEUED option removed (CRM/Client360); Client360 disable confirm now names client+email; Overview Domains door pending-filtered (ds=pending) and Expiring count = unique clients matching clients filter, with Expiring chip+count on Clients.
