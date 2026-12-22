# Verification log

## Financial review

An independent reviewer queried all 31 BankFind extracts and checked the Regions bridge against direct quarterly amounts. The reviewer found 316 adjacent YTD disagreements and 4,562 deposit differences of $1,000. The pipeline uses direct quarterly fields, flags affected case comparisons, allows only the $1,000 partition tolerance and keeps missing data separate. The audit reproduces these counts. The reviewer could not download the QBP PDF directly. The lead checked the indexed FDIC report and Q1 aggregate against the regulator table. See METHODS.md for the unresolved national total difference.

## Executive review

An independent recruiter reviewer read the production app at desktop and phone widths. The original headline confused gross income with net income. It now names net interest income and separately shows gross interest received and paid. A clipped final trend date was reproduced and corrected. The renewal action now names the affected balance. The final memo cross-check corrected the illustrative drag rounding to 19.69 bp.

## Engineering review

An independent UI reviewer tested keyboard traversal, phone layouts, exports, flags and links in Chromium. Deep links had selected the correct inputs but missed their section after asynchronous loading. The app now scrolls on mount. The CSV now labels drag in basis points and extra expense in thousands per year. The reviewer confirmed the fixes across 90 selections before the final pricing check addition.

The final production suite repeated all 90 selections at 320px with disclosure tables open. It checked 62 comparable bridges, 28 suppressions, export amounts and overflow. It also exercised real CSV downloads, keyboard controls, invalid URL fallback, reloads and the pricing check at 320, 390, 768 and 1440px. Browser used Chromium 158 headless. Node tests covered every arithmetic bridge, median rules and scenario bounds. Python checked the input vintage and QBP anchor. No Safari, Firefox, screen-reader or signed-out deployment verification. No live refresh or independent second source for institution filings.
