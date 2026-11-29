export type Currency = "EGP" | "USD" | "EUR";
export type QuoteStatus = "draft" | "sent" | "accepted" | "declined";
export type BrandPreset = "mitrixo" | "mitry_visuals" | "custom";

export interface LineItem {
  desc: string;
  qty: number;
  rate: number;
}

export interface Env {
  DB?: D1Database;
  ASSETS?: Fetcher;
  ADMIN_USERNAME?: string;
  ADMIN_PASSWORD?: string;
  AUTH_SECRET?: string;
}

export interface QuoteRow {
  id: string;
  quote_number: string;
  share_token: string;
  is_public: number;
  status: string;
  brand_preset: string;
  brand_name: string;
  brand_subtitle: string;
  brand_website: string;
  brand_email: string;
  brand_phone: string;
  service_key: string;
  service_label: string;
  currency: string;
  client_name: string;
  client_company: string;
  client_email: string;
  project_name: string;
  project_desc: string;
  quote_date: string;
  valid_until: string;
  items_json: string;
  discount: number;
  tax: number;
  subtotal: number;
  grand_total: number;
  timeline: string;
  payment_terms: string;
  closing_note: string;
  client_response_note: string;
  responded_at: string | null;
  view_count: number;
  last_viewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuoteDto {
  id: string;
  quoteNumber: string;
  shareToken: string;
  isPublic: boolean;
  status: QuoteStatus;
  brandPreset: BrandPreset;
  brandName: string;
  brandSubtitle: string;
  brandWebsite: string;
  brandEmail: string;
  brandPhone: string;
  serviceKey: string;
  serviceLabel: string;
  currency: Currency;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  projectName: string;
  projectDesc: string;
  quoteDate: string;
  validUntil: string;
  items: LineItem[];
  discount: number;
  tax: number;
  subtotal: number;
  grandTotal: number;
  timeline: string;
  paymentTerms: string;
  closingNote: string;
  clientResponseNote: string;
  respondedAt: string | null;
  viewCount: number;
  lastViewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicQuoteDto {
  quoteNumber: string;
  status: QuoteStatus;
  brandName: string;
  brandSubtitle: string;
  brandWebsite: string;
  brandEmail: string;
  brandPhone: string;
  serviceLabel: string;
  currency: Currency;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  projectName: string;
  projectDesc: string;
  quoteDate: string;
  validUntil: string;
  items: LineItem[];
  discount: number;
  tax: number;
  subtotal: number;
  grandTotal: number;
  timeline: string;
  paymentTerms: string;
  closingNote: string;
  clientResponseNote: string;
  respondedAt: string | null;
}

export interface NormalizedQuoteInput {
  quoteNumber?: string;
  isPublic: boolean;
  status: QuoteStatus;
  brandPreset: BrandPreset;
  brandName: string;
  brandSubtitle: string;
  brandWebsite: string;
  brandEmail: string;
  brandPhone: string;
  serviceKey: string;
  serviceLabel: string;
  currency: Currency;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  projectName: string;
  projectDesc: string;
  quoteDate: string;
  validUntil: string;
  items: LineItem[];
  discount: number;
  tax: number;
  subtotal: number;
  grandTotal: number;
  timeline: string;
  paymentTerms: string;
  closingNote: string;
}

export interface CustomTemplateRow {
  id: string;
  name: string;
  meta: string;
  currency: string;
  timeline: string;
  payment_terms: string;
  closing_note: string;
  items_json: string;
  created_at: string;
  updated_at: string;
}

export interface CustomTemplateDto {
  id: string;
  name: string;
  meta: string;
  currency: Currency;
  timeline: string;
  paymentTerms: string;
  closingNote: string;
  items: LineItem[];
  createdAt: string;
  updatedAt: string;
}
