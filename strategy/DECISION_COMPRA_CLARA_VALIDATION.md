# DECISION — Best Next Consumer Business to Validate

Date: 2026-12-02
Decision status: SELECTED FOR VALIDATION ONLY — NOT APPROVED FOR BUILD / LAUNCH

## Decision

**Working concept: CompraClara — a consumer purchase-aftercare assistant, starting with Spain/EU.**

One-sentence job:
After someone buys something online, CompraClara helps them avoid losing money or rights by keeping the receipt, return window, refund status and guarantee evidence together, then showing the next useful action.

This is not a generic shopping app, product comparison site, parcel tracker or manual spreadsheet.

## Why this wins the current shortlist

### Evidence of a real problem
- Stord's 2025 mystery-shopping report says 61% of surveyed customers had returned a product. In its sample of retailers, 36% required customers to email support to initiate a return and 7% offered no clear method. This is a vendor-sponsored study, so use as directional evidence, not definitive market sizing: https://www.stord.com/reports/mystery-shopping-2025
- EMARKETER, reporting a November 2025 Locus/Dynata survey of 1,000 US adults, says return shipping costs were the hardest part of returning an online order for 25%, while waiting for refunds was cited by 18%: https://www.emarketer.com/content/shoppers-hate-paying-return-shipping-more-than-any-other-part-of-process/
- EU consumers have a 14-day withdrawal right for many online purchases, subject to exceptions, and a minimum two-year legal guarantee for faulty/non-conforming goods. The rules create real deadlines and rights that are easy to overlook; they do not mean every item can always be returned or every fault automatically qualifies for a refund: https://europa.eu/youreurope/citizens/consumers/shopping/shopping-consumer-rights/index_en.htm

### Why Spain/EU is a useful first wedge
- There is a concrete ruleset and consumer-protection context, rather than a vague AI feature.
- The same core job exists across many product categories and retailers.
- A small first version can be tested without bank connections, paid APIs or retailer integrations: users forward/share an order email or receipt, confirm extracted details, and get a return/guarantee timeline plus next-step checklist.
- It can later expand geographically only after country-specific rules and retailer policies are verified.

## Competitors and the uncomfortable truth

This is NOT an empty market:
- ReturnMate: purchase capture, deadline reminders, refund tracking and receipt scanning: https://returnmate.app/
- Refund Radar: return deadlines, refunds, subscriptions, warranties, email connection and EU-hosted data: https://www.refundradar.de/
- Kumbak: returns and warranties, receipt/email/CSV import, and EU consumer-law rules: https://play.google.com/store/apps/details?id=app.kumbak
- SnapReturn: return policies, price-drop alerts and warranty coverage: https://www.snapreturn.app/
- ReturnFlow / RefundCase / Return Due / ReturnGuard are additional products with overlapping features (Google Play listings).

Therefore, "track returns and warranties in one app" is not a differentiator. Do not build that.

## The only positioning worth testing

**A reliable, Spain-first purchase-rights and aftercare assistant that turns a receipt/order confirmation into a verified action plan.**

Potential wedge to validate:
1. Explain which deadline/rule may apply to this exact purchase, with source and caveats.
2. Keep the receipt and evidence beside the purchase.
3. Show the next action: return by date, follow up on refund, or prepare a warranty claim.
4. Draft a clear message to the retailer using the user's own facts.
5. Never claim to submit a return, guarantee an outcome, or provide legal advice.

The defensibility hypothesis is not AI. It would have to come from reliable country/retailer rule coverage, high-quality purchase parsing, trust, and repeat usage across the household. This is still unproven.

## Alternatives rejected for now

### Generic social entertainment / PLAYLOOP
NO-GO. Direct product overlap and weak differentiation; original concept remains paused.

### Travel decision / itinerary app
NO-GO for now. There is a strong documented frustration: McKinsey's 2026 study of 1,000+ US travellers reports 45% are most frustrated by comparing across sources and half say they have changed booked accommodation after finding something better. But the app field is heavily occupied by Wanderlog, TripIt, Mindtrip, Layla, Stippl, Lambus, Google Maps and newer link/reel importers. A new generic planner would be hard to distinguish. Source: https://www.mckinsey.com/industries/travel/our-insights/winning-hearts-in-an-age-of-infinite-travel-choices

### Digital clutter / screenshot organizer
NO-GO for now. Broad frustration but weak willingness-to-pay evidence, migration friction and many established substitutes.

### Subscription tracker
NO-GO for now. Strong problem but established bank/app-store features and privacy barriers; also competes with bundled tools such as Refund Radar.

## Score (judgement, not measured market data)

Scores are 1–5; higher is better. Competition score means ease of finding a defensible opening.

| Criterion | CompraClara | Travel decision app | Digital clutter app | Social entertainment |
|---|---:|---:|---:|---:|
| Broad audience / expansion | 4 | 4 | 5 | 5 |
| Frequency / repeat potential | 3 | 2 | 4 | 5 |
| Pain / value recovered | 4 | 4 | 2 | 2 |
| Evidence of existing behaviour | 4 | 4 | 3 | 4 |
| Defensible opening today | 2 | 1 | 1 | 1 |
| €0 validation feasibility | 5 | 3 | 4 | 4 |
| Small-team build feasibility | 4 | 2 | 4 | 3 |
| Trust / legal / privacy simplicity | 2 | 3 | 3 | 2 |
| **Total** | **28/40** | **23/40** | **26/40** | **26/40** |

This score is a prioritisation tool, not proof of product-market fit. The low defensibility and trust scores are serious risks.

## €0 validation — before writing the app

Run a manual test with 15–20 online shoppers in Spain, without asking them to install anything or share sensitive documents unnecessarily.

Ask each participant to reconstruct their last 3 online purchases:
- Did they return, exchange or have a refund problem?
- Did they know the return deadline?
- Where was the receipt/order confirmation?
- Did they ever miss a return or warranty opportunity?
- What did they do to solve it?
- Would they trust a tool to parse only order emails/receipts, with explicit permission?
- Would they pay a small one-off or annual amount if it reliably recovered money / saved effort?

Then offer a manually prepared, source-linked aftercare timeline for one real, non-sensitive purchase. Measure actual usage and willingness to pay, not compliments.

### Kill criteria
Stop if:
- fewer than 6/20 people had a recent meaningful after-purchase problem;
- fewer than 5/20 agree to test the manual workflow;
- most say their retailer or bank already solves the job adequately;
- users will not trust even user-initiated receipt/email import;
- the product cannot give materially better guidance than a calendar reminder and official consumer-rights pages.

Proceed only if people actually use it, return with another purchase, and show credible willingness to pay or recommend it.

## Safety and execution boundaries

- No bank login, payment access or automatic retailer account login in the first test.
- Do not store full email inboxes or sensitive payment details.
- Use only user-selected receipts/order confirmations; redact unnecessary personal data.
- Display sources and uncertainty; distinguish EU statutory rights from retailer goodwill policies and commercial warranties.
- No claims of guaranteed refunds or legal advice.
- Since the founder is under 18, any contracts, paid launch, data-controller obligations or commercial accounts need appropriate adult/guardian involvement and a proper privacy/legal review.

## Final call

CompraClara is the best next concept to validate among the opportunities investigated so far. It is NOT yet proven to be a good company, and the market already has competitors. The next step is a €0 problem/behaviour test, not coding a full product. If the kill criteria are met, abandon it quickly rather than forcing the idea.
