'use strict';
/**
 * «صُنع في SD GENESIS» — the company's own projects shown in the crowned frame on the home page.
 *
 * Collection `projects`:
 *   _id (uuid) · slug · name (ar) · name_en · tagline · type ('site' | 'app') · logo_url · order · visible
 *   site: url (https)
 *   app : app_slug (an app from the store → its real download counter) or install_url (https),
 *         android_package + app_scheme (optional: lets Android open the app directly when it is installed)
 *
 * Everything that reaches the browser is validated here: only https links (or the site's own /brand/ images),
 * so no javascript:/data: URL can ever be stored and rendered into the home page.
 */
const crypto = require('crypto');

const TYPES = ['site', 'app'];
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/;
const PKG_RE = /^[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const SCHEME_RE = /^[a-z][a-z0-9+.-]{1,31}$/;
const BLOCKED_SCHEMES = ['http', 'https', 'javascript', 'data', 'file', 'intent', 'vbscript', 'blob', 'about', 'content', 'ftp', 'ws', 'wss', 'mailto', 'tel', 'sms'];
const LIMITS = { name: 60, name_en: 60, tagline: 140, url: 500, max_projects: 60 };

const SEED = [
  {
    slug: 'qatra-hayat',
    name: 'قطرة حياة',
    name_en: 'QATRA HAYAT',
    tagline: 'منصة مجانية تربط من يحتاج الدم بالمتبرعين',
    type: 'site',
    url: 'https://qatra-hayat.vercel.app',
    logo_url: '/brand/projects/qatra-hayat.svg',
    order: 1,
    visible: true,
  },
];

function clean(s, max) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F‎‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function httpsUrl(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (s.length > LIMITS.url) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) return null;
    return u.toString();
  } catch { return null; }
}

/** a logo can be an https image (e.g. uploaded to storage) or one of the site's own files under /brand/ */
function logoUrl(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  if (/^\/brand\/[A-Za-z0-9/_.-]+\.(png|jpe?g|webp|svg|gif)$/i.test(s) && !s.includes('..')) return s;
  return httpsUrl(s);
}

function toBool(v, dflt) {
  if (v === undefined || v === null || v === '') return dflt;
  return v === true || v === 'true' || v === 1 || v === '1' || v === 'on';
}

function slugify(s) {
  return String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).replace(/-+$/, '');
}

/**
 * Validates admin input. `prev` = the stored project when editing (missing fields keep their value).
 * Returns { errors } or { value }.
 */
function validate(input, prev = null) {
  const b = input && typeof input === 'object' ? input : {};
  const pick = (k) => (b[k] !== undefined ? b[k] : prev ? prev[k] : undefined);
  const errors = [];

  const name = clean(pick('name'), LIMITS.name);
  if (!name) errors.push('اسم المشروع مطلوب');
  const name_en = clean(pick('name_en'), LIMITS.name_en);
  const tagline = clean(pick('tagline'), LIMITS.tagline);

  const type = String(pick('type') || 'site');
  if (!TYPES.includes(type)) errors.push('نوع المشروع يجب أن يكون «موقع» أو «تطبيق»');

  const logo = logoUrl(pick('logo_url'));
  if (logo === null) errors.push('رابط الشعار يجب أن يبدأ بـ https://');

  let url = '', app_slug = '', install_url = '', android_package = '', app_scheme = '';
  if (type === 'site') {
    url = httpsUrl(pick('url'));
    if (url === null) errors.push('رابط الموقع يجب أن يكون رابطاً صحيحاً يبدأ بـ https://');
    else if (!url) errors.push('رابط الموقع مطلوب');
  } else if (type === 'app') {
    app_slug = String(pick('app_slug') || '').trim().toLowerCase();
    if (app_slug && !/^[a-z0-9][a-z0-9-]{0,80}$/.test(app_slug)) errors.push('معرّف التطبيق في المتجر غير صالح');
    install_url = httpsUrl(pick('install_url'));
    if (install_url === null) { errors.push('رابط التثبيت يجب أن يبدأ بـ https://'); install_url = ''; }
    if (!app_slug && !install_url) errors.push('اختر التطبيق من المتجر أو ضع رابط تثبيت');
    android_package = String(pick('android_package') || '').trim();
    if (android_package && (android_package.length > 150 || !PKG_RE.test(android_package))) errors.push('اسم حزمة أندرويد غير صالح (مثال: com.sdgenesis.app)');
    app_scheme = String(pick('app_scheme') || '').trim().toLowerCase().replace(/:\/*$/, '');
    if (app_scheme && (!SCHEME_RE.test(app_scheme) || BLOCKED_SCHEMES.includes(app_scheme))) errors.push('رابط فتح التطبيق (scheme) غير صالح (مثال: alredline)');
    if (app_scheme && !android_package) errors.push('رابط فتح التطبيق يحتاج اسم حزمة أندرويد');
  }

  let order = Number(pick('order'));
  if (!Number.isFinite(order)) order = 100;
  order = Math.max(0, Math.min(999, Math.round(order)));
  const visible = toBool(pick('visible'), true);

  let slug = String(pick('slug') || '').trim().toLowerCase();
  if (slug && !SLUG_RE.test(slug)) errors.push('المعرّف (slug) يقبل حروفاً إنجليزية صغيرة وأرقاماً وشرطة فقط');
  if (!slug) slug = slugify(name_en) || slugify(app_slug) || '';

  if (errors.length) return { errors };
  return { value: { slug, name, name_en, tagline, type, logo_url: logo || '', url, app_slug, install_url, android_package, app_scheme, order, visible } };
}

/** shape sent to the public site — never includes internal fields */
function serialize(doc) {
  const out = {
    slug: doc.slug,
    name: doc.name,
    name_en: doc.name_en || '',
    tagline: doc.tagline || '',
    type: doc.type,
    logo_url: doc.logo_url || '',
  };
  if (doc.type === 'site') out.url = doc.url;
  else {
    out.app = {
      store_slug: doc.app_slug || '',
      download_url: doc.app_slug ? `/api/apps/${encodeURIComponent(doc.app_slug)}/download` : doc.install_url,
      android_package: doc.android_package || '',
      app_scheme: doc.app_scheme || '',
    };
  }
  return out;
}

function adminShape(doc) {
  return Object.assign({ id: doc._id }, serialize(doc), {
    url: doc.url || '', app_slug: doc.app_slug || '', install_url: doc.install_url || '',
    android_package: doc.android_package || '', app_scheme: doc.app_scheme || '',
    order: doc.order, visible: doc.visible !== false, created_at: doc.created_at, updated_at: doc.updated_at,
  });
}

/** adds the default project(s) once; if the owner deletes them later they are not re-added */
async function seedOnce(db) {
  if (process.env.PROJECTS_NO_SEED === '1') return false;
  const st = await db.collection('settings').findOne({ _id: 'projects' });
  if (st && st.seeded_v1) return false;
  const col = db.collection('projects');
  for (const p of SEED) {
    if (await col.findOne({ slug: p.slug })) continue;
    const now = new Date();
    await col.insertOne(Object.assign({ _id: crypto.randomUUID(), created_at: now, updated_at: now, source: 'seed' }, p));
  }
  await db.collection('settings').updateOne({ _id: 'projects' }, { $set: { seeded_v1: true } }, { upsert: true });
  return true;
}

function byOrder(a, b) {
  return (a.order - b.order) || (new Date(a.created_at) - new Date(b.created_at));
}

async function listPublic(db) {
  await seedOnce(db);
  const docs = await db.collection('projects').find({ visible: true }).toArray();
  return docs.sort(byOrder).map(serialize);
}

async function getPublic(db, slug) {
  const s = String(slug || '').toLowerCase();
  if (!SLUG_RE.test(s)) return null;
  await seedOnce(db);
  const doc = await db.collection('projects').findOne({ slug: s, visible: true });
  return doc ? serialize(doc) : null;
}

async function listAdmin(db) {
  await seedOnce(db);
  const docs = await db.collection('projects').find({}).toArray();
  return docs.sort(byOrder).map(adminShape);
}

async function uniqueSlug(db, base, exceptId) {
  let slug = base || `p-${crypto.randomBytes(3).toString('hex')}`;
  for (let i = 2; i < 200; i++) {
    const hit = await db.collection('projects').findOne({ slug });
    if (!hit || hit._id === exceptId) return slug;
    slug = `${base || 'p'}-${i}`.slice(0, 48);
  }
  return `p-${crypto.randomBytes(4).toString('hex')}`;
}

async function appExists(db, slug) {
  if (!slug) return true;
  return !!(await db.collection('apps').findOne({ slug }));
}

async function create(db, input) {
  const r = validate(input);
  if (r.errors) return r;
  if (!(await appExists(db, r.value.app_slug))) return { errors: ['التطبيق المختار غير موجود في المتجر'] };
  if ((await db.collection('projects').countDocuments({})) >= LIMITS.max_projects) return { errors: ['وصلت للحد الأقصى من المشاريع'] };
  const now = new Date();
  const doc = Object.assign({ _id: crypto.randomUUID(), created_at: now, updated_at: now }, r.value);
  doc.slug = await uniqueSlug(db, r.value.slug, null);
  await db.collection('projects').insertOne(doc);
  return { project: adminShape(doc) };
}

async function update(db, id, input) {
  const prev = await db.collection('projects').findOne({ _id: String(id) });
  if (!prev) return { notFound: true };
  const r = validate(input, prev);
  if (r.errors) return r;
  if (!(await appExists(db, r.value.app_slug))) return { errors: ['التطبيق المختار غير موجود في المتجر'] };
  const next = Object.assign({}, r.value, { updated_at: new Date() });
  next.slug = await uniqueSlug(db, r.value.slug || prev.slug, prev._id);
  await db.collection('projects').updateOne({ _id: prev._id }, { $set: next });
  return { project: adminShape(Object.assign({}, prev, next)) };
}

async function remove(db, id) {
  const r = await db.collection('projects').deleteOne({ _id: String(id) });
  return { deleted: r.deletedCount === 1 };
}

module.exports = { TYPES, LIMITS, SEED, validate, serialize, seedOnce, listPublic, getPublic, listAdmin, create, update, remove, _httpsUrl: httpsUrl, _logoUrl: logoUrl };
