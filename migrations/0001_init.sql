CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  quote_number TEXT NOT NULL UNIQUE,
  share_token TEXT NOT NULL UNIQUE,
  is_public INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft',
  brand_preset TEXT NOT NULL DEFAULT 'mitrixo',
  brand_name TEXT NOT NULL DEFAULT 'MITRIXO',
  brand_subtitle TEXT NOT NULL DEFAULT 'Enterprise Software & SaaS Studio · Cairo',
  brand_website TEXT NOT NULL DEFAULT 'mitrixo.com',
  brand_email TEXT NOT NULL DEFAULT 'hello@mitrixo.com',
  brand_phone TEXT NOT NULL DEFAULT '+20 100 068 0580',
  service_key TEXT NOT NULL DEFAULT 'web72',
  service_label TEXT NOT NULL DEFAULT 'Website in 72 Hours',
  currency TEXT NOT NULL DEFAULT 'EGP',
  client_name TEXT NOT NULL DEFAULT '',
  client_company TEXT NOT NULL DEFAULT '',
  client_email TEXT NOT NULL DEFAULT '',
  project_name TEXT NOT NULL DEFAULT '',
  project_desc TEXT NOT NULL DEFAULT '',
  quote_date TEXT NOT NULL,
  valid_until TEXT NOT NULL,
  items_json TEXT NOT NULL DEFAULT '[]',
  discount REAL NOT NULL DEFAULT 0,
  tax REAL NOT NULL DEFAULT 0,
  subtotal REAL NOT NULL DEFAULT 0,
  grand_total REAL NOT NULL DEFAULT 0,
  timeline TEXT NOT NULL DEFAULT '',
  payment_terms TEXT NOT NULL DEFAULT '',
  closing_note TEXT NOT NULL DEFAULT '',
  client_response_note TEXT NOT NULL DEFAULT '',
  responded_at TEXT,
  view_count INTEGER NOT NULL DEFAULT 0,
  last_viewed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_quotes_updated_at ON quotes(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON quotes(status);
CREATE INDEX IF NOT EXISTS idx_quotes_share_token ON quotes(share_token);

CREATE TABLE IF NOT EXISTS custom_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  meta TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'EGP',
  timeline TEXT NOT NULL DEFAULT '',
  payment_terms TEXT NOT NULL DEFAULT '',
  closing_note TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_custom_templates_updated_at ON custom_templates(updated_at DESC);
