#!/usr/bin/env node
// Security scan runner: gitleaks (secrets) + semgrep (custom rules).
// Report-only by default. Missing tools are reported honestly as
// NOT INSTALLED (never PASS); pass --strict to fail when a tool is missing
// or a scan finds something. Install pinned versions only (docs/96).
import { spawnSync } from "node:child_process";

const strict = process.argv.includes("--strict");
let failed = false;

function run(name, cmd, args) {
  const probe = spawnSync(cmd, ["--version"], { encoding: "utf8" });
  if (probe.error) {
    console.log(`${name}: NOT INSTALLED — scan NOT TESTED`);
    if (strict) failed = true;
    return;
  }
  console.log(`${name}: ${(probe.stdout || probe.stderr || "").trim().split("\n")[0]}`);
  const res = spawnSync(cmd, args, { stdio: "inherit" });
  if (res.status !== 0) {
    console.log(`${name}: findings or error (exit ${res.status})`);
    failed = true;
  } else {
    console.log(`${name}: clean`);
  }
}

run("gitleaks", "gitleaks", [
  "detect", "--config", ".gitleaks.toml", "--redact", "--no-banner",
]);
run("semgrep", "semgrep", [
  "--config", ".semgrep/agentluice.yml", "--error", "--quiet",
  "src", "scripts", "prisma",
]);

if (failed) process.exit(1);
console.log("security-scan: done (missing tools above mean NOT TESTED, not PASS)");
