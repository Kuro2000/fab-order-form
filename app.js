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

  const DOMAIN_RE = /^https?:\/\/([^/]*\.)?(tokyofab\.com|girafull\.co\.jp|blackfrog\.jp)\//i;

  async function fetchPrice(url) {
    const u = `${C.WORKER_URL}/price?url=${encodeURIComponent(url)}`;
    const resp = await fetch(u);
    if (!resp.ok) throw new Error(`worker_http_${resp.status}`);
    const data = await resp.json();
    if (!data.ok) throw new Error(data.error || "parse_failed");
    return data;
  }

  function renderCart() {
    const list = document.getElementById("cart-list");
    list.innerHTML = state.cards.map((c, i) => `
      <div class="cart-row">
        <div class="top">
          <div class="name">${escapeHtml(c.card_name || "(chưa có tên)")}</div>
          <button class="ghost" data-rm="${i}">✕</button>
        </div>
        <div class="meta-small">
          <span class="badge">${c.site}</span>
          <span class="badge">${c.card_type || "?"}</span>
          ${c.auto_filled ? "" : '<span class="badge manual">manual</span>'}
        </div>
        <div class="row" style="margin-top:8px">
          <div style="flex:1">
            <label>JPY/card</label>
            <input type="number" min="1" max="200000" value="${c.unit_price_jpy}" data-price="${i}">
          </div>
          <div style="flex:1">
            <label>Qty</label>
            <input type="number" min="1" max="100" value="${c.qty}" data-qty="${i}">
          </div>
          <div style="flex:1.5;text-align:right">
            <label>Subtotal VND</label>
            <div style="padding:10px 0;font-weight:600">
              ${(c.qty * c.unit_price_jpy * C.FX_QUOTED).toLocaleString("vi-VN")} ₫
            </div>
          </div>
        </div>
      </div>
    `).join("");
    const jpy = state.cards.reduce((a, c) => a + c.qty * c.unit_price_jpy, 0);
    const vnd = jpy * C.FX_QUOTED + (state.cards.length > 0 ? C.SHIP_FEE_VND : 0);
    document.getElementById("cart-total").innerHTML =
      `Tổng JPY: ${jpy.toLocaleString("en-US")} · Ship: ${C.SHIP_FEE_VND.toLocaleString("vi-VN")} ₫
       <br>Tổng VND: <span style="color:#2563eb">${vnd.toLocaleString("vi-VN")} ₫</span>`;
    document.getElementById("btn-to-pay").disabled = state.cards.length === 0;
    list.querySelectorAll("[data-rm]").forEach((b) =>
      b.addEventListener("click", () => { state.cards.splice(+b.dataset.rm, 1); renderCart(); }));
    list.querySelectorAll("[data-price]").forEach((i) =>
      i.addEventListener("input", () => {
        state.cards[+i.dataset.price].unit_price_jpy = Math.max(1, parseInt(i.value, 10) || 1);
        renderCart();
      }));
    list.querySelectorAll("[data-qty]").forEach((i) =>
      i.addEventListener("input", () => {
        state.cards[+i.dataset.qty].qty = Math.max(1, parseInt(i.value, 10) || 1);
        renderCart();
      }));
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[m]));
  }

  document.getElementById("btn-add-card").addEventListener("click", async () => {
    const inp = document.getElementById("inp-url");
    const err = document.getElementById("err-url");
    const url = inp.value.trim();
    err.classList.add("hidden");
    if (!DOMAIN_RE.test(url)) {
      err.textContent = "URL phải thuộc tokyofab.com, girafull.co.jp, hoặc blackfrog.jp.";
      err.classList.remove("hidden");
      return;
    }
    const site = url.match(DOMAIN_RE)[2].split(".")[0]; // tokyofab|girafull|blackfrog
    const btn = document.getElementById("btn-add-card");
    btn.disabled = true; btn.textContent = "Đang lấy giá...";
    try {
      const data = await fetchPrice(url);
      state.cards.push({
        url, site: data.site, card_name: data.name, card_type: data.card_type,
        qty: 1, unit_price_jpy: data.jpy, auto_filled: true, notes: "",
      });
    } catch (e) {
      // Fallback: add row with manual price entry needed
      state.cards.push({
        url, site, card_name: "", card_type: "",
        qty: 1, unit_price_jpy: 0, auto_filled: false, notes: `autofill failed: ${e.message}`,
      });
      err.textContent = "Không lấy được giá tự động — nhập tay JPY price + tên card bên dưới.";
      err.classList.remove("hidden");
    } finally {
      btn.disabled = false; btn.textContent = "+ Add card";
      inp.value = "";
      renderCart();
    }
  });

  renderCart();

  function slugify(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15);
  }

  function grandTotal() {
    const jpy = state.cards.reduce((a, c) => a + c.qty * c.unit_price_jpy, 0);
    return jpy * C.FX_QUOTED + (state.cards.length > 0 ? C.SHIP_FEE_VND : 0);
  }

  document.getElementById("btn-to-pay").addEventListener("click", () => {
    if (state.cards.length === 0) return;
    if (state.cards.some((c) => c.unit_price_jpy < 1 || !c.card_name)) {
      alert("Có card chưa có giá hoặc tên. Vui lòng điền đầy đủ trước khi thanh toán.");
      return;
    }
    const amount = grandTotal();
    const slug = slugify(state.customer);
    const memo = `FAB-${state.batchId.replace(/-/g, "")}-${slug}`;
    const qrUrl = `https://img.vietqr.io/image/${C.BANK.code}-${C.BANK.account}-compact2.png` +
      `?amount=${amount}&addInfo=${encodeURIComponent(memo)}` +
      `&accountName=${encodeURIComponent(C.BANK.holder)}`;
    document.getElementById("qr-img").src = qrUrl;
    document.getElementById("pay-bank").textContent = C.BANK.code;
    document.getElementById("pay-account").textContent = C.BANK.account;
    document.getElementById("pay-holder").textContent = C.BANK.holder;
    document.getElementById("pay-amount").textContent = `${amount.toLocaleString("vi-VN")} ₫`;
    document.getElementById("pay-memo").textContent = memo;
    document.getElementById("pay-summary").innerHTML =
      `<div><b>Khách:</b> ${escapeHtml(state.customer)}</div>` +
      `<div><b>Số cards:</b> ${state.cards.reduce((a, c) => a + c.qty, 0)} (${state.cards.length} loại)</div>`;
    show("pay");
  });

  async function submitOrder() {
    const body = {
      batch_id: state.batchId,
      customer: state.customer,
      cards: state.cards.map((c) => ({
        url: c.url, site: c.site, card_name: c.card_name, card_type: c.card_type,
        qty: c.qty, unit_price_jpy: c.unit_price_jpy,
        auto_filled: c.auto_filled, notes: c.notes,
      })),
    };
    const resp = await fetch(C.APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      redirect: "follow",
    });
    const data = await resp.json();
    if (!data.ok) throw new Error(data.error || "submit_failed");
    return data.submission_id;
  }

  document.getElementById("btn-confirm-paid").addEventListener("click", async () => {
    const btn = document.getElementById("btn-confirm-paid");
    btn.disabled = true; btn.textContent = "Đang ghi nhận...";
    show("confirm");
    document.getElementById("conf-ref").textContent = "Đang lưu...";
    document.getElementById("conf-err").classList.add("hidden");
    try {
      const id = await submitOrder();
      state.submissionId = id;
      document.getElementById("conf-ref").textContent = id;
    } catch (e) {
      const err = document.getElementById("conf-err");
      err.innerHTML = `Lưu thất bại: <b>${escapeHtml(e.message)}</b>. ` +
        `Copy đoạn dưới gửi cho host qua chat:<br><pre>${escapeHtml(JSON.stringify({
          batch_id: state.batchId, customer: state.customer, cards: state.cards
        }, null, 2))}</pre>`;
      err.classList.remove("hidden");
      document.getElementById("conf-ref").textContent = "(chưa lưu được)";
    } finally {
      btn.disabled = false; btn.textContent = "Tôi đã chuyển khoản →";
    }
  });

  show("welcome");
  window._state = state; // for debugging
})();
