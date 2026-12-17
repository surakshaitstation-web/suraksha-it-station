# Stage 2 Feasibility Assessment — First Source-Cited Company Research Report

Project: SURAKSHA IT STATION Market Research Desk
Assessment date: 17 December 2026
Target incremental spend: ₹0
Status: feasibility assessment; no live integration or production release.

## Executive conclusion

A first defensible company research report can be prepared without a paid market-price feed by using:
- Annual reports and financial results published by the issuer on its official investor-relations website.
- Exchange-hosted annual reports and financial-result filings as original-document discovery links.
- SEBI publications for regulatory context.
- Reproducible calculations performed from figures extracted from those documents.

The lowest-risk initial workflow is human-reviewed document selection and extraction, with the report linking directly to each original document. Do not begin with automated exchange scraping, live quotes, or bulk collection.

## Findings from official-source review

### 1. NSE financial results

The official NSE Corporate Filings — Financial Results page exposes a company/symbol search and period selection. Its page describes CSV download and an XBRL-to-Excel conversion facility. This supports a practical manual workflow: locate the relevant issuer filing, download through the official interface where permitted, preserve the filing URL and reporting period, then validate extracted values against the source document.

Official page:
https://www.nseindia.com/companies-listing/corporate-filings-financial-results

### 2. NSE annual reports

NSE provides an official Corporate Filings — Annual Reports entry point with a company/symbol search.

Official page:
https://www.nseindia.com/companies-listing/corporate-filings-annual-reports

### 3. BSE corporate filings

SEBI's corporate-filings directory points users to NSE and BSE official filing pages, including financial results. BSE also maintains corporate announcement and results pages. This is useful as a secondary discovery and cross-check path, but no automated BSE endpoint or redistribution permission is assumed.

SEBI filing directory:
https://www.sebi.gov.in/curation/corporate_filings.html

BSE announcements:
https://www.bseindia.com/corporates/ann.html

BSE results:
https://www.bseindia.com/corporates/compresults.aspx

### 4. MCA public documents

MCA's help material says annual returns and balance sheets are public documents, but viewing them requires login and payment. Therefore MCA should be a user-directed fallback, not an automated free source in this zero-cost phase.

MCA help:
https://www.mca.gov.in/Ministry/pdf/MCAV2Release2_Help.pdf

### 5. SEBI research-service boundary

SEBI's Research Analyst FAQ dated 23 July 2025 clarifies requirements under the RA framework. The SEBI regulations and amendments must be assessed before the product provides securities recommendations, ratings, price targets, or holds itself out as a research analyst. A disclaimer alone does not resolve the regulatory question.

SEBI FAQ:
https://www.sebi.gov.in/sebiweb/other/OtherAction.do?doFaq=yes

SEBI RA Regulations:
https://www.sebi.gov.in/legal/regulations.html

SEBI amendment dated 25 November 2025:
https://www.sebi.gov.in/legal/regulations/nov-2025/securities-and-exchange-board-of-india-research-analysts-regulations-2014-last-amended-on-november-25-2025-_98248.html

## First-report workflow

1. Select one listed company by legal name and NSE/BSE ticker.
2. Identify the latest available annual report and latest available financial results for the desired reporting period.
3. Capture exact source URL, publisher, document title, publication date, reporting period and retrieval date.
4. Extract figures from consolidated statements as the default; clearly label standalone figures if used instead.
5. Cross-check extracted figures against the document's statements and notes.
6. Calculate only ratios whose inputs, units and periods are comparable.
7. Include a limitations section and identify missing or inconsistent data.
8. Have a human reviewer verify every material figure and source link before publication.

## Initial report fields

### Company identity
- Legal name
- NSE symbol and/or BSE scrip code
- CIN, if verified
- Sector/industry, with source

### Source documents
- Latest annual report
- Latest quarterly/half-yearly financial results
- Shareholding pattern
- Material announcements relevant to the review period
- Auditor report and qualifications

### Historical financial indicators
- Revenue from operations
- Operating profit / EBITDA only where definition and inputs are explicit
- Profit before tax
- Profit after tax
- Earnings per share
- Operating cash flow
- Capital expenditure and free cash flow only where calculation is supported
- Total borrowings and cash/bank balances
- Finance costs and interest coverage, if comparable inputs exist

### Risk review
- Debt and liquidity
- Earnings quality and cash conversion
- Working capital and receivables/inventory
- Auditor remarks and accounting qualifications
- Related-party transactions
- Promoter holding and pledge disclosures
- Dilution and corporate actions
- Sector and business concentration
- Valuation uncertainty (only with an authorised, timestamped price input)

## Calculation rules

- State currency and units exactly as reported (e.g. ₹ crore or ₹ lakh).
- Preserve consolidated vs standalone basis; never mix them in one trend.
- For growth: (current period value / comparable prior period value - 1) × 100, only where denominator is meaningful and periods match.
- For net profit margin: profit after tax / revenue from operations × 100, with both figures from the same statement and period.
- For debt-to-equity: define the debt numerator and equity denominator explicitly; do not silently mix total liabilities with borrowings.
- For operating cash conversion: operating cash flow / profit after tax, with caution where profit is zero/negative or cash flows are distorted.
- Do not compute valuation ratios without a licensed/authorised price source and timestamp.
- If the source values conflict or cannot be verified, mark the metric unavailable rather than guessing.

## Feasibility and limitations

| Capability | Zero-cost initial route | Limitation |
|---|---|---|
| Annual reports | Issuer website / NSE annual report page | Document terms and availability vary |
| Financial results | Official NSE/BSE filing pages | Do not assume scraping/API/redistribution rights |
| XBRL data | Official exchange filing/download interface where offered | Must verify terms and validate converted output |
| Historical ratios | Calculate from verified report figures | Needs consistent periods and definitions |
| Current market price | Not included in first phase | Market-data licence/access not established |
| Live company news/alerts | Not included | No authorised feed configured |
| Automated PDF extraction | Later, after parser validation | Scans, tables and notes need human checks |
| AI-generated explanation | Optional later | Must cite evidence and not invent missing facts |

## Implementation recommendation

Build a source-backed report template first. In the initial operating model:
- User/researcher selects the company and original source documents.
- The application records metadata and structured financial figures.
- Deterministic calculations are generated from those verified inputs.
- AI may explain the evidence only after the factual layer is validated.
- A human reviewer approves the report.

A fully automated fetcher should be considered only after written source permission/terms review, endpoint stability review, rate-limit review and security design. Never put credentials in client-side code.

## Release gates

No live exchange connector, Worker deployment, API credential, Supabase migration, new external account, paid provider, billing activation or production deployment is included in this assessment. Each requires separate approval and, where applicable, source rights confirmation.

## Sources reviewed

- NSE Financial Results: https://www.nseindia.com/companies-listing/corporate-filings-financial-results
- NSE Annual Reports: https://www.nseindia.com/companies-listing/corporate-filings-annual-reports
- SEBI Corporate Filings directory: https://www.sebi.gov.in/curation/corporate_filings.html
- BSE announcements: https://www.bseindia.com/corporates/ann.html
- BSE financial results: https://www.bseindia.com/corporates/compresults.aspx
- MCA public document help: https://www.mca.gov.in/Ministry/pdf/MCAV2Release2_Help.pdf
- SEBI Research Analyst FAQ: https://www.sebi.gov.in/sebiweb/other/OtherAction.do?doFaq=yes
- SEBI regulations: https://www.sebi.gov.in/legal/regulations.html

This assessment is a technical product-planning document, not investment advice, legal advice, or evidence of data redistribution rights.
