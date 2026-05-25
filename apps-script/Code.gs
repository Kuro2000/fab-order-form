// Apps Script web app for FAB order intake.
// Deploy as: Execute as = Me, Access = Anyone.

const SPREADSHEET_ID = "1ng_A3WyVDn6okvAJYBcxKscBruYdVcPCFXs6x-6XiMA";

function doPost(e) {
  let body;
  try {
    // Browser path: form sends URLSearchParams `payload=<json>` to avoid CORS preflight.
    // CLI/curl path: raw JSON body via e.postData.contents (backwards-compatible).
    const raw = (e.parameter && e.parameter.payload) || (e.postData && e.postData.contents);
    body = JSON.parse(raw);
  } catch (err) {
    return jsonOut({ ok: false, error: "bad_json" });
  }
  if (body.action === "mark_processed") return handleMarkProcessed(body);

  const validation = validateSubmit(body);
  if (!validation.ok) return jsonOut({ ok: false, error: validation.error });

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = getOrCreateSheet(ss, body.batch_id);
  const submissionId = nextSubmissionId(sheet, body.batch_id);
  const submittedAt = new Date();
  const rows = body.cards.map((c) => [
    submissionId,
    submittedAt,
    body.customer,
    c.url,
    c.site,
    c.card_name,
    c.card_type,
    c.qty,
    c.unit_price_jpy,
    null, // subtotal_jpy formula filled below
    c.auto_filled ? true : false,
    false, // processed
    c.notes || "",
  ]);
  const startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, rows.length, rows[0].length).setValues(rows);
  for (let i = 0; i < rows.length; i++) {
    const r = startRow + i;
    sheet.getRange(r, 10).setFormula(`=H${r}*I${r}`);
  }
  return jsonOut({ ok: true, submission_id: submissionId });
}

function doGet(e) {
  const action = e.parameter.action || "list";
  const batchId = e.parameter.batch;
  if (action !== "list") return jsonOut({ ok: false, error: "unsupported_action" });
  if (!batchId) return jsonOut({ ok: false, error: "missing_batch" });
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(batchId);
  if (!sheet) return jsonOut({ ok: true, rows: [] });
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return jsonOut({ ok: true, rows: [] });
  const values = sheet.getRange(2, 1, lastRow - 1, 13).getValues();
  const rows = values
    .map(rowToObj)
    .filter((r) => r.processed === false);
  return jsonOut({ ok: true, rows });
}

function handleMarkProcessed(body) {
  if (!body.batch_id || !Array.isArray(body.submission_ids)) {
    return jsonOut({ ok: false, error: "bad_mark_payload" });
  }
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(body.batch_id);
  if (!sheet) return jsonOut({ ok: false, error: "sheet_not_found" });
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return jsonOut({ ok: true, updated: 0 });
  const idCol = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  const targets = new Set(body.submission_ids);
  let updated = 0;
  for (let i = 0; i < idCol.length; i++) {
    if (targets.has(idCol[i])) {
      sheet.getRange(2 + i, 12).setValue(true);
      updated++;
    }
  }
  return jsonOut({ ok: true, updated });
}

function validateSubmit(body) {
  if (!body || typeof body !== "object") return { ok: false, error: "body_not_object" };
  if (!body.batch_id || typeof body.batch_id !== "string") return { ok: false, error: "missing_batch_id" };
  if (!body.customer || typeof body.customer !== "string") return { ok: false, error: "missing_customer" };
  if (!Array.isArray(body.cards) || body.cards.length === 0) return { ok: false, error: "no_cards" };
  for (const c of body.cards) {
    if (!c.url || !c.site || !c.card_name || !c.qty || !c.unit_price_jpy) {
      return { ok: false, error: "card_missing_field" };
    }
    if (!Number.isInteger(c.qty) || c.qty < 1 || c.qty > 100) {
      return { ok: false, error: "bad_qty" };
    }
    if (!Number.isInteger(c.unit_price_jpy) || c.unit_price_jpy < 1) {
      return { ok: false, error: "bad_price" };
    }
  }
  return { ok: true };
}

function getOrCreateSheet(ss, batchId) {
  let sheet = ss.getSheetByName(batchId);
  if (sheet) return sheet;
  sheet = ss.insertSheet(batchId);
  const headers = [
    "submission_id","submitted_at","customer","card_url","site",
    "card_name","card_type","qty","unit_price_jpy","subtotal_jpy",
    "auto_filled","processed","notes",
  ];
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
  sheet.setFrozenRows(1);
  return sheet;
}

function nextSubmissionId(sheet, batchId) {
  const today = Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd");
  const prefix = `S-${batchId.replace(/-/g, "")}-${today}-`;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return `${prefix}001`;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
  const sameDay = ids.filter((id) => typeof id === "string" && id.startsWith(prefix));
  const next = String(sameDay.length + 1).padStart(3, "0");
  return `${prefix}${next}`;
}

function rowToObj(row) {
  return {
    submission_id: row[0],
    submitted_at: row[1] instanceof Date ? row[1].toISOString() : row[1],
    customer: row[2],
    card_url: row[3],
    site: row[4],
    card_name: row[5],
    card_type: row[6],
    qty: row[7],
    unit_price_jpy: row[8],
    subtotal_jpy: row[9],
    auto_filled: row[10] === true || row[10] === "TRUE",
    processed: row[11] === true || row[11] === "TRUE",
    notes: row[12] || "",
  };
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
