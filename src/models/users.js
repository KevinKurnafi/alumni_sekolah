const { query } = require('../config/db');

function safeLimit(value, fallback = 10) {
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return fallback;
  return limit;
}

function isSuperAdmin(viewer) {
  return viewer && viewer.role === 'super_admin';
}

function scopedWhere(viewer, column = 'school_id') {
  if (!viewer || isSuperAdmin(viewer)) return { clause: '', params: [] };
  return { clause: `${column} = ?`, params: [viewer.school_id || 0] };
}

function userSelect(prefix = 'u') {
  return `${prefix}.*,
          s.name AS school_name,
          s.slug AS school_slug,
          s.type AS school_type,
          s.city AS school_city,
          s.logo_url AS school_logo_url`;
}

function publicUser(user) {
  if (!user) return null;

  return {
    id: user.id,
    school_id: user.school_id,
    school_name: user.school_name,
    school_slug: user.school_slug,
    school_type: user.school_type,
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
  const rows = await query(
    `SELECT ${userSelect()}
     FROM users u
     LEFT JOIN schools s ON s.id = u.school_id
     WHERE u.email = ?
     LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

async function findById(id, viewer = null) {
  const scope = scopedWhere(viewer, 'u.school_id');
  const where = ['u.id = ?'];
  const params = [id];

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  const rows = await query(
    `SELECT ${userSelect()}
     FROM users u
     LEFT JOIN schools s ON s.id = u.school_id
     WHERE ${where.join(' AND ')}
     LIMIT 1`,
    params
  );
  return rows[0] || null;
}

async function createAlumni(data) {
  const result = await query(
    `INSERT INTO users
      (school_id, name, email, password_hash, phone, graduation_year, major, class_name, occupation, company, city, bio, avatar_url, show_phone, show_email)
     VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.schoolId,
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

async function createStaff(data) {
  const result = await query(
    `INSERT INTO users
      (school_id, role, status, name, email, password_hash, phone, graduation_year, major, occupation, city, show_email)
     VALUES
      (?, ?, 'approved', ?, ?, ?, ?, YEAR(CURDATE()), 'Pengelola Alumni', 'Administrator Sekolah', ?, TRUE)`,
    [
      data.schoolId,
      data.role,
      data.name,
      data.email,
      data.passwordHash,
      data.phone || null,
      data.city || 'Indonesia'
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

async function listApproved(filters = {}, viewer = null) {
  const where = ['u.status = ?'];
  const params = ['approved'];
  const scope = scopedWhere(viewer, 'u.school_id');

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  if (filters.q) {
    where.push('(u.name LIKE ? OR u.occupation LIKE ? OR u.company LIKE ? OR u.city LIKE ?)');
    const term = `%${filters.q}%`;
    params.push(term, term, term, term);
  }

  if (filters.year) {
    where.push('u.graduation_year = ?');
    params.push(filters.year);
  }

  if (filters.major) {
    where.push('u.major = ?');
    params.push(filters.major);
  }

  if (filters.city) {
    where.push('u.city = ?');
    params.push(filters.city);
  }

  return query(
    `SELECT u.id, u.school_id, u.name, u.email, u.phone, u.graduation_year, u.major,
            u.class_name, u.occupation, u.company, u.city, u.bio, u.avatar_url,
            u.show_phone, u.show_email, u.created_at,
            s.name AS school_name, s.slug AS school_slug, s.type AS school_type
     FROM users u
     LEFT JOIN schools s ON s.id = u.school_id
     WHERE ${where.join(' AND ')}
     ORDER BY u.graduation_year DESC, u.name ASC
     LIMIT 80`,
    params
  );
}

async function directoryFilters(viewer = null) {
  const scope = scopedWhere(viewer, 'school_id');
  const scopeSql = scope.clause ? ` AND ${scope.clause}` : '';
  const params = ['approved', ...scope.params];

  const [years, majors, cities] = await Promise.all([
    query(`SELECT DISTINCT graduation_year AS value FROM users WHERE status = ?${scopeSql} AND graduation_year IS NOT NULL ORDER BY graduation_year DESC`, params),
    query(`SELECT DISTINCT major AS value FROM users WHERE status = ?${scopeSql} AND major IS NOT NULL AND major <> "" ORDER BY major ASC`, params),
    query(`SELECT DISTINCT city AS value FROM users WHERE status = ?${scopeSql} AND city IS NOT NULL AND city <> "" ORDER BY city ASC`, params)
  ]);

  return {
    years: years.map((item) => item.value),
    majors: majors.map((item) => item.value),
    cities: cities.map((item) => item.value)
  };
}

async function getStats(viewer = null) {
  const scope = scopedWhere(viewer, 'school_id');
  const where = scope.clause ? `WHERE ${scope.clause}` : '';

  const rows = await query(
    `SELECT
       COUNT(*) AS total,
       SUM(status = 'approved') AS approved,
       SUM(status = 'pending') AS pending,
       COUNT(DISTINCT graduation_year) AS batches,
       COUNT(DISTINCT city) AS cities
     FROM users
     ${where}`,
    scope.params
  );

  return rows[0] || {
    total: 0,
    approved: 0,
    pending: 0,
    batches: 0,
    cities: 0
  };
}

async function recentApproved(limit = 6, viewer = null) {
  const rowLimit = safeLimit(limit, 6);
  const scope = scopedWhere(viewer, 'u.school_id');
  const where = ['u.status = ?'];
  const params = ['approved'];

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  return query(
    `SELECT u.id, u.school_id, u.name, u.graduation_year, u.major, u.occupation,
            u.company, u.city, u.avatar_url,
            s.name AS school_name, s.slug AS school_slug, s.type AS school_type
     FROM users u
     LEFT JOIN schools s ON s.id = u.school_id
     WHERE ${where.join(' AND ')}
     ORDER BY u.created_at DESC
     LIMIT ${rowLimit}`,
    params
  );
}

async function pendingUsers(viewer = null) {
  const scope = scopedWhere(viewer, 'u.school_id');
  const where = ['u.status = ?'];
  const params = ['pending'];

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  return query(
    `SELECT u.id, u.school_id, u.name, u.email, u.phone, u.graduation_year, u.major,
            u.class_name, u.occupation, u.company, u.city, u.bio, u.avatar_url,
            u.created_at, s.name AS school_name
     FROM users u
     LEFT JOIN schools s ON s.id = u.school_id
     WHERE ${where.join(' AND ')}
     ORDER BY u.created_at ASC`,
    params
  );
}

async function listStaff(viewer = null) {
  const scope = scopedWhere(viewer, 'u.school_id');
  const where = ['u.role IN (?, ?, ?, ?)', 'u.status = ?'];
  const params = ['operator', 'school_admin', 'admin', 'super_admin', 'approved'];

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  return query(
    `SELECT u.id, u.school_id, u.role, u.name, u.email, u.phone, u.created_at,
            s.name AS school_name, s.slug AS school_slug
     FROM users u
     LEFT JOIN schools s ON s.id = u.school_id
     WHERE ${where.join(' AND ')}
     ORDER BY s.name ASC, u.role DESC, u.name ASC
     LIMIT 120`,
    params
  );
}

async function updateStatus(userId, status, viewer = null) {
  const scope = scopedWhere(viewer, 'school_id');
  const where = ['id = ?'];
  const params = [status, userId];

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  await query(`UPDATE users SET status = ? WHERE ${where.join(' AND ')}`, params);
  return findById(userId, viewer);
}

module.exports = {
  publicUser,
  findByEmail,
  findById,
  createAlumni,
  createStaff,
  updateProfile,
  listApproved,
  directoryFilters,
  getStats,
  recentApproved,
  pendingUsers,
  listStaff,
  updateStatus
};
