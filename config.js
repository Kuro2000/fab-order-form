// Edit these after deploying Worker + Apps Script + getting bank info from host.
window.FAB_CONFIG = {
  WORKER_URL: "https://dcthng.fab-price-proxy.workers.dev",
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbynEYobWsP95frNuBrHh5FSrGZ5gjtfZUGF-TWIAEGp10htNosg7XyE4Yi2j4K1vLOycg/exec",
  BANK: {
    code: "TPBank",
    account: "xxxx3623401",
    holder: "THAN DUC THANG",
  },
  // batch_id default; can be overridden by ?batch=... URL param
  DEFAULT_BATCH_ID: "T5-Main",
  FX_QUOTED: 180,
  SHIP_FEE_VND: 40000,
  // Whitelist các site khách có thể paste URL. Phải khớp với parsers ở CF Worker
  // (worker/src/parsers/*.ts) — site nào enable ở đây mà chưa có parser → autofill fail
  // (fallback manual entry vẫn chạy). Site có parser nhưng không liệt kê ở đây → user không
  // submit URL site đó được. TODO(user-story): UI để host config sites mà không sửa code.
  ALLOWED_SITES: ["tokyofab.com", "girafull.co.jp"],
};
