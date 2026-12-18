CREATE TABLE categories (
 id TEXT PRIMARY KEY NOT NULL,
 slug TEXT NOT NULL UNIQUE,
 data TEXT NOT NULL CHECK(json_valid(data) AND json_type(data)='object'),
 search_text TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updated_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX categories_name ON categories(json_extract(data,'$.name') COLLATE NOCASE);
CREATE INDEX categories_created ON categories(created_at DESC,id);
CREATE INDEX articles_category ON articles(json_extract(data,'$.category'));
