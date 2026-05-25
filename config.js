// Edit these after deploying Worker + Apps Script + getting bank info from host.
window.FAB_CONFIG = {
  WORKER_URL: "https://fab-price-proxy.fab-price-proxy.workers.dev",
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/REPLACE_ME/exec",
  BANK: {
    code: "TPBank",
    account: "xxxx3623401",
    holder: "Replace With Host Name",
  },
  // batch_id default; can be overridden by ?batch=... URL param
  DEFAULT_BATCH_ID: "T5-Main",
  FX_QUOTED: 180,
  SHIP_FEE_VND: 40000,
};
