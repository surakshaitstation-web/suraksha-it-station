# SURAKSHA JARVIS AI — Phase 1

This folder contains a static prototype for the Global Opportunity Scout.

## Cloudflare Pages
The parent repository is a static HTML site. For its existing Pages project, use:
- Framework preset: None
- Build command: leave blank
- Build output directory: /
- Root directory: /

The app is available at /jarvis/ after the next successful deployment.

## Security — do this before using the route online
This prototype uses browser localStorage and has no login or server-side database. It is not suitable for confidential data or multi-user access. Because the GitHub repository is public, do not put API keys, credentials, customer private data or secrets in this folder.

Protect /jarvis/* with Cloudflare Zero Trust Access (self-hosted application / Access application) and an allow policy for your own email address before using it. If Access is not configured, do not share the URL or enter any personal/business-sensitive information.

## Current capabilities
- Offer and market research prompt generation
- Prospect qualification scoring guidance
- Personalised outreach draft creation from user-entered verified information
- Local prospect pipeline with pending / approved status
- CSV export

No live search, email sending, AI model, CRM, payment processing or autonomous scheduling is connected yet. Approval is a local status only and does not trigger an external action.

## Next production milestone
Add authenticated server-side storage, a live research provider, source/date verification, audit logs and Gmail draft creation. Keep external sending, publishing, paid spend, contracts, refunds and money movement behind explicit approval.
