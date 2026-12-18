-- Schema v1; business documents are validated against src/model.ts before writes.
CREATE TABLE agents (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT NOT NULL UNIQUE,
 data TEXT NOT NULL CHECK(json_valid(data) AND json_type(data)='object'),
 search_text TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX agents_created ON agents(created_at DESC,id);
CREATE TABLE projects (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT NOT NULL UNIQUE,
 data TEXT NOT NULL CHECK(json_valid(data) AND json_type(data)='object'),
 search_text TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX projects_created ON projects(created_at DESC,id);
CREATE TABLE properties (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT NOT NULL UNIQUE,
 data TEXT NOT NULL CHECK(json_valid(data) AND json_type(data)='object'),
 search_text TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX properties_created ON properties(created_at DESC,id);
CREATE TABLE articles (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT NOT NULL UNIQUE,
 data TEXT NOT NULL CHECK(json_valid(data) AND json_type(data)='object'),
 search_text TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX articles_created ON articles(created_at DESC,id);
CREATE TABLE pages (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT NOT NULL UNIQUE,
 data TEXT NOT NULL CHECK(json_valid(data) AND json_type(data)='object'),
 search_text TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX pages_created ON pages(created_at DESC,id);
CREATE TABLE leads (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT NOT NULL UNIQUE,
 data TEXT NOT NULL CHECK(json_valid(data) AND json_type(data)='object'),
 search_text TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX leads_created ON leads(created_at DESC,id);
CREATE INDEX projects_status ON projects(json_extract(data,'$.status'),created_at DESC);
CREATE INDEX properties_status ON properties(json_extract(data,'$.status'),created_at DESC);
CREATE INDEX articles_status ON articles(json_extract(data,'$.status'),created_at DESC);
CREATE INDEX pages_status ON pages(json_extract(data,'$.status'),created_at DESC);
CREATE INDEX leads_status ON leads(json_extract(data,'$.status'),created_at DESC);
CREATE INDEX properties_purpose ON properties(json_extract(data,'$.purpose'));
CREATE INDEX properties_price ON properties(json_extract(data,'$.price'));
CREATE INDEX properties_area ON properties(json_extract(data,'$.area'));
CREATE INDEX properties_agentId ON properties(json_extract(data,'$.agentId'));
CREATE INDEX properties_projectId ON properties(json_extract(data,'$.projectId'));
CREATE INDEX properties_district ON properties(json_extract(data,'$.district'));
CREATE INDEX properties_city ON properties(json_extract(data,'$.city'));
CREATE INDEX leads_agentId ON leads(json_extract(data,'$.agentId'));
CREATE INDEX leads_propertyId ON leads(json_extract(data,'$.propertyId'));
CREATE INDEX leads_projectId ON leads(json_extract(data,'$.projectId'));
CREATE INDEX leads_viewingAt ON leads(json_extract(data,'$.viewingAt'));

CREATE TABLE settings (id TEXT PRIMARY KEY CHECK(id='site'), data TEXT NOT NULL CHECK(json_valid(data)));
CREATE TABLE staff (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 role TEXT NOT NULL CHECK(role IN ('admin','manager','editor','agent')),
 agent_id TEXT REFERENCES agents(id) ON DELETE RESTRICT,
 password_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)), session_version INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX staff_role ON staff(role,active);
CREATE TABLE sessions (id TEXT PRIMARY KEY, staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX sessions_expires ON sessions(expires);
CREATE TABLE rate_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX limits_exp ON rate_limits(expires);
CREATE TABLE media (key TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes INTEGER NOT NULL, staff_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE redirects (resource TEXT NOT NULL, slug TEXT NOT NULL, entity_id TEXT NOT NULL, PRIMARY KEY(resource,slug));
CREATE TABLE visits (day TEXT NOT NULL, property_id TEXT NOT NULL, hits INTEGER NOT NULL, PRIMARY KEY(day,property_id));
CREATE INDEX visits_by_property ON visits(property_id);
