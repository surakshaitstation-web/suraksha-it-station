# SURAKSHA AdReach — feasibility, revenue and security plan

Status: development proposal and static landing-page preview. This is not a live advertising submission service. No customer accounts, campaign database, payment processing, automated publisher integrations or public ad posting have been activated.

## Product decision

Build a hybrid self-service + managed-service advertising platform, not a promise to publish on every free website worldwide.

- Public landing page: explain the service and the three-submission introductory offer.
- Free trial: three distinct campaign submissions per verified business.
- Assisted distribution: directory of vetted free/low-cost publishers, with manual submission guidance where no supported API exists.
- Automation: only through documented, permitted publisher APIs or partner integrations.
- Paid revenue: recurring campaign-management subscriptions, creative production, website/landing-page services, social-media management and featured placements on SURAKSHA-owned properties.
- Upsell: after the free credits are used, direct the business to register its interest in SURAKSHA digital services. Do not force marketing consent or bundle unrelated personal data collection.

## Three-free-submission rules

Recommended launch rules:
1. Three campaign submissions total per verified business account, not three per channel or three per day.
2. Require verified email and business contact details; add CAPTCHA and rate limits.
3. Use a normalized business identity and domain matching to detect duplicate trial accounts. Do not rely on IP address alone.
4. Each distinct campaign submitted for moderation consumes one credit. Editing an unsubmitted draft does not.
5. Admin can reject prohibited, deceptive, unlawful, misleading, infringing, malicious or spam content.
6. A free credit means a submission attempt for review, not guaranteed approval, placement, traffic, leads or results.
7. Show remaining credits and a transparent upgrade path.

## Revenue design

Potential recurring revenue:
- Monthly campaign-management plan: recurring ad preparation, channel recommendations, scheduled review and reporting.
- Quarterly/annual packages: discounted prepayment only after unit economics are validated.
- Creative add-ons: banner, short video, ad copy and landing page.
- Website and digital services: website development, SEO, content, social media and lead-generation support.
- Featured placements on SURAKSHA-owned pages: clearly labelled sponsored inventory, sold only after traffic and audience data can be substantiated.

Do not publish made-up audience reach, click guarantees or package prices. Set prices after estimating labour, moderation, hosting and payment costs. Maintain a clear refund, cancellation and renewal policy.

## Secure architecture

### Phase 1 — free, low-risk launch preparation
- Static landing page and service explanation.
- Email-based enquiry / early access while backend is not ready.
- Manual publisher directory and human-reviewed submission checklist.
- No ad is automatically sent to external sites.

### Phase 2 — account and campaign backend (requires implementation approval)
- Existing Supabase project only after read-only review of current schema, auth and RLS; do not expose service-role keys.
- Tables proposed: advertiser_profiles, business_verifications, campaigns, campaign_assets, campaign_destinations, submission_events, trial_credits, subscriptions, consent_records, moderation_events.
- Row-level security: advertisers can read/write only their own allowed records; admin moderation roles are separate.
- Private object storage for uploaded assets; file-type/size validation, malware scanning where available, signed upload/download URLs, image processing and retention rules.
- Server-side validation, CAPTCHA, rate limiting, audit logs, CSRF-safe session handling and abuse detection.
- Secrets only in server-side environment; never in browser JavaScript.
- Admin approval before external publication.

### Phase 3 — publisher integrations
- Create a publisher register with official API/docs, allowed content, region, rate limits, account requirements, posting/editing/deletion rules, attribution and commercial-use conditions.
- Implement one connector at a time, only after terms permit the exact use.
- For all other publishers provide copy-ready text, compliant image sizes and direct official submission links.
- Respect robots, platform terms, anti-spam rules, opt-outs and takedown requests. No scraping, CAPTCHA bypass, fake accounts, mass unsolicited messages or credential sharing.

### Phase 4 — payments and recurring billing
- Use the existing payment provider only after reviewing current activation and webhook support.
- Verify payment server-side; never trust a browser success redirect.
- Store subscription status, invoice/transaction reference and renewal dates; do not store card data.
- Implement webhook signature verification, idempotency, cancellation, failed-payment handling, receipts and refunds.
- No payment activation or charges until separately approved.

## Compliance and customer trust
- Display advertiser identity and contact details where required.
- Require advertisers to confirm rights to images, logos, claims and destination pages.
- Prohibit scams, counterfeit goods, illegal products/services, malware, misleading health/financial claims and impersonation.
- Provide privacy notice, terms, acceptable-use policy, ad review and appeal process, complaint/takedown contact and retention schedule.
- Obtain clear consent for optional marketing communications; do not pre-tick consent.
- Review Indian consumer-protection, IT, privacy/data-protection, tax and advertising requirements with qualified advisers before launch; destination-country rules may also apply.
- Sponsored inventory on SURAKSHA properties must be labelled as advertising.

## Launch gates
- Do not call this a live ad network until account creation, storage, moderation and publishing have been tested.
- Do not promise publication to all free websites.
- Do not activate schema changes, RLS, storage policies, Worker secrets, payment settings, subscriptions or external publisher accounts without explicit approval.
- Keep incremental spend at ₹0 until user authorises otherwise. Existing free-tier quotas and service terms still apply.
