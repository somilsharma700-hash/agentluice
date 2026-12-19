# 79 — Vercel skills intake + proof of use (2026-12-19)

## Source
- Repo: vercel-labs/agent-skills, commit 18e8440f (2026-12-11)
- Skills present: react-best-practices, web-design-guidelines,
  composition-patterns, react-view-transitions, deploy-to-vercel,
  vercel-cli-with-tokens, vercel-optimize, writing-guidelines,
  react-native-skills

## Licence score (Blueprint rubric /100)
- Relevance 18/20 (Next.js app, exact stack)
- Code quality 13/15 (text rules, pinned web-guidelines snapshot+SHA)
- Maintenance 14/15 (commit 2026-12-11, active)
- Security 10/15 (deploy/token skills touch credentials — REJECTED;
  writing-guidelines fetches unpinned rules — REJECTED)
- Docs/tests 8/10
- Compatibility 10/10 (Agent Skills format)
- Licence 6/10 (MIT stated README + frontmatter, NO LICENSE file)
- Community 5/5
- **Total 84/100 — Adapt selected, do not integrate wholesale**

## Decision
- ADAPT: react-best-practices + web-design-guidelines method into own
  skill `~/workspace/custom-skills/vercel_nextjs_performance/SKILL.md`
  (own words, no scripts copied). Execution-risk check blocked direct
  install/copy of cloned content; adaptation is the safe route and
  matches skill_intake_security guidance.
- REJECT: deploy-to-vercel (auto-deploy vs bundle gate),
  vercel-cli-with-tokens (credential handling), writing-guidelines
  (unpinned network fetch), react-native (wrong platform).

## Proof of use — DB journey audit (priority)
Applied waterfall rule to journey code:
- Dashboard page: 9 independent reads already Promise.all ✓
- Dashboard layout, domain, builder, service, home, template detail:
  Promise.all present ✓ (grep evidence 2026-12-19)
- lucide-react imported in 34 files → optimizePackageImports already
  added by performance team (next.config.ts, uncommitted) ✓
- Root blocker unchanged: live DB sqlite-preview; perf rules cannot
  fix session loss. Permanent Neon Postgres = priority 1, parent
  browser task connecting under somilsharma700 account.
- Hydration #418: skill says suppress only proven mismatches — root
  fix owed, no suppress hack applied.

## NOT TESTED
- Live perf after bundle deploy; authenticated journey on Postgres.
