# Raw data sources

Files in this folder are byte-for-byte copies of the originals, set read-only. Do not edit them.
Downloaded on 2026-12-22 (UTC) by shallow git clone.

| File | Source | Version | SHA-256 |
|---|---|---|---|
| NFHS-5-KA-Karnataka.csv | https://github.com/pratapvardhan/NFHS-5/blob/93c67fed2403c8e533d178d293c5ba0411892b1e/district-level/NFHS-5-KA-Karnataka.csv | commit 93c67fe (29 Nov 2021) | 5581d1ceace2982b96693b103acf7b9663d8388f80b1c2a61cf3642a03ec74f8 |
| NFHS-5-Districts.csv | https://github.com/pratapvardhan/NFHS-5/blob/93c67fed2403c8e533d178d293c5ba0411892b1e/NFHS-5-Districts.csv | commit 93c67fe (29 Nov 2021) | 55fa761bb577aa4f221751064fecb4e502ff213a08b409e0604f9ff9c53b91ce |
| jal_data.csv | https://github.com/ridhianand16/jjm-dashboard/blob/2147b527d0c3ae2a47e3c811d6a97fc854f08d2e/public/jal_data.csv | commit 2147b52 (20 Dec 2026) | 2e02173ba4de181db06b8b3d33481feb5273d7bad7c655789d54b8cbcb3a76ec |
| jjm-DATA.md | https://github.com/ridhianand16/jjm-dashboard/blob/2147b527d0c3ae2a47e3c811d6a97fc854f08d2e/docs/DATA.md | commit 2147b52 (20 Dec 2026) | 45d7469c0a37ade735efde0c42c873592a97c5d1d7e5c65f4ec4e01570ba94c3 |
| your-sheet-Regression.csv | Your uploaded sheet, kept for reference only; not used in the analysis | uploaded 2026-12-22 | d5ea11023b11b867de1b27e256b603d58580532a8b837c75b7007130e4185a6a |

Original publishers:
- NFHS-5 district fact sheets: International Institute for Population Sciences, http://rchiips.org/nfhs/ (converted to CSV by Pratap Vardhan and Bhanu K, CC BY 4.0).
- Tap connections: Jal Jeevan Mission dashboard, https://ejalshakti.gov.in (Department of Drinking Water & Sanitation), scraped weekly by the jjm-dashboard project.

Indicators used (exact names in the NFHS file):
- `61. Prevalence of diarrhoea in the 2 weeks preceding the survey (%)` (children under 5)
- `9. Population living in households that use an improved sanitation facility2 (%)`
- `15. Women with 10 or more years of schooling (%)`
- Column `NFHS-5` only; `NFHS-4` is ignored.

## Looked up by web search on 2026-12-23 (search summaries; the pages themselves were blocked from this session)

- **Baseline date.** The dashboard project's notes call `Connections_2019` the 1 April 2019 baseline. A government release (https://pib.gov.in/PressReleasePage.aspx?PRID=1767489) gives 24.51 lakh Karnataka households (25.03%) with taps on 15 August 2019, the same total as this file. The match is for the state total only.
- **Household totals.** The same release used 97.92 lakh rural households in Karnataka (October 2021). This file has 101.06 lakh (December 2026).
- **Survey dates.** `data/survey_dates.csv`. Phase 1 as a whole: 17 June 2019 to 30 January 2020 (https://rchiips.org/NFHS/about.shtml). Most state dates come from PARI library summaries (https://ruralindiaonline.org), not the original reports.
- **District splits.** Manipur, Nagaland, Meghalaya, Sikkim, West Bengal, Assam, Mizoram, Telangana, and Anantapur and Kurnool in Andhra Pradesh: parents confirmed by news reports, government notices or Wikipedia. The one exception is Noklak (from Tuensang), where support was a single search summary.
