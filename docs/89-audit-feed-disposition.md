# Audit feed disposition
Fixed: analytics RBAC (revenue/amounts invoices:view), gold brand SVGs overwritten blue mark,
CSV invoice columns gated, mistakes log.
Later (explicit): mustChangePassword API sweep (passkey already gated; full API audit pending),
parallel checkout unique pending-order constraint (needs migration+race test),
admin override status guard audit, knip dead-code deletion (~900 lines consultant/ai — consultant
is imported by ai.ts/admin-metrics, NOT safe blind delete), duplicate palettes merge,
invoice PDF logo, container alignment sweep. Test-payments flag: ALLOW_TEST_PAYMENTS=1 live
by owner order until Razorpay; health assertion guard in pricing-demo-guard.
