const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { requireAuth, requireApproved } = require('../middleware/auth');
const users = require('../models/users');
const content = require('../models/content');

const router = express.Router();

function profilePayload(body) {
  return {
    name: String(body.name || '').trim(),
    phone: String(body.phone || '').trim(),
    graduationYear: Number(body.graduationYear) || null,
    major: String(body.major || '').trim(),
    className: String(body.className || '').trim(),
    occupation: String(body.occupation || '').trim(),
    company: String(body.company || '').trim(),
    city: String(body.city || '').trim(),
    bio: String(body.bio || '').trim(),
    avatarUrl: String(body.avatarUrl || '').trim(),
    showPhone: body.showPhone === 'on',
    showEmail: body.showEmail === 'on'
  };
}

router.get('/', asyncHandler(async (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }

  const [stats, latestMembers, posts, events] = await Promise.all([
    users.getStats(),
    users.recentApproved(4),
    content.latestPosts(3),
    content.upcomingEvents(3)
  ]);

  return res.render('landing', {
    title: 'Komunitas Alumni',
    stats,
    latestMembers,
    posts,
    events
  });
}));

router.get('/dashboard', requireAuth, asyncHandler(async (req, res) => {
  if (req.session.user.status !== 'approved' && !['operator', 'school_admin', 'admin', 'super_admin'].includes(req.session.user.role)) {
    return res.render('pending', {
      title: 'Menunggu Verifikasi'
    });
  }

  const [stats, latestMembers, posts, events, jobs] = await Promise.all([
    users.getStats(req.session.user),
    users.recentApproved(6, req.session.user),
    content.latestPosts(4, req.session.user),
    content.upcomingEvents(3, req.session.user),
    content.latestJobs(3, req.session.user)
  ]);

  return res.render('dashboard', {
    title: 'Dashboard',
    stats,
    latestMembers,
    posts,
    events,
    jobs
  });
}));

router.get('/alumni', requireApproved, asyncHandler(async (req, res) => {
  const filters = {
    q: String(req.query.q || '').trim(),
    year: req.query.year || '',
    major: req.query.major || '',
    city: req.query.city || ''
  };

  const [alumni, directoryFilters] = await Promise.all([
    users.listApproved(filters, req.session.user),
    users.directoryFilters(req.session.user)
  ]);

  return res.render('alumni/index', {
    title: 'Direktori Alumni',
    alumni,
    filters,
    directoryFilters
  });
}));

router.get('/alumni/:id', requireApproved, asyncHandler(async (req, res) => {
  const alumni = await users.findById(req.params.id, req.session.user);

  if (!alumni || alumni.status !== 'approved') {
    return res.status(404).render('error', {
      title: 'Tidak Ditemukan',
      message: 'Profil alumni tidak ditemukan.'
    });
  }

  return res.render('alumni/show', {
    title: alumni.name,
    alumni
  });
}));

router.get('/tracer', requireApproved, asyncHandler(async (req, res) => {
  const [stats, latestMembers] = await Promise.all([
    users.getStats(req.session.user),
    users.recentApproved(8, req.session.user)
  ]);

  return res.render('tracer/index', {
    title: 'Tracer Study',
    stats,
    latestMembers
  });
}));

router.get('/analytics', requireApproved, asyncHandler(async (req, res) => {
  const [stats, alumni, jobs, events] = await Promise.all([
    users.getStats(req.session.user),
    users.listApproved({}, req.session.user),
    content.latestJobs(5, req.session.user),
    content.upcomingEvents(5, req.session.user)
  ]);

  return res.render('analytics/index', {
    title: 'Analytics',
    stats,
    alumni,
    jobs,
    events
  });
}));

router.get('/feed', requireApproved, asyncHandler(async (req, res) => {
  const posts = await content.latestPosts(30, req.session.user);

  return res.render('feed/index', {
    title: 'Kabar Alumni',
    posts,
    errors: []
  });
}));

router.post('/feed', requireApproved, asyncHandler(async (req, res) => {
  const data = {
    title: String(req.body.title || '').trim(),
    category: String(req.body.category || 'kabar'),
    body: String(req.body.body || '').trim()
  };

  if (!data.title || !data.body) {
    const posts = await content.latestPosts(30, req.session.user);

    return res.status(422).render('feed/index', {
      title: 'Kabar Alumni',
      posts,
      errors: ['Judul dan isi kabar wajib diisi.']
    });
  }

  await content.createPost(req.session.user, data);
  req.flash('success', 'Kabar berhasil dipublikasikan.');

  return res.redirect('/feed');
}));

router.get('/events', requireApproved, asyncHandler(async (req, res) => {
  const events = await content.upcomingEvents(30, req.session.user);

  return res.render('events/index', {
    title: 'Event & Reuni',
    events,
    errors: []
  });
}));

router.post('/events', requireApproved, asyncHandler(async (req, res) => {
  const data = {
    title: String(req.body.title || '').trim(),
    eventDate: String(req.body.eventDate || '').trim(),
    location: String(req.body.location || '').trim(),
    description: String(req.body.description || '').trim(),
    posterUrl: String(req.body.posterUrl || '').trim()
  };

  if (!data.title || !data.eventDate || !data.location || !data.description) {
    const events = await content.upcomingEvents(30, req.session.user);

    return res.status(422).render('events/index', {
      title: 'Event & Reuni',
      events,
      errors: ['Judul, tanggal, lokasi, dan deskripsi event wajib diisi.']
    });
  }

  await content.createEvent(req.session.user, data);
  req.flash('success', 'Event berhasil dibuat.');

  return res.redirect('/events');
}));

router.post('/events/:id/rsvp', requireApproved, asyncHandler(async (req, res) => {
  const response = ['hadir', 'mungkin', 'tidak'].includes(req.body.response) ? req.body.response : 'hadir';
  await content.rsvpEvent(req.params.id, req.session.user, response);
  req.flash('success', 'RSVP berhasil disimpan.');

  return res.redirect('/events');
}));

router.get('/jobs', requireApproved, asyncHandler(async (req, res) => {
  const jobs = await content.latestJobs(30, req.session.user);

  return res.render('jobs/index', {
    title: 'Lowongan Alumni',
    jobs,
    errors: []
  });
}));

router.post('/jobs', requireApproved, asyncHandler(async (req, res) => {
  const data = {
    title: String(req.body.title || '').trim(),
    company: String(req.body.company || '').trim(),
    location: String(req.body.location || '').trim(),
    workType: String(req.body.workType || 'onsite'),
    description: String(req.body.description || '').trim(),
    applyUrl: String(req.body.applyUrl || '').trim()
  };

  if (!data.title || !data.company || !data.location || !data.description) {
    const jobs = await content.latestJobs(30, req.session.user);

    return res.status(422).render('jobs/index', {
      title: 'Lowongan Alumni',
      jobs,
      errors: ['Judul, perusahaan, lokasi, dan deskripsi wajib diisi.']
    });
  }

  await content.createJob(req.session.user, data);
  req.flash('success', 'Lowongan berhasil dipasang.');

  return res.redirect('/jobs');
}));

router.get('/profile', requireAuth, asyncHandler(async (req, res) => {
  const profile = await users.findById(req.session.user.id);

  return res.render('profile/edit', {
    title: 'Profil Saya',
    profile,
    errors: []
  });
}));

router.post('/profile', requireAuth, asyncHandler(async (req, res) => {
  const data = profilePayload(req.body);
  const errors = [];

  if (!data.name) errors.push('Nama wajib diisi.');
  if (!data.graduationYear) errors.push('Tahun lulus wajib diisi.');

  if (errors.length > 0) {
    return res.status(422).render('profile/edit', {
      title: 'Profil Saya',
      profile: {
        ...req.body,
        graduation_year: data.graduationYear,
        class_name: data.className,
        avatar_url: data.avatarUrl,
        show_phone: data.showPhone,
        show_email: data.showEmail
      },
      errors
    });
  }

  const updated = await users.updateProfile(req.session.user.id, data);
  req.session.user = users.publicUser(updated);
  req.flash('success', 'Profil berhasil diperbarui.');

  return res.redirect('/profile');
}));

module.exports = router;
