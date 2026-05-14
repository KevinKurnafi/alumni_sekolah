const { query } = require('../config/db');

function safeLimit(value, fallback = 8) {
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return fallback;
  return limit;
}

function isSuperAdmin(viewer) {
  return viewer && viewer.role === 'super_admin';
}

function scopedWhere(viewer, column) {
  if (!viewer || isSuperAdmin(viewer)) return { clause: '', params: [] };
  return { clause: `${column} = ?`, params: [viewer.school_id || 0] };
}

async function latestPosts(limit = 6, viewer = null) {
  const rowLimit = safeLimit(limit, 6);
  const scope = scopedWhere(viewer, 'p.school_id');
  const where = ['p.status = ?', 'u.status = ?'];
  const params = ['published', 'approved'];

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  return query(
    `SELECT p.*, u.name, u.graduation_year, u.avatar_url, s.name AS school_name
     FROM posts p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN schools s ON s.id = p.school_id
     WHERE ${where.join(' AND ')}
     ORDER BY p.created_at DESC
     LIMIT ${rowLimit}`,
    params
  );
}

async function createPost(user, data) {
  await query(
    `INSERT INTO posts (school_id, user_id, title, category, body)
     VALUES (?, ?, ?, ?, ?)`,
    [user.school_id || null, user.id, data.title, data.category || 'kabar', data.body]
  );
}

async function upcomingEvents(limit = 8, viewer = null) {
  const rowLimit = safeLimit(limit, 8);
  const scope = scopedWhere(viewer, 'e.school_id');
  const where = ['e.event_date >= DATE_SUB(NOW(), INTERVAL 1 DAY)'];
  const params = [];

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  return query(
    `SELECT e.*,
            u.name AS creator_name,
            s.name AS school_name,
            COUNT(r.user_id) AS attendee_count
     FROM events e
     JOIN users u ON u.id = e.created_by
     LEFT JOIN schools s ON s.id = e.school_id
     LEFT JOIN event_rsvps r ON r.event_id = e.id AND r.response IN ('hadir', 'mungkin')
     WHERE ${where.join(' AND ')}
     GROUP BY e.id
     ORDER BY e.event_date ASC
     LIMIT ${rowLimit}`,
    params
  );
}

async function createEvent(user, data) {
  await query(
    `INSERT INTO events (school_id, created_by, title, event_date, location, description, poster_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [user.school_id || null, user.id, data.title, data.eventDate, data.location, data.description, data.posterUrl || null]
  );
}

async function rsvpEvent(eventId, user, response) {
  await query(
    `INSERT INTO event_rsvps (event_id, user_id, response)
     SELECT e.id, ?, ?
     FROM events e
     WHERE e.id = ?
       AND (? = 'super_admin' OR e.school_id = ?)
     ON DUPLICATE KEY UPDATE response = VALUES(response), updated_at = CURRENT_TIMESTAMP`,
    [user.id, response, eventId, user.role, user.school_id || 0]
  );
}

async function latestJobs(limit = 8, viewer = null) {
  const rowLimit = safeLimit(limit, 8);
  const scope = scopedWhere(viewer, 'j.school_id');
  const where = ['u.status = ?'];
  const params = ['approved'];

  if (scope.clause) {
    where.push(scope.clause);
    params.push(...scope.params);
  }

  return query(
    `SELECT j.*, u.name, u.graduation_year, s.name AS school_name
     FROM jobs j
     JOIN users u ON u.id = j.user_id
     LEFT JOIN schools s ON s.id = j.school_id
     WHERE ${where.join(' AND ')}
     ORDER BY j.created_at DESC
     LIMIT ${rowLimit}`,
    params
  );
}

async function createJob(user, data) {
  await query(
    `INSERT INTO jobs (school_id, user_id, title, company, location, work_type, description, apply_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.school_id || null,
      user.id,
      data.title,
      data.company,
      data.location,
      data.workType || 'onsite',
      data.description,
      data.applyUrl || null
    ]
  );
}

module.exports = {
  latestPosts,
  createPost,
  upcomingEvents,
  createEvent,
  rsvpEvent,
  latestJobs,
  createJob
};
