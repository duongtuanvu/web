import { z } from 'zod';
export const resources = [
  'properties',
  'projects',
  'agents',
  'articles',
  'pages',
  'leads',
  'categories',
] as const;
export type Resource = (typeof resources)[number];
export const roles = ['admin', 'manager', 'agent', 'editor'] as const;
export type Role = (typeof roles)[number];
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  agentId: string | null;
}
export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  JWT_SECRET?: string;
  PUBLIC_ORIGIN?: string;
  REALTY_DEMO?: string;
}
export type App = {
  Bindings: Env;
  Variables: { user: User; sessionId: string };
};
export const fold = (v: string) =>
  v.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
export const slugify = (v: string) =>
  fold(v)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150);
export const string = (n = 300) => z.string().trim().max(n);
const required = (n = 300) => z.string().trim().min(1).max(n);
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(180);
const ref = z.string().trim().max(100).nullable().optional();
const price = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const url = string(1800).refine(
  (v) =>
    !v ||
    /^\/(?!\/)[^\\\s]*$/.test(v) ||
    (() => {
      try {
        return new URL(v).protocol === 'https:';
      } catch {
        return false;
      }
    })(),
  'Đường dẫn phải bắt đầu bằng / hoặc https://',
);
const phone = string(35);
const email = z.union([z.email().max(254), z.literal('')]);
const medias = {
  images: z.array(url).max(40).default([]),
  coverImage: url.default(''),
  floorPlan: url.default(''),
};
const coordinates = {
  lat: z.number().min(-90).max(90).nullable().default(null),
  lng: z.number().min(-180).max(180).nullable().default(null),
};
const place = {
  city: string(90).default(''),
  district: string(100).default(''),
  address: string(350).default(''),
  ...coordinates,
};
const amenities = z.array(required(100)).max(80).default([]);
const textStatus = z.enum(['draft', 'published', 'hidden']).default('draft');
const common = { title: required(250), slug: slug.optional() };
export const typeEnum = z.enum([
  'apartment',
  'house',
  'villa',
  'townhouse',
  'shophouse',
  'land',
  'office',
  'retail',
]);
export const property = z.object({
  ...common,
  type: typeEnum,
  purpose: z.enum(['sale', 'rent']),
  price,
  area: z.number().positive().max(1e9),
  bedrooms: z.number().int().min(0).max(200).default(0),
  bathrooms: z.number().int().min(0).max(200).default(0),
  ...place,
  direction: string(70).default(''),
  furniture: string(100).default(''),
  amenities,
  description: string(30000).default(''),
  legal: string(1000).default(''),
  ...medias,
  videoUrl: url.default(''),
  panoramaUrl: url.default(''),
  projectId: ref,
  agentId: ref,
  status: z
    .enum(['draft', 'published', 'sold', 'rented', 'hidden'])
    .default('draft'),
  featured: z.boolean().default(false),
  seoTitle: string(200).default(''),
  seoDescription: string(500).default(''),
});
export const project = z.object({
  ...common,
  ...place,
  developer: string().default(''),
  description: string(30000).default(''),
  amenities,
  ...medias,
  progress: string(10000).default(''),
  status: textStatus,
  featured: z.boolean().default(false),
});
export const agent = z.object({
  name: required(160),
  slug: slug.optional(),
  title: string().default(''),
  phone: phone.default(''),
  email: email.default(''),
  zalo: string().default(''),
  avatar: url.default(''),
  bio: string(5000).default(''),
});
export const article = z.object({
  ...common,
  excerpt: string(1200).default(''),
  body: string(60000).default(''),
  category: string(100).default('Tin tức'),
  coverImage: url.default(''),
  status: textStatus,
});
export const page = z.object({
  ...common,
  body: string(60000).default(''),
  status: textStatus,
});
export const leadStatus = z.enum([
  'new',
  'contacted',
  'consulting',
  'scheduled',
  'negotiating',
  'won',
  'lost',
]);
export const leadInput = z.object({
  name: required(160),
  phone: required(35).regex(/^[+()\d\s.\-]{6,35}$/),
  email: email.default(''),
  need: string(3000).default(''),
  budget: price.nullable().default(null),
  propertyId: ref,
  projectId: ref,
  source: string(160).default('website'),
  kind: z.enum(['consultation', 'viewing']).default('consultation'),
  viewingAt: z.string().datetime({ offset: true }).nullable().optional(),
});
export const lead = leadInput.extend({
  agentId: ref,
  status: leadStatus.default('new'),
});
export const models = {
  properties: property,
  projects: project,
  agents: agent,
  articles: article,
  pages: page,
  leads: lead,
  categories: z.object({ name: required(100), slug: slug.optional() }),
};
export const staffCreate = z.object({
  name: required(160),
  email: z
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  role: z.enum(roles),
  password: z.string().min(12).max(160),
  agentId: ref,
  active: z.boolean().default(true),
});
export const staffUpdate = staffCreate.partial();
const menu = z.array(z.object({ label: required(100), href: url })).max(50);
export const settingsSchema = z.object({
  brandName: required(120),
  logo: url,
  favicon: url,
  theme: z.enum(['luxury', 'marketplace', 'project']),
  primaryColor: string(10).regex(/^#[0-9a-fA-F]{6}$/),
  font: string(100),
  banner: url,
  hotline: phone,
  zalo: string(),
  email,
  facebook: url,
  address: string(),
  footer: string(3000),
  about: string(8000),
  seoTitle: string(200),
  seoDescription: string(500),
  indexEnabled: z.boolean(),
  modules: z.record(
    z.string().regex(/^[a-zA-Z][a-zA-Z0-9]{0,39}$/),
    z.boolean(),
  ),
  menu,
  partners: z
    .array(z.object({ name: required(160), url: url.optional() }))
    .max(60),
  banners: z
    .array(z.object({ title: required(160), image: url, href: url.optional() }))
    .max(20),
});
export const defaultSettings = {
  brandName: 'LinhSumi Realty',
  logo: '',
  favicon: '',
  theme: 'luxury',
  primaryColor: '#142c35',
  font: 'Be Vietnam Pro',
  banner: '',
  hotline: '',
  zalo: '',
  email: '',
  facebook: '',
  address: '',
  footer: 'Dữ liệu minh họa',
  about: '',
  seoTitle: 'LinhSumi Realty',
  seoDescription: 'Không gian sống và bất động sản minh họa',
  indexEnabled: false,
  modules: Object.fromEntries(
    [
      'properties',
      'projects',
      'articles',
      'agents',
      'contact',
      'map',
      'comparison',
      'loan',
      'smartSearch',
    ].map((x) => [x, true]),
  ),
  menu: [],
  partners: [],
  banners: [],
};
export type Doc = Record<string, any>;
export function searchText(d: Doc) {
  const keys = [
    'title',
    'name',
    'slug',
    'city',
    'district',
    'address',
    'description',
    'excerpt',
    'category',
    'amenities',
    'need',
    'status',
    'phone',
    'email',
    'source',
    'developer',
    'legal',
    'furniture',
    'direction',
  ];
  return fold(keys.map((k) => d[k] ?? '').join(' ')).slice(0, 55000);
}
export function allowed(
  r: Resource,
  mode: 'read' | 'write' | 'delete',
  u: User,
) {
  if (u.role === 'admin' || u.role === 'manager') return true;
  if (u.role === 'editor') {
    if (mode === 'delete')
      return r === 'articles' || r === 'pages' || r === 'categories';
    if (mode === 'write')
      return [
        'properties',
        'projects',
        'articles',
        'pages',
        'categories',
      ].includes(r);
    return r !== 'leads';
  }
  if (mode === 'delete') return false;
  if (mode === 'write')
    return !!u.agentId && (r === 'properties' || r === 'leads');
  return ['properties', 'leads', 'projects', 'agents'].includes(r);
}
export const uid = () => crypto.randomUUID();
export class ApiError extends Error {
  constructor(
    public status: number,
    msg: string,
  ) {
    super(msg);
  }
}
export const invalid = (msg: string): never => {
  throw new ApiError(400, msg);
};
export const missing = (): never => {
  throw new ApiError(404, 'Không tìm thấy dữ liệu.');
};
export const forbidden = (): never => {
  throw new ApiError(403, 'Bạn không có quyền thực hiện thao tác này.');
};
