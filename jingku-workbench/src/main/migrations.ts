import type Database from 'better-sqlite3'

interface Migration { version: number; name: string; sql: string }

const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_business_schema',
    sql: `
      CREATE TABLE suppliers (
        id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, contact_name TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );

      CREATE TABLE products (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, short_name TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL CHECK(status IN ('active','disabled','draft')), brand TEXT NOT NULL DEFAULT '',
        supplier_id TEXT REFERENCES suppliers(id) ON DELETE SET NULL, supplier_sku TEXT NOT NULL DEFAULT '', internal_sku TEXT NOT NULL DEFAULT '',
        glasses_type TEXT NOT NULL, frame_type TEXT NOT NULL DEFAULT '', frame_shape TEXT NOT NULL DEFAULT '', frame_material TEXT NOT NULL DEFAULT '',
        lens_material TEXT NOT NULL DEFAULT '', lens_function TEXT NOT NULL DEFAULT '', style_tags_json TEXT NOT NULL DEFAULT '[]',
        audience_tags_json TEXT NOT NULL DEFAULT '[]', gender TEXT NOT NULL DEFAULT '', age_group TEXT NOT NULL DEFAULT '',
        face_shape_tags_json TEXT NOT NULL DEFAULT '[]', scene_tags_json TEXT NOT NULL DEFAULT '[]', description TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
        frame_width_mm REAL, lens_width_mm REAL, lens_height_mm REAL, bridge_width_mm REAL, temple_length_mm REAL, weight_g REAL,
        primary_image_path TEXT NOT NULL DEFAULT '', is_sample INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );

      CREATE TABLE skus (
        id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        frame_color TEXT NOT NULL DEFAULT '', lens_color TEXT NOT NULL DEFAULT '', lens_function TEXT NOT NULL DEFAULT '', barcode TEXT NOT NULL DEFAULT '',
        stock_current INTEGER NOT NULL DEFAULT 0 CHECK(stock_current >= 0), safety_stock INTEGER NOT NULL DEFAULT 0 CHECK(safety_stock >= 0),
        stock_in_transit INTEGER NOT NULL DEFAULT 0 CHECK(stock_in_transit >= 0), stock_reserved INTEGER NOT NULL DEFAULT 0 CHECK(stock_reserved >= 0),
        purchase_cost_cents INTEGER NOT NULL DEFAULT 0 CHECK(purchase_cost_cents >= 0), packaging_cost_cents INTEGER NOT NULL DEFAULT 0 CHECK(packaging_cost_cents >= 0),
        domestic_shipping_cents INTEGER NOT NULL DEFAULT 0 CHECK(domestic_shipping_cents >= 0), suggested_retail_price_cents INTEGER NOT NULL DEFAULT 0 CHECK(suggested_retail_price_cents >= 0),
        suggested_wholesale_price_cents INTEGER NOT NULL DEFAULT 0 CHECK(suggested_wholesale_price_cents >= 0), minimum_price_cents INTEGER NOT NULL DEFAULT 0 CHECK(minimum_price_cents >= 0),
        moq INTEGER NOT NULL DEFAULT 1 CHECK(moq >= 1), restock_days INTEGER NOT NULL DEFAULT 0 CHECK(restock_days >= 0),
        status TEXT NOT NULL CHECK(status IN ('active','disabled','out_of_stock')), image_path TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
        is_sample INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );

      CREATE TABLE schemes (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','completed')),
        target_market TEXT NOT NULL DEFAULT '', country_region TEXT NOT NULL DEFAULT '', sales_channel TEXT NOT NULL DEFAULT '', target_audience TEXT NOT NULL DEFAULT '',
        use_scenario TEXT NOT NULL DEFAULT '', theme TEXT NOT NULL DEFAULT '', budget_limit_cents INTEGER, target_sku_count INTEGER NOT NULL DEFAULT 1,
        target_purchase_quantity INTEGER NOT NULL DEFAULT 1, target_retail_min_cents INTEGER, target_retail_max_cents INTEGER,
        target_wholesale_min_cents INTEGER, target_wholesale_max_cents INTEGER, min_margin_bps INTEGER,
        prioritize_inventory INTEGER NOT NULL DEFAULT 0, exclude_low_stock INTEGER NOT NULL DEFAULT 0, only_in_stock INTEGER NOT NULL DEFAULT 0,
        filters_json TEXT NOT NULL DEFAULT '{}', notes TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', risk_summary TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, completed_at TEXT
      );

      CREATE TABLE scheme_items (
        id TEXT PRIMARY KEY, scheme_id TEXT NOT NULL REFERENCES schemes(id) ON DELETE CASCADE, sku_id TEXT REFERENCES skus(id) ON DELETE SET NULL,
        quantity INTEGER NOT NULL CHECK(quantity >= 1), role TEXT NOT NULL, locked INTEGER NOT NULL DEFAULT 0, sort_order INTEGER NOT NULL DEFAULT 0,
        selection_score REAL NOT NULL DEFAULT 0, reasons_json TEXT NOT NULL DEFAULT '[]', risks_json TEXT NOT NULL DEFAULT '[]',
        snapshot_product_name TEXT NOT NULL, snapshot_sku_code TEXT NOT NULL, snapshot_frame_color TEXT NOT NULL DEFAULT '', snapshot_lens_color TEXT NOT NULL DEFAULT '',
        snapshot_purchase_cost_cents INTEGER NOT NULL, snapshot_packaging_cost_cents INTEGER NOT NULL, snapshot_domestic_shipping_cents INTEGER NOT NULL,
        snapshot_retail_price_cents INTEGER NOT NULL, snapshot_wholesale_price_cents INTEGER NOT NULL, snapshot_stock INTEGER NOT NULL,
        snapshot_image_path TEXT NOT NULL DEFAULT '', snapshot_sku_updated_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );

      CREATE TABLE profit_calculations (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, source_type TEXT NOT NULL, source_scheme_id TEXT REFERENCES schemes(id) ON DELETE SET NULL,
        sales_mode TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','completed')), currency TEXT NOT NULL DEFAULT 'CNY',
        notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );

      CREATE TABLE profit_items (
        id TEXT PRIMARY KEY, calculation_id TEXT NOT NULL REFERENCES profit_calculations(id) ON DELETE CASCADE,
        sku_id TEXT REFERENCES skus(id) ON DELETE SET NULL, source_scheme_item_id TEXT REFERENCES scheme_items(id) ON DELETE SET NULL,
        product_name TEXT NOT NULL, sku_code TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity >= 1), selling_price_cents INTEGER NOT NULL CHECK(selling_price_cents >= 0),
        purchase_cost_cents INTEGER NOT NULL CHECK(purchase_cost_cents >= 0), packaging_cost_cents INTEGER NOT NULL CHECK(packaging_cost_cents >= 0),
        domestic_shipping_cents INTEGER NOT NULL CHECK(domestic_shipping_cents >= 0), snapshot_image_path TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );

      CREATE TABLE profit_scenarios (
        id TEXT PRIMARY KEY, calculation_id TEXT NOT NULL REFERENCES profit_calculations(id) ON DELETE CASCADE, kind TEXT NOT NULL, name TEXT NOT NULL,
        sales_quantity INTEGER NOT NULL, price_adjustment_bps INTEGER NOT NULL DEFAULT 0, discount_bps INTEGER NOT NULL DEFAULT 0,
        shipping_income_cents INTEGER NOT NULL DEFAULT 0, other_income_cents INTEGER NOT NULL DEFAULT 0,
        case_cost_cents INTEGER NOT NULL DEFAULT 0, cloth_cost_cents INTEGER NOT NULL DEFAULT 0, accessory_cost_cents INTEGER NOT NULL DEFAULT 0, quality_cost_cents INTEGER NOT NULL DEFAULT 0,
        domestic_transport_cents INTEGER NOT NULL DEFAULT 0, storage_cost_cents INTEGER NOT NULL DEFAULT 0, labor_cost_cents INTEGER NOT NULL DEFAULT 0,
        other_fixed_cost_cents INTEGER NOT NULL DEFAULT 0, other_unit_cost_cents INTEGER NOT NULL DEFAULT 0,
        platform_commission_bps INTEGER NOT NULL DEFAULT 0, payment_fee_bps INTEGER NOT NULL DEFAULT 0, influencer_commission_bps INTEGER NOT NULL DEFAULT 0,
        advertising_cost_cents INTEGER NOT NULL DEFAULT 0, coupon_cents INTEGER NOT NULL DEFAULT 0, campaign_fee_cents INTEGER NOT NULL DEFAULT 0, other_channel_cost_cents INTEGER NOT NULL DEFAULT 0,
        domestic_express_cents INTEGER NOT NULL DEFAULT 0, international_first_leg_cents INTEGER NOT NULL DEFAULT 0, international_last_leg_cents INTEGER NOT NULL DEFAULT 0,
        customs_cost_cents INTEGER NOT NULL DEFAULT 0, tariff_cents INTEGER NOT NULL DEFAULT 0, insurance_cents INTEGER NOT NULL DEFAULT 0, overseas_warehouse_cents INTEGER NOT NULL DEFAULT 0,
        return_rate_bps INTEGER NOT NULL DEFAULT 0, return_handling_cost_cents INTEGER NOT NULL DEFAULT 0, damage_rate_bps INTEGER NOT NULL DEFAULT 0,
        lost_rate_bps INTEGER NOT NULL DEFAULT 0, exchange_loss_bps INTEGER NOT NULL DEFAULT 0, after_sales_bps INTEGER NOT NULL DEFAULT 0,
        exchange_rate_micros INTEGER NOT NULL DEFAULT 1000000, target_net_margin_bps INTEGER NOT NULL DEFAULT 1500,
        result_json TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        UNIQUE(calculation_id, kind)
      );

      CREATE TABLE settings (
        id INTEGER PRIMARY KEY CHECK(id = 1), ai_enabled INTEGER NOT NULL DEFAULT 0, ai_base_url TEXT NOT NULL DEFAULT 'https://api.openai.com/v1',
        encrypted_api_key TEXT NOT NULL DEFAULT '', api_key_suffix TEXT NOT NULL DEFAULT '', ai_model TEXT NOT NULL DEFAULT 'gpt-4.1-mini',
        ai_temperature REAL NOT NULL DEFAULT 0.3, currency TEXT NOT NULL DEFAULT 'CNY', auto_backup INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL
      );

      CREATE TABLE backups (
        id TEXT PRIMARY KEY, path TEXT NOT NULL, reason TEXT NOT NULL, file_size INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
      );

      INSERT INTO settings (id, updated_at) VALUES (1, datetime('now'));
      CREATE INDEX idx_products_name ON products(name);
      CREATE INDEX idx_products_type_status ON products(glasses_type, status);
      CREATE INDEX idx_products_supplier ON products(supplier_id);
      CREATE INDEX idx_products_updated ON products(updated_at DESC);
      CREATE INDEX idx_skus_product ON skus(product_id);
      CREATE INDEX idx_skus_code ON skus(code);
      CREATE INDEX idx_skus_stock ON skus(stock_current);
      CREATE INDEX idx_scheme_items_scheme ON scheme_items(scheme_id, sort_order);
      CREATE INDEX idx_scheme_items_sku ON scheme_items(sku_id);
      CREATE INDEX idx_schemes_updated ON schemes(updated_at DESC);
      CREATE INDEX idx_profit_items_calculation ON profit_items(calculation_id);
      CREATE INDEX idx_profit_scenarios_calculation ON profit_scenarios(calculation_id);
      CREATE INDEX idx_profits_updated ON profit_calculations(updated_at DESC);
    `
  },
  {
    version: 2,
    name: 'migrate_sample_brand_to_yuguangli',
    sql: `UPDATE products SET brand = '余光里测试品牌' WHERE is_sample = 1 AND brand = '镜库测试品牌';`
  }
]

export function runMigrations(db: Database.Database): void {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL
  )`)
  const applied = new Set((db.prepare('SELECT version FROM schema_migrations').all() as Array<{ version: number }>).map((row) => row.version))
  const insert = db.prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)')
  for (const migration of migrations) {
    if (applied.has(migration.version)) continue
    db.transaction(() => {
      db.exec(migration.sql)
      insert.run(migration.version, migration.name, new Date().toISOString())
    })()
  }
}
