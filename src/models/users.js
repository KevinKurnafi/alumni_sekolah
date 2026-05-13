const { query } = require('../config/db');

function safeLimit(value, fallback = 10) {
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return fallback;
  return limit;
}

function publicUser(user) {
  if (!user) return null;

  return {
    id: user.id,
    role: user.role,
    status: user.status,
    name: user.name,
    email: user.email,
    phone: user.phone,
    graduation_year: user.graduation_year,
    major: user.major,
    class_name: user.class_name,
    occupation: user.occupation,
    company: user.company,
    city: user.city,
    bio: user.bio,
    avatar_url: user.avatar_url,
    show_phone: Boolean(user.show_phone),
    show_email: Boolean(user.show_email)
  };
}

async function findByEmail(email) {
  const rows = await query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
  return rows[0] || null;
}

async function findById(id) {
  const rows = await query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function createAlumni(data) {
  const result = await query(
    `INSERT INTO users
      (name, email, password_hash, phone, graduation_year, major, class_name, occupation, company, city, bio, avatar_url, show_phone, show_email)
     VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.email,
      data.passwordHash,
      data.phone || null,
      data.graduationYear || null,
      data.major || null,
      data.className || null,
      data.occupation || null,
      data.company || null,
      data.city || null,
      data.bio || null,
      data.avatarUrl || null,
      Boolean(data.showPhone),
      Boolean(data.showEmail)
    ]
  );

  return findById(result.insertId);
}

async function updateProfile(userId, data) {
  await query(
    `UPDATE users
     SET name = ?, phone = ?, graduation_year = ?, major = ?, class_name = ?,
         occupation = ?, company = ?, city = ?, bio = ?, avatar_url = ?,
         show_phone = ?, show_email = ?
     WHERE id = ?`,
    [
      data.name,
      data.phone || null,
      data.graduationYear || null,
      data.major || null,
      data.className || null,
      data.occupation || null,
      data.company || null,
      data.city || null,
      data.bio || null,
      data.avatarUrl || null,
      Boolean(data.showPhone),
      Boolean(data.showEmail),
      userId
    ]
  );

  return findById(userId);
}

async function listApproved(filters = {}) {
  const where = ['status = ?'];
  const params = ['approved'];

  if (filters.q) {
    where.push('(name LIKE ? OR occupation LIKE ? OR company LIKE ? OR city LIKE ?)');
    const term = `%${filters.q}%`;
    params.push(term, term, term, term);
  }

  if (filters.year) {
    where.push('graduation_year = ?');
    params.push(filters.year);
  }

  if (filters.major) {
    where.push('major = ?');
    params.push(filters.major);
  }

  if (filters.city) {
    where.push('city = ?');
    params.push(filters.city);
  }

  return query(
    `SELECT id, name, email, phone, graduation_year, major, class_name, occupation,
            company, city, bio, avatar_url, show_phone, show_email, created_at
     FROM users
     WHERE ${where.join(' AND ')}
     ORDER BY graduation_year DESC, name ASC
     LIMIT 80`,
    params
  );
}

async function directoryFilters() {
  const [years, majors, cities] = await Promise.all([
    query('SELECT DISTINCT graduation_year AS value FROM users WHERE status = ? AND graduation_year IS NOT NULL ORDER BY graduation_year DESC', ['approved']),
    query('SELECT DISTINCT major AS value FROM users WHERE status = ? AND major IS NOT NULL AND major <> "" ORDER BY major ASC', ['approved']),
    query('SELECT DISTINCT city AS value FROM users WHERE status = ? AND city IS NOT NULL AND city <> "" ORDER BY city ASC', ['approved'])
  ]);

  return {
    years: years.map((item) => item.value),
    majors: majors.map((item) => item.value),
    cities: cities.map((item) => item.value)
  };
}

async function getStats() {
  const rows = await query(
    `SELECT
       COUNT(*) AS total,
       SUM(status = 'approved') AS approved,
       SUM(status = 'pending') AS pending,
       COUNT(DISTINCT graduation_year) AS batches,
       COUNT(DISTINCT city) AS cities
     FROM users`
  );

  return rows[0] || {
    total: 0,
    approved: 0,
    pending: 0,
    batches: 0,
    cities: 0
  };
}

async function recentApproved(limit = 6) {
  const rowLimit = safeLimit(limit, 6);

  return query(
    `SELECT id, name, graduation_year, major, occupation, company, city, avatar_url
     FROM users
     WHERE status = 'approved'
     ORDER BY created_at DESC
     LIMIT ${rowLimit}`
  );
}

async function pendingUsers() {
  return query(
    `SELECT id, name, email, phone, graduation_year, major, class_name, occupation,
            company, city, bio, avatar_url, created_at
     FROM users
     WHERE status = 'pending'
     ORDER BY created_at ASC`
  );
}

async function updateStatus(userId, status) {
  await query('UPDATE users SET status = ? WHERE id = ?', [status, userId]);
  return findById(userId);
}

module.exports = {
  publicUser,
  findByEmail,
  findById,
  createAlumni,
  updateProfile,
  listApproved,
  directoryFilters,
  getStats,
  recentApproved,
  pendingUsers,
  updateStatus
};
