# Parser test fixtures

Version-pinned HTML snapshots from the three Japanese card sites we scrape (tokyofab, girafull, blackfrog). These exist so parser unit tests run deterministically without hitting the live sites — each file begins with a comment recording the snapshot date, source URL, and expected name/price so we can re-capture and update expectations if a site changes its markup.

Note: `blackfrog-sample.html` is EUC-JP encoded (matches the live site); the others are UTF-8.
