(function () {
  const C = window.FAB_CONFIG;
  if (!C) {
    document.body.innerHTML = "<p>Missing config.js</p>";
    return;
  }

  const state = {
    batchId: new URLSearchParams(location.search).get("batch") || C.DEFAULT_BATCH_ID,
    customer: "",
    cards: [], // {url, site, card_name, card_type, qty, unit_price_jpy, auto_filled, notes}
    submissionId: "",
  };

  // Header
  document.getElementById("hdr-title").textContent = `FAB Order — ${state.batchId}`;
  document.getElementById("hdr-meta").textContent =
    `FX quoted: ${C.FX_QUOTED} VND/JPY · Ship fee: ${C.SHIP_FEE_VND.toLocaleString("vi-VN")} ₫ / khách`;

  function show(id) {
    ["welcome","cards","pay","confirm"].forEach((s) =>
      document.getElementById(`screen-${s}`).classList.toggle("hidden", s !== id));
  }

  // Welcome → Cards
  document.getElementById("btn-to-cards").addEventListener("click", () => {
    const name = document.getElementById("inp-customer").value.trim();
    const err = document.getElementById("err-customer");
    if (name.length < 2) {
      err.textContent = "Vui lòng nhập tên (ít nhất 2 ký tự).";
      err.classList.remove("hidden");
      return;
    }
    err.classList.add("hidden");
    state.customer = name;
    show("cards");
  });

  document.getElementById("btn-back-welcome").addEventListener("click", () => show("welcome"));
  document.getElementById("btn-back-cards").addEventListener("click", () => show("cards"));

  show("welcome");
  window._state = state; // for debugging
})();
