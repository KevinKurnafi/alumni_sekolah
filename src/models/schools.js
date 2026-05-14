const { query } = require('../config/db');

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100) || 'sekolah';
}

async function listSchools() {
  return query(
    `SELECT id, name, slug, type, city, logo_url
     FROM schools
     ORDER BY name ASC`
  );
}

async function findById(id) {
  const rows = await query(
    `SELECT id, name, slug, type, city, logo_url
     FROM schools
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function createSchool(data) {
  const baseSlug = slugify(data.name);
  let slug = baseSlug;
  let suffix = 2;

  while (true) {
    const existing = await query('SELECT id FROM schools WHERE slug = ? LIMIT 1', [slug]);
    if (existing.length === 0) break;
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const result = await query(
    `INSERT INTO schools (name, slug, type, city, logo_url)
     VALUES (?, ?, ?, ?, ?)`,
    [
      data.name,
      slug,
      data.type || 'sekolah',
      data.city || null,
      data.logoUrl || null
    ]
  );

  return findById(result.insertId);
}

async function defaultSchool() {
  const rows = await query(
    `SELECT id, name, slug, type, city, logo_url
     FROM schools
     ORDER BY id ASC
     LIMIT 1`
  );

  return rows[0] || null;
}

module.exports = {
  listSchools,
  findById,
  createSchool,
  defaultSchool
};
