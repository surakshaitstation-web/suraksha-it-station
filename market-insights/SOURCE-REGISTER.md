# Market Research Source Register

Project: SURAKSHA IT STATION — Market Monitoring & Insights
Review date: 17 December 2026
Status: Initial desk review; not a licence grant or legal opinion.

## Register

| Source / owner | Information sought | Official entry point | Proposed use in this product | Current access / reuse status | Next verification |
|---|---|---|---|---|---|
| National Stock Exchange of India (NSE) | Corporate announcements, financial results, shareholding and issuer filings | https://www.nseindia.com/companies-listing/corporate-filings-financial-results and https://www.nseindia.com/companies-listing/corporate-filings-announcements | Link visitors to original filings; investigate authorised metadata/document access | Public pages exist, but public visibility is not permission for bulk extraction, commercial reuse or redistribution. NSE Data Sharing & Usage Policy applies to market data; commercial access requires the applicable subscription/agreement. | Review the current policy and obtain written confirmation of permitted endpoint, storage, display, caching and redistribution before any automated use. |
| BSE Limited | Corporate announcements and company financial results | https://www.bseindia.com/corporates/ann.html and https://www.bseindia.com/corporates/compresults.aspx | Link visitors to original filings; investigate permitted filing metadata access | Access and commercial reuse rights for automated retrieval have not been established for this project. | Review current BSE terms, API/data products, rate limits and redistribution rights. |
| Securities and Exchange Board of India (SEBI) | Regulations, circulars, investor education and enforcement information | https://www.sebi.gov.in/ and https://investor.sebi.gov.in/ | Link and summarise relevant regulatory/investor education material with dates and citations | Public official information; automated reuse, copyright and website terms still need checking for each content type. | Confirm applicable terms, document attribution and update-monitoring method. |
| Issuer investor-relations websites | Annual reports, audited statements, investor presentations and governance disclosures | Find through the listed company's verified official website | Link to the original issuer document; extract only where document rights and technical access permit | Rights and terms vary by issuer and document. No blanket reuse permission assumed. | Record the issuer, exact document URL, reporting period, publication date and reuse basis for each report. |
| Ministry of Corporate Affairs (MCA) | Company master data and public corporate documents | https://www.mca.gov.in/content/mca/global/en/mca/document-related-services/view-public-documents-v3/download-documents.html | Direct users to the official service; use public master data only within permitted terms | Some public-document access may require login and payment. No paid retrieval or access-control bypass is authorised. | Check current service terms, fees, login requirements and permitted use before retrieval. |

## Operational rules

1. Prefer a direct link to the publisher over copying or republishing the source material.
2. Treat each data type separately: an exchange filing, a delayed price, a live quote, an index value and a derived metric may have different rights and conditions.
3. Do not scrape pages, evade rate limits, bypass logins/paywalls, or use undocumented endpoints.
4. Do not cache, transform for redistribution, or display exchange market data until the applicable licence expressly permits it.
5. For each item used in a research response, record publisher, original URL, document title, publication date, retrieval timestamp, reporting period and any applicable licence/terms reference.
6. If the publication date, period, company identity or source cannot be verified, do not present the data as a confirmed fact.
7. AI-generated explanations must not replace the source document. Separate source facts, calculations and interpretation.
8. The source register must be reviewed before enabling any automated connector and whenever the source terms change.

## Current implementation status

- A static Research Desk page provides links to official source entry points and a manual research framework.
- No automated source connector is active.
- No live quote, price, index, financial statement or filing data is fetched by the page.
- No source has granted SURAKSHA IT STATION a commercial data licence through this project.
- No API key, paid service, new account, Worker secret, Supabase migration or production configuration has been added.

## Official policy references for follow-up

- NSE Data Sharing & Usage Policy: https://www.nseindia.in/static/market-data/nse-data-policy
- SEBI Research Analysts Regulations: https://www.sebi.gov.in/legal/regulations.html
- SEBI Research Analyst FAQ (23 July 2025): https://www.sebi.gov.in/legal/circulars/jul-2025/frequently-asked-questions-faqs-related-to-regulatory-provisions-for-research-analysts_95549.html
- MCA View Public Documents: https://www.mca.gov.in/content/mca/global/en/mca/document-related-services/view-public-documents-v3/download-documents.html

This register is an engineering control document. It does not establish legal rights to use data and should be reviewed by qualified counsel before commercial research or investment-related services are launched.
