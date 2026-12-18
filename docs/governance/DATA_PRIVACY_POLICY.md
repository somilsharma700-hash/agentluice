# AgentLuice — Data Privacy Policy

Status: **Binding internal policy for Phase 1 development; customer-facing privacy notice must be derived from this and reviewed by a qualified Indian lawyer/CA before public launch. This document is not legal advice.**
Owners: Security Engineer + Product Manager (policy), Database Engineer (retention/deletion implementation), QA Engineer (evidence).
Companion: `docs/governance/SECURITY_POLICY.md`. Governing scope: `docs/11-engineering-operating-instructions.md`.

Plain-language summary: customers will trust AgentLuice with unpublished business ideas. We collect the minimum needed to run the consultation, we never sell it, we never use one customer's ideas to help another, the customer can see/export/delete their data, and admin access to private content is exceptional, purposeful and logged.

---

## 1. Roles and legal framing (India, DPDP-aware)

- AgentLuice (the operating entity, to be confirmed by owner) acts as **Data Fiduciary** for customer account/workspace data under India's Digital Personal Data Protection Act, 2023 (DPDP Act); the customer is the **Data Principal**. Vendors that process data for us (hosting, database, AI provider, email) are **Data Processors** and must be under contract (§9).
- Processing grounds relied on: consent (account creation, AI consultation, optional communications) and legitimate uses recognised by the DPDP Act where applicable (e.g. security, fraud prevention, legal compliance). The exact notice/consent text, grievance mechanism and any Significant Data Fiduciary assessment require lawyer review before launch; DPDP rules/commencement timelines must be re-checked at launch, not assumed from this document.
- Customers are businesses/individuals developing ideas. Phase 1 is not directed at children; accounts for users under 18 require verifiable guardian consent under DPDP or must be refused — owner decision recorded before launch. Do not knowingly collect children's data in Phase 1.
- Privacy by design: every new feature/data field needs a recorded purpose in §3 before it is built. "Might be useful later" is not a purpose.

## 2. Principles (non-negotiable)

1. **Minimum collection.** Ask only what the consultation/account needs. No long sign-up interrogation; profile fields are optional unless required for security/billing readiness.
2. **Purpose limitation.** Data collected for consultation is used for that customer's consultation, support they request, security, and service improvement in aggregated/anonymised form only — never sold, never used for advertising profiles, never shared across customers.
3. **No cross-customer learning on private content.** One customer's ideas/conversations/briefs must never appear in, or influence, another customer's AI output. Model/provider training on customer content is prohibited unless the customer gives separate, explicit, revocable opt-in consent (not bundled with sign-up) — default is **no training use**, enforced contractually with the AI provider (§8).
4. **Customer control.** View, correct, export and delete (§6) are product features with tests, not manual favours.
5. **Transparency.** Clear notice of what is collected, why, which processors/AI provider receive it, retention, and rights — in simple language (English + Hindi summary recommended for the target customer).
6. **Security is a privacy control.** Encryption in transit/at rest, RLS tenant isolation, purpose-based admin access and audit logging per SECURITY_POLICY.md.

## 3. Data inventory: what we collect and why

| Data | Examples | Purpose | Required? | Notes |
|---|---|---|---|---|
| Account identity | Name, email, password hash | Login, account recovery, communication | Email + password required; name minimal | Password only as bcrypt hash; never visible to admin |
| Optional profile | Phone, business name, city, language preference | Support, consultation relevance | Optional | Do not block sign-up on these |
| Idea workspace | Title, status, timestamps | Organise multiple ideas | Created by customer | One workspace = one idea context |
| Conversation | Customer messages, AI replies, timestamps | Consultation continuity | Core feature | Private content; admin metadata-only by default |
| Memory/context facts | Structured facts AI should remember (customer-visible/editable) | Avoid repeat questions, consistency | Core feature | Customer can view/edit/delete each fact |
| Business brief + versions | Structured sections, edit history | Main deliverable | Core feature | Every version retained until deletion (§5) |
| Recommendations | AI suggestions, reasons, accept/dismiss | Next-step guidance | Core feature | Linked to brief version |
| Support escalation | Ticket, customer message, context snapshot customer approved, admin replies | Human help | Only when customer asks | Snapshot is explicit, not standing access |
| AI usage metadata | Model/prompt version, tokens, cost estimate, latency, status, workspace/user IDs | Cost control, debugging, billing readiness | Automatic | Metadata only; content stays in workspace records |
| Security/audit logs | Login events, admin actions, access purpose, IP hash, request ID | Security, accountability | Automatic | No passwords/tokens/content in logs |
| Device/session | Session token hash, coarse device label, timestamps | Session management/revocation | Automatic | See retention §5 |
| Cookies | Session cookie only in Phase 1 | Authentication | Essential | No advertising/tracking cookies in Phase 1; any analytics addition needs notice/consent review |
| Payment data | — | — | **Not collected in Phase 1** | Payments out of scope (doc 11); adding them needs policy revision + PCI-scope review |
| Uploaded files | — | — | **Not collected in Phase 1** | Uploads out of scope unless approved change; then SECURITY_POLICY §6.3 + inventory update first |

Data we must **not** collect in Phase 1: government IDs, financial account details, precise location, contacts/address book, social-media credentials, other customers' information, sensitive personal data categories (health, religion, caste, political views, biometrics) — if a customer volunteers such details inside a conversation, treat as private content, do not extract into profile/memory unless directly relevant and customer-visible.

Legacy data note: the repository's previous product collected inquiries (name/phone/email/business/message) and commerce records. That data model is out of Phase 1 scope; any real legacy records must be inventoried, access-restricted, and deleted or migrated under owner instruction — never silently carried into the AI platform or used for AI context.

## 4. Consent and notice

- At sign-up, present a short, plain-language notice: what AgentLuice does, what data is collected, that conversations are processed by an AI provider (named once selected), retention summary, rights, and grievance contact. Consent is specific and recorded (timestamp, notice version, account).
- Separate, unticked opt-ins for: marketing communications, product research interviews, any AI-training use (default off; §2.3). Refusing optional consent must not degrade the core service.
- Material changes to purposes/processors require updated notice and, where DPDP requires, fresh consent before the new processing.
- AI transparency in-product: label AI-generated content, state limitations (AI can be wrong; verify important decisions), show when fallback/non-AI mode is active. Never present AI output as human advice or verified fact.

## 5. Retention schedule

Retention is enforced by automated jobs + tests, not intentions. Defaults below require owner/lawyer confirmation before launch; shorter is preferred.

| Data | Retention | Then |
|---|---|---|
| Account + workspaces + conversations + memory + briefs/versions + recommendations | While account active | On deletion request: §6.3 |
| Deleted workspace (customer action) | 30-day recoverable trash, clearly shown | Permanent deletion incl. versions/memory |
| Support tickets + snapshots | 2 years after closure (dispute/quality) | Delete or anonymise |
| AI usage metadata | 24 months (cost/billing readiness), then aggregate-only | Delete row-level records |
| Security/audit logs | 12 months online, then archive/delete per legal advice | Audit integrity preserved while retained |
| Sessions | Until expiry/revocation + 30 days metadata | Delete |
| Password-reset tokens | ≤ 60 minutes, single-use | Delete on use/expiry |
| Backups | Rolling window ≤ 35 days (provider PITR/snapshots) | Expire automatically; deletions propagate within backup window (§6.3) |
| Inquiry/legacy data | Only if owner instructs retention with purpose | Otherwise delete |
| Demo/seed data | Local/dev only | Never in production |

Legal holds: if data must be preserved for a legal obligation/dispute, restrict access, record reason/expiry, and inform the customer unless legally prohibited.

## 6. Customer rights: access, correction, export, deletion

### 6.1 Access and correction
- Customer can view account data, workspaces, conversations, memory facts, briefs/versions, recommendations and support history in-product. Memory/profile/brief correction is self-service and versioned where applicable.
- Formal access requests (email/grievance channel) answered within DPDP timelines (confirm current statutory period with lawyer; internal target ≤ 15 days). Identity verification proportionate — never demand government ID by default.

### 6.2 Export
- One-click export per workspace and full-account export: brief (Markdown + JSON), conversation transcript, memory facts, recommendations, support history, usage summary. Export generation is owner-scoped, rate-limited, audit-logged, delivered via authenticated download (expiring link), never emailed as an unprotected attachment by default.
- Export format must be usable without AgentLuice (no lock-in by obscurity).

### 6.3 Deletion / erasure
- Customer can delete a workspace (§5 trash) and delete the account. Account deletion: confirm identity, warn about export first, then delete/anonymise account, workspaces, conversations, memory, briefs/versions, recommendations, sessions and tokens across primary DB and processors (§9 deletion requests).
- Exceptions kept only where legally required (e.g. audit/security logs, financial records if payments ever added): minimise, restrict, record basis, delete when basis expires. Explain exceptions to the customer in plain language.
- Backups: deleted data expires from backups within the §5 window; backups are never restored into production in a way that resurrects deleted accounts without re-applying deletions (restore procedure includes deletion replay/check).
- Deletion is verified by tests: after deletion, customer/admin/API/RLS queries return nothing for that owner, export is empty, AI context contains nothing.

### 6.4 Grievance and consent withdrawal
- Named grievance contact/channel published in the privacy notice (owner to appoint; placeholder must not launch). Acknowledge promptly, resolve within statutory timeline, log outcome.
- Withdrawal of consent stops future optional processing; core-service consent withdrawal leads to account closure path with export offer. Withdrawal must be as easy as giving consent.

## 7. Admin and internal access privacy

- Admin default view = metadata/aggregates. Reading conversation/brief/memory content requires purpose + ticket/consent/incident reference, is time-boxed, and is audit-logged before access (SECURITY_POLICY §7).
- No admin bulk export of customer content in Phase 1. No copying customer ideas into personal notes, chats, prompts for other customers, marketing material or case studies without explicit written customer consent.
- Support staff/agents see only the ticket + approved snapshot. AI prompt/model admins see configuration and aggregate quality metrics, not private content, unless a purpose-logged quality review with customer consent or anonymised samples is approved.
- Internal access reviews quarterly: who has which admin role, dormant accounts removed, audit-log sampling for purpose compliance.

## 8. AI processing privacy

- Before real AI launch, record: provider, model(s), data sent (current workspace context only), provider retention/training terms, sub-processors, region/cross-border transfer, and DPA. **Contract must state: no training on customer content, defined retention (zero/shortest available), deletion on request, security controls.** If the provider cannot commit, it is not approved for real customer content.
- Context minimisation: summaries + relevant memory instead of full history where quality allows; never send other customers'/workspaces' data, secrets, or admin data.
- Prompt-injection and leakage controls per SECURITY_POLICY §8; AI output about a customer must never reference another customer.
- Quality evaluation uses synthetic or explicitly consented/anonymised examples by default — not silent mining of private conversations.
- If no AI provider is configured, fallback mode is labelled and processes data locally only; it must not be described as AI consultation.

## 9. Processors, sharing and transfers

- Maintain a current processor register: name, purpose, data categories, region, contract/DPA status, retention, deletion method. Indicative Phase 1 processors (confirm before launch): cloud hosting, PostgreSQL provider, AI provider, transactional email, error monitoring (metadata only), backup storage.
- Share only the minimum each processor needs; no sale of personal data; no advertising sharing. Disclosure to authorities only on valid legal process, reviewed, logged, and notified to the customer unless prohibited.
- Cross-border transfer: prefer India-region hosting/database where feasible; any transfer outside India assessed against DPDP restrictions/notifications current at launch and disclosed in the notice.
- Processor breach/deletion: contracts require prompt breach notice to us and deletion/return of data at termination.

## 10. Security safeguards (privacy-relevant)

Encryption in transit (TLS) and at rest (provider-managed keys minimum; customer-managed keys assessed for enterprise later), RLS tenant isolation, purpose-based admin access, audit logs, rate limiting, secret management, backup/restore drills — per SECURITY_POLICY.md. Privacy launch gates include the IDOR/RLS/admin-boundary/export/deletion tests in SECURITY_POLICY §12 plus §11 below.

## 11. Privacy test gates (evidence required)

1. Export test: workspace + account export contains exactly that customer's data, no other tenant's, in usable formats.
2. Deletion test: workspace and account deletion remove primary data, versions, memory, sessions; admin/API/RLS cannot retrieve; backup-expiry procedure documented and drill-checked.
3. Consent test: optional consents default off, refusal does not block core service, withdrawal stops optional processing, consent record stored with notice version.
4. Admin privacy test: metadata-only by default; content access without purpose denied; with purpose allowed + audit entry; bulk export unavailable.
5. AI context test: consultation for Workspace A contains no data from Workspace B or another customer, including after prompt-injection attempts.
6. Retention job test: expired sessions/tokens/trash/logs/usage are actually deleted/anonymised on schedule in a test environment.
7. Notice accuracy check: customer-facing notice matches §3 inventory, processors and retention as implemented — reviewed whenever features change.

## 12. Breach response (privacy duties)

On suspected personal-data breach: follow INCIDENT_RESPONSE.md; contain, preserve evidence, assess whose data/what categories, notify the Data Protection Board and affected Data Principals as DPDP requires (timelines/forms confirmed with lawyer at the time), offer protective guidance, record decisions. Do not delay notification for reputational reasons. Post-incident: corrective actions into risk register, policy updates, re-test.

## 13. Decisions required before launch

1. Operating legal entity, grievance officer/contact, privacy notice final text (lawyer review).
2. AI provider + DPA/training/retention/region terms; hosting/database regions.
3. Retention periods in §5 confirmation; children/under-18 policy.
4. Legacy inquiry/commerce data disposition.
5. Whether any analytics beyond essential cookies is introduced (default: no).
