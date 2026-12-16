# SURAKSHA Market Research Engine — Architecture & Compliance Plan

Status: planning draft only. No production integration, deployment, billing, data-provider agreement, or credentials have been configured.

## 1. Product decision

Use a hybrid access model:
- Public: investor education, general market concepts, links to original exchange/company disclosures, and a limited educational Q&A.
- Free registered account: saved research history and watchlists, subject to the existing authentication design and privacy review.
- Advanced company analysis: enable only after source permissions, data freshness, backend security, and regulatory scope have been reviewed.
- Do not offer personalised portfolio advice, individual buy/sell instructions, price targets, trade execution, or guaranteed-return claims in this phase.

Registration must not be presented as a substitute for SEBI registration or other regulatory obligations.

## 2. Source strategy

Priority order:
1. NSE and BSE company announcements and results, accessed through official pages or an expressly authorised interface.
2. Issuer investor-relations pages and annual reports, with document-level source links.
3. SEBI regulations, circulars, investor education and enforcement disclosures.
4. MCA company master data and public documents, noting that some documents require login and payment.
5. Other sources only after checking their licence, permitted purpose, attribution rules, rate limits and redistribution rights.

### Source-use restrictions to respect

- NSE's Data Sharing & Usage Policy (updated 11 December 2025) says commercial market-data access is subject to subscription and an agreement; redistribution is restricted unless permitted by that agreement. Do not scrape, cache, display, or redistribute NSE market data as though it were unrestricted.
- Publicly viewable exchange/company disclosures are not automatically a licence to republish the underlying market data or bulk-download it.
- MCA's public-document service describes annual returns and balance sheets as public documents, but viewing/downloading documents can require login and payment. Do not automate paid downloads or bypass access controls.
- BSE source access and any API/data rights must be separately verified before implementation. No assumption of unrestricted commercial reuse.

## 3. Proposed architecture

Browser UI (existing share-market-qa page)
  -> same-origin backend endpoint (Cloudflare Worker or approved existing server endpoint)
  -> source adapters (official exchange/issuer/SEBI links; permitted public endpoints only)
  -> normalisation and provenance layer
  -> deterministic financial calculations and risk checks
  -> optional AI explanation layer
  -> response with citations, timestamps, caveats and source links

Security:
- Never put API keys, service-role keys, provider credentials or secret tokens in browser JavaScript.
- Keep credentials in server-side secrets only, if later approved and actually needed.
- Enforce request limits, input validation, timeouts, safe error handling and abuse controls.
- Do not create or change Supabase schema, Cloudflare Worker bindings, secrets, access policies or production configuration without separate approval.

## 4. Evidence and answer format

Each research response should show:
- Company name, exchange and identifier where verified.
- Data period and reporting currency.
- Source publication date and retrieval timestamp.
- Direct links to original filings/reports.
- Facts separately from calculations and model-generated interpretation.
- Missing, conflicting, stale or unaudited data warnings.
- Methodology for ratios, with units and calculation period.
- Risk factors: leverage, cash-flow weakness, earnings volatility, dilution, governance disclosures, concentration, valuation uncertainty and sector risks, only where supported by evidence.
- A clear statement that analysis is informational, not personalised investment advice.

Never label a company “safe”, “best”, or a guaranteed winner. Avoid buy/sell/hold calls and price targets in this phase.

## 5. Initial analysis scope

Start with historical, issuer-reported fundamentals and source-linked disclosure summaries:
- Revenue and operating-profit trends.
- Profit after tax and earnings per share.
- Operating cash flow and free cash flow, where derivable.
- Debt, interest coverage and liquidity indicators, where data supports calculation.
- Shareholding pattern and promoter pledge disclosures.
- Auditor qualifications and material corporate announcements.
- Valuation ratios only when the price input is from an explicitly permitted source and is timestamped.

Do not generate a ratio when its required inputs are missing or periods are not comparable.

## 6. Regulatory gate

SEBI's Research Analysts Regulations were listed as amended on 25 November 2025. SEBI's RA framework and July 2025 FAQ explain registration and obligations relevant to research services. Before offering recommendations, ratings, price targets, paid research, or holding the service out as a research analyst, obtain qualified Indian securities-law advice and determine whether SEBI registration or another regulatory route applies.

The initial product should remain an educational and factual disclosure-navigation tool. A disclaimer alone does not cure regulated activity.

## 7. Delivery stages

### Stage A — no-cost discovery and design
- Confirm official source paths and their terms.
- Build a source register: owner, URL, data type, update frequency, licence/terms, permitted storage/display, rate limits and evidence of review.
- No paid subscriptions or external provider sign-ups.

### Stage B — static prototype
- Build the response layout and source cards using clearly labelled sample/demo data only.
- Add provenance, timestamp, stale-data and uncertainty states.
- Keep it on the existing development branch.

### Stage C — limited live retrieval
- Only connect endpoints whose terms expressly permit the intended use.
- Start with document links and metadata, not exchange market-price redistribution.
- Add a backend only after architecture and security review.

### Stage D — financial extraction and analysis
- Parse permitted issuer reports, preserve document references and reporting periods.
- Validate calculations against source statements and test missing/conflicting data cases.

### Stage E — account features
- Integrate with existing authentication only after checking current auth flows and privacy rules.
- Do not create schema migrations or expose user watchlists publicly without separate approval.

### Stage F — release gate
Require explicit approval for any production deployment, data-provider agreement, paid API, billing activation, new credentials, Supabase migration, Cloudflare configuration/secret change, public launch or regulated recommendation feature.

## 8. Cost boundary

Target incremental spend: ₹0.
Use existing GitHub, Cloudflare and Supabase capabilities only where already available and within their current free/paid entitlements. Do not create paid services, upgrade plans, subscribe to market data, or enable billing. If a required source or feature cannot be delivered lawfully and reliably at ₹0, mark it as unavailable rather than silently substituting an unlicensed feed.

## 9. Acceptance criteria

- Every factual financial claim has a direct source and reporting period.
- No live/real-time claim unless verified and permitted.
- No source is used beyond its terms.
- No browser-visible secrets.
- Missing/stale/conflicting data is explicit.
- Financial calculations are reproducible and tested.
- Educational content is separated from any regulated research/advisory service.
- No production or paid change occurs without explicit approval.

## 10. Official references reviewed

- NSE Data Sharing & Usage Policy: https://www.nseindia.in/static/market-data/nse-data-policy
- SEBI Research Analysts Regulations (page lists amendment dated 25 November 2025): https://www.sebi.gov.in/legal/regulations/nov-2025/securities-and-exchange-board-of-india-research-analysts-regulations-2014-last-amended-on-november-25-2025-_98248.html
- SEBI FAQ for Research Analysts (23 July 2025): https://www.sebi.gov.in/legal/circulars/jul-2025/frequently-asked-questions-faqs-related-to-regulatory-provisions-for-research-analysts_95549.html
- MCA View Public Documents: https://www.mca.gov.in/content/mca/global/en/mca/document-related-services/view-public-documents-v3/download-documents.html
- MCA website FAQ (View Public Documents and Company/LLP Master Data): https://www.mca.gov.in/content/dam/mca/documents/WebsiteFAQ.pdf

This document is a technical planning note, not legal advice and not evidence that any source has granted SURAKSHA IT STATION data rights.
