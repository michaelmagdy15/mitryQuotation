import {
  BrandPreset,
  Currency,
  CustomTemplateDto,
  CustomTemplateRow,
  LineItem,
  NormalizedQuoteInput,
  PublicQuoteDto,
  QuoteDto,
  QuoteRow,
  QuoteStatus,
} from "./types";

const VALID_CURRENCIES = new Set<Currency>(["EGP", "USD", "EUR"]);
const VALID_STATUSES = new Set<QuoteStatus>(["draft", "sent", "accepted", "declined"]);
const VALID_PRESETS = new Set<BrandPreset>(["mitrixo", "mitry_visuals", "custom"]);

const TOKEN_ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function str(val: unknown, fallback = "", maxLen = 4000): string {
  if (typeof val !== "string") return fallback;
  return val.slice(0, maxLen);
}

function num(val: unknown, fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  const n = typeof val === "number" ? val : typeof val === "string" ? parseFloat(val) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function normalizeLineItems(raw: unknown): LineItem[] {
  if (!Array.isArray(raw)) return [];
  const items: LineItem[] = [];
  for (const entry of raw.slice(0, 100)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    items.push({
      desc: str(obj.desc, "", 2000),
      qty: num(obj.qty, 0, 0, 100000),
      rate: num(obj.rate, 0, 0, 1000000000),
    });
  }
  return items;
}

export function computeTotals(items: LineItem[], discountPct: number, taxPct: number): {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
} {
  const d = num(discountPct, 0, 0, 100);
  const t = num(taxPct, 0, 0, 100);
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + num(item.qty, 0, 0) * num(item.rate, 0, 0), 0)
  );
  const discountAmount = roundMoney(subtotal * (d / 100));
  const afterDiscount = subtotal - discountAmount;
  const taxAmount = roundMoney(afterDiscount * (t / 100));
  const grandTotal = roundMoney(afterDiscount + taxAmount);
  return { subtotal, discountAmount, taxAmount, grandTotal };
}

export function generateShareToken(length = 24): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += TOKEN_ALPHABET[bytes[i] % TOKEN_ALPHABET.length];
  }
  return out;
}

export function computeNextQuoteNumber(
  existingNumbers: string[],
  prefix = "MTX",
  year = new Date().getUTCFullYear()
): string {
  const cleanPrefix = (prefix || "MTX").toUpperCase().replace(/[^A-Z0-9]/g, "") || "MTX";
  const fullPrefix = `${cleanPrefix}-${year}-`;
  let max = 0;
  for (const qn of existingNumbers) {
    if (typeof qn !== "string" || !qn.startsWith(fullPrefix)) continue;
    const suffix = qn.slice(fullPrefix.length);
    if (/^\d+$/.test(suffix)) {
      const parsed = parseInt(suffix, 10);
      if (parsed > max) max = parsed;
    }
  }
  return `${fullPrefix}${String(max + 1).padStart(3, "0")}`;
}

export function normalizeQuotePayload(raw: unknown): NormalizedQuoteInput {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const today = new Date().toISOString().slice(0, 10);
  const defaultValid = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const currencyRaw = str(obj.currency, "EGP", 10).toUpperCase() as Currency;
  const currency: Currency = VALID_CURRENCIES.has(currencyRaw) ? currencyRaw : "EGP";

  const statusRaw = str(obj.status, "draft", 20).toLowerCase() as QuoteStatus;
  const status: QuoteStatus = VALID_STATUSES.has(statusRaw) ? statusRaw : "draft";

  const presetRaw = str(obj.brandPreset, "mitrixo", 30).toLowerCase() as BrandPreset;
  const brandPreset: BrandPreset = VALID_PRESETS.has(presetRaw) ? presetRaw : "mitrixo";

  const items = normalizeLineItems(obj.items);
  const discount = num(obj.discount, 0, 0, 100);
  const tax = num(obj.tax, 0, 0, 100);
  const { subtotal, grandTotal } = computeTotals(items, discount, tax);

  const qnRaw = str(obj.quoteNumber, "", 60).trim();

  return {
    quoteNumber: qnRaw || undefined,
    isPublic: obj.isPublic === undefined ? true : Boolean(obj.isPublic),
    status,
    brandPreset,
    brandName: str(obj.brandName, "MITRIXO", 120).trim() || "MITRIXO",
    brandSubtitle: str(obj.brandSubtitle, "Enterprise Software & SaaS Studio · Cairo", 180).trim(),
    brandWebsite: str(obj.brandWebsite, "mitrixo.com", 120).trim() || "mitrixo.com",
    brandEmail: str(obj.brandEmail, "hello@mitrixo.com", 160).trim() || "hello@mitrixo.com",
    brandPhone: str(obj.brandPhone, "+20 100 068 0580", 60).trim(),
    serviceKey: str(obj.serviceKey, "web72", 60).trim() || "web72",
    serviceLabel: str(obj.serviceLabel, "Website in 72 Hours", 160).trim() || "Custom Quotation",
    currency,
    clientName: str(obj.clientName, "", 200).trim(),
    clientCompany: str(obj.clientCompany, "", 200).trim(),
    clientEmail: str(obj.clientEmail, "", 200).trim(),
    projectName: str(obj.projectName, "", 240).trim(),
    projectDesc: str(obj.projectDesc, "", 4000).trim(),
    quoteDate: /^\d{4}-\d{2}-\d{2}$/.test(str(obj.quoteDate, "")) ? str(obj.quoteDate) : today,
    validUntil: /^\d{4}-\d{2}-\d{2}$/.test(str(obj.validUntil, ""))
      ? str(obj.validUntil)
      : defaultValid,
    items,
    discount,
    tax,
    subtotal,
    grandTotal,
    timeline: str(obj.timeline, "", 300).trim(),
    paymentTerms: str(obj.paymentTerms, "50/50 — 50% upfront, 50% on delivery", 300).trim(),
    closingNote: str(obj.closingNote, "", 2000).trim(),
  };
}

function parseItemsJson(raw: string): LineItem[] {
  try {
    return normalizeLineItems(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function rowToQuoteDto(row: QuoteRow): QuoteDto {
  const currency = VALID_CURRENCIES.has(row.currency as Currency)
    ? (row.currency as Currency)
    : "EGP";
  const status = VALID_STATUSES.has(row.status as QuoteStatus)
    ? (row.status as QuoteStatus)
    : "draft";
  const brandPreset = VALID_PRESETS.has(row.brand_preset as BrandPreset)
    ? (row.brand_preset as BrandPreset)
    : "mitrixo";

  return {
    id: row.id,
    quoteNumber: row.quote_number,
    shareToken: row.share_token,
    isPublic: Boolean(row.is_public),
    status,
    brandPreset,
    brandName: row.brand_name,
    brandSubtitle: row.brand_subtitle,
    brandWebsite: row.brand_website,
    brandEmail: row.brand_email,
    brandPhone: row.brand_phone,
    serviceKey: row.service_key,
    serviceLabel: row.service_label,
    currency,
    clientName: row.client_name,
    clientCompany: row.client_company,
    clientEmail: row.client_email,
    projectName: row.project_name,
    projectDesc: row.project_desc,
    quoteDate: row.quote_date,
    validUntil: row.valid_until,
    items: parseItemsJson(row.items_json),
    discount: row.discount,
    tax: row.tax,
    subtotal: row.subtotal,
    grandTotal: row.grand_total,
    timeline: row.timeline,
    paymentTerms: row.payment_terms,
    closingNote: row.closing_note,
    clientResponseNote: row.client_response_note || "",
    respondedAt: row.responded_at || null,
    viewCount: Number(row.view_count || 0),
    lastViewedAt: row.last_viewed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function rowToPublicQuoteDto(row: QuoteRow): PublicQuoteDto {
  const full = rowToQuoteDto(row);
  return {
    quoteNumber: full.quoteNumber,
    status: full.status,
    brandName: full.brandName,
    brandSubtitle: full.brandSubtitle,
    brandWebsite: full.brandWebsite,
    brandEmail: full.brandEmail,
    brandPhone: full.brandPhone,
    serviceLabel: full.serviceLabel,
    currency: full.currency,
    clientName: full.clientName,
    clientCompany: full.clientCompany,
    clientEmail: full.clientEmail,
    projectName: full.projectName,
    projectDesc: full.projectDesc,
    quoteDate: full.quoteDate,
    validUntil: full.validUntil,
    items: full.items,
    discount: full.discount,
    tax: full.tax,
    subtotal: full.subtotal,
    grandTotal: full.grandTotal,
    timeline: full.timeline,
    paymentTerms: full.paymentTerms,
    closingNote: full.closingNote,
    clientResponseNote: full.clientResponseNote,
    respondedAt: full.respondedAt,
  };
}

export function rowToCustomTemplateDto(row: CustomTemplateRow): CustomTemplateDto {
  const currency = VALID_CURRENCIES.has(row.currency as Currency)
    ? (row.currency as Currency)
    : "EGP";
  return {
    id: row.id,
    name: row.name,
    meta: row.meta,
    currency,
    timeline: row.timeline,
    paymentTerms: row.payment_terms,
    closingNote: row.closing_note,
    items: parseItemsJson(row.items_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
