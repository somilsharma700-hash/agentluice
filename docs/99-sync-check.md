# Sync check — admin update kab dikhta hai (2026-12-20)

Intent: admin jo badle, client/site par wahi sach dikhe, bina confusion.

## Sach, entity-wise

| Admin action | Client/site par kab | Saboot |
|---|---|---|
| Lead/order/subscription/delivery/support/deliverable change | Client ke **agle refresh/navigation** par turant (DB se fresh) | dashboard+admin pages `force-dynamic` |
| Client builder publish | Published site par **turant** (agle request) | `site/[subdomain]` force-dynamic |
| Plan price/deliverables, template price/tier | Public site par **60 second tak purana** dikh sakta hai | marketing pages `revalidate = 60` (ISR); `adminPlanPriceAction`/`adminTemplateAction` me `revalidatePath` **nahi hai**, jabki notice bolta hai "immediately" — ye jhootha claim hai, fix P1 |
| Business/contact settings | Public contact/footer par 60s tak purana | settings action sirf `/admin/settings` revalidate karta hai |
| Khuli hui screen (client/admin dono) | **Auto-update nahi hota** — koi websocket/polling nahi; refresh ya page badalna padega | grep: no EventSource/websocket/poll; sirf builder/notifications me `router.refresh()` |
| Checkout price | Hamesha DB ka current price (server-side) | checkout force-dynamic, price server se |

## Price revert — sabse bada sync tod

`prisma/seed.ts` har deploy par plan/template ke price, tagline, description,
deliverables, tier, palette `src/lib/catalog.ts` se **restore** kar deta hai.
Matlab admin panel se price badla → site par dikha → **agle deploy par chupchaap
purana price wapas**. Guard unauthorized price change ke liye tha, lekin owner
ke liye ye sync tod hai. Docs/91 me warning hai, admin UI me nahi.

## Fix (exact, chhota slice — parallel teams ki dirty files ke kaaran is round code nahi chhua)

1. `adminPlanPriceAction` + `adminTemplateAction` ke baad:
   `revalidatePath("/", "layout")` ya kam se kam `/`, `/plans`, `/templates`,
   `/templates/[slug]`, service pages — phir "immediately" claim sach hoga.
2. Business settings save ke baad `/contact` + `/` (footer) revalidate.
3. Seed: default me admin edits **preserve** karo (upsert `update: {}` sirf
   missing row create); catalogue restore sirf `SEED_RESTORE_CATALOG=1` env par.
   Tab tak admin catalog screen par warning line: "Price changes revert on
   next deploy — final price catalog.ts me badlo."
4. Real-time (khuli screen auto-refresh): abhi zaroorat nahi — refresh par
   sach dikhta hai. Agar chahiye to notifications/support par 30s polling
   sabse halka raasta hai, websocket abhi overkill hai.

## NOT TESTED
Live admin login se price badal kar public page timing measure nahi kiya;
upar ka sab code-read saboot hai.

## Fix applied (2026-12-20)
1. Plan/template actions: `revalidatePath("/", "layout")` + `/admin/catalog` — "immediately" claim ab sach.
2. Business settings: `/` layout + `/contact` + `/admin/settings` revalidate.
3. Seed: admin price/tier/copy edits preserve across deploys; full catalogue restore sirf `SEED_RESTORE_CATALOG=1` par. Catalog screen par line: changes live immediately + preserved across deploys.
