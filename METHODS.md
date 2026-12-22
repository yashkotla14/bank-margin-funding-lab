# Sources and accounting

The [BankFind financials API](https://api.fdic.gov/banks/docs/) supplies all observations. See the [field dictionary](https://api.fdic.gov/banks/docs/risview_properties.yaml), [FDIC methodology](https://banks.data.fdic.gov/bankfind-suite/help?helpTopic=disclaimers-and-methodologies) and [release manifest](public/sources.json). The manifest captures exact URLs, record counts, source index risview_20261119164126 and SHA-256 of each unmodified response. It pins Q1 2019 through Q3 2026. All money fields use thousands of US dollars. No customer data or market series enter the model.

## Population and controls

Use one CERT and REPDTE pair per insured institution. INSALL=1 yields 146,968 records across historical populations without a current-active screen. Only BKCLASS N, NM, SM, SB, SI and SL appear. The requested FOR field is absent, so the class check verifies exclusion of OI branches. Cases use Regions 12368, Huntington 6560 and Fifth Third 6672 as examples with continuous records and different event histories. These are insured banks. Their results can differ from consolidated parent statements.

Use NIMQ = INTINQ − EINTXQ. These direct quarterly fields avoid subtracting incompatible year-to-date filings. Independently compare with Q1 NIM and subsequent within-year differences across adjacent dates. Across the insured series 316 such differences disagree, including 109 without ACTEVT at either endpoint. The cause is unresolved. In the cases, Fifth Third Q2 2019 has a +$16,696 thousand difference. ACTEVT is an activity signal for mergers or closings, sometimes repeated. Any code or case discrepancy at either endpoint suppresses attribution. No predecessor splicing. Missing signals cannot prove structural continuity.

ERNAST2 is the two-point average earning asset balance. Annualized margin in percent is 400 × NIMQ / ERNAST2. Replace NIMQ with INTINQ for yield and EINTXQ for the burden of all interest expense. Compare to reported NIMYQ within 0.015 percentage points, allowing displayed precision. Changes use unrounded inputs. National ratios divide summed eligible flows by summed eligible balances. Exclude 33 observations with missing required flows or nonpositive/missing earning assets. Industry assets include all insured rows.

The [Q1 2026 Quarterly Banking Profile](https://www.fdic.gov/quarterly-banking-profile/quarterly-banking-profile-first-quarter-2026.pdf) reports 3.31% margin, 5.33% yield and 2.02% funding burden. All match to two decimals. Our 4,279 insured rows total $26,145.414B versus 4,278 and $26,145.2B in the report. Certificate 58216 has zero earning assets, leaving 4,278 ratio observations. The small total discrepancy remains unresolved. Separately audit certificate 628 for Q1 and Q2 2025 and Regions Q3 2026 against BankFind’s direct reported fields. These checks share the regulator source.

ROAQ is annualized return on assets. Efficiency is 100 × EEFFQ / IEFFQ. The 117 missing or nonpositive industry denominators never enter the three complete cases. DEPIDOM plus DEPNIDOM agrees with DEPDOM within $1,000, with 4,562 rounding differences. The unpaid share divides DEPNIDOM by DEPDOM.

## Comparison and attribution

Peers must have eligible margins, no current ACTEVT, a different certificate, same quarter, assets between 0.5 and 2 times the case and LNLSNET / ASSET within 0.15 of the case. Take the unweighted median of at least five. Membership floats with each period.

Let A be average earning assets, y annualized yield and c annualized funding burden as fractions. Quarterly NII is A(y−c)/4. Its change equals the sum below.

- Volume = ΔA × (y₀−c₀)/4
- Yield = A₀ × Δy/4
- Funding = −A₀ × Δc/4
- Interaction = ΔA × (Δy−Δc)/4

The residual is zero before rounding. Portfolio mix, pricing and timing remain embedded in effective rates. Pure rate causality cannot be inferred.

For a shock s from 0 to 200 bp and migration fraction m from zero to one, annual added expense = DEPIDOM × s/10000 + DEPNIDOM × m × (0.02 + s/10000). Margin drag in bp equals 10000 × expense / A. The zero-migration threshold is 40000 × positive quarterly NII change / DEPIDOM. It assumes the gain repeats for four quarters. The model holds balances, earning assets and yield fixed and omits lags, hedges, competition, taxes, retention and credit responses.
