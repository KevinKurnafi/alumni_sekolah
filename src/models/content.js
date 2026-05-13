const { query } = require('../config/db');

function safeLimit(value, fallback = 8) {
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) return fallback;
  return limit;
}

async function latestPosts(limit = 6) {
  const rowLimit = safeLimit(limit, 6);

  return query(
    `SELECT p.*, u.name, u.graduation_year, u.avatar_url
     FROM posts p
     JOIN users u ON u.id = p.user_id
     WHERE p.status = 'published' AND u.status = 'approved'
     ORDER BY p.created_at DESC
     LIMIT ${rowLimit}`
  );
}

async function createPost(userId, data) {
  await query(
    `INSERT INTO posts (user_id, title, category, body)
     VALUES (?, ?, ?, ?)`,
    [userId, data.title, data.category || 'kabar', data.body]
  );
}

async function upcomingEvents(limit = 8) {
  const rowLimit = safeLimit(limit, 8);

  return query(
    `SELECT e.*,
            u.name AS creator_name,
            COUNT(r.user_id) AS attendee_count
     FROM events e
     JOIN users u ON u.id = e.created_by
     LEFT JOIN event_rsvps r ON r.event_id = e.id AND r.response IN ('hadir', 'mungkin')
     WHERE e.event_date >= DATE_SUB(NOW(), INTERVAL 1 DAY)
     GROUP BY e.id
     ORDER BY e.event_date ASC
     LIMIT ${rowLimit}`
  );
}

async function createEvent(userId, data) {
  await query(
    `INSERT INTO events (created_by, title, event_date, location, description, poster_url)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, data.title, data.eventDate, data.location, data.description, data.posterUrl || null]
  );
}

async function rsvpEvent(eventId, userId, response) {
  await query(
    `INSERT INTO event_rsvps (event_id, user_id, response)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE response = VALUES(response), updated_at = CURRENT_TIMESTAMP`,
    [eventId, userId, response]
  );
}

async function latestJobs(limit = 8) {
  const rowLimit = safeLimit(limit, 8);

  return query(
    `SELECT j.*, u.name, u.graduation_year
     FROM jobs j
     JOIN users u ON u.id = j.user_id
     WHERE u.status = 'approved'
     ORDER BY j.created_at DESC
     LIMIT ${rowLimit}`
  );
}

async function createJob(userId, data) {
  await query(
    `INSERT INTO jobs (user_id, title, company, location, work_type, description, apply_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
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
