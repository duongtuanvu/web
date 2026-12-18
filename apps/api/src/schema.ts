import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
const doc = (name: string) =>
  sqliteTable(name, {
    id: text('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    data: text('data', { mode: 'json' }).notNull(),
    searchText: text('search_text').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  });
export const properties = doc('properties'),
  projects = doc('projects'),
  agents = doc('agents'),
  articles = doc('articles'),
  pages = doc('pages'),
  leads = doc('leads'),
  categories = doc('categories');
export const settings = sqliteTable('settings', {
  id: text().primaryKey(),
  data: text({ mode: 'json' }).notNull(),
});
export const staff = sqliteTable('staff', {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  role: text().notNull(),
  agentId: text('agent_id'),
  passwordHash: text('password_hash').notNull(),
  active: integer().notNull(),
  sessionVersion: integer('session_version').notNull(),
  createdAt: text('created_at').notNull(),
});
export const sessions = sqliteTable('sessions', {
  id: text().primaryKey(),
  staffId: text('staff_id').notNull(),
  expires: integer().notNull(),
});
