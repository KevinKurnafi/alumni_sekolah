const express = require('express');
const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/async-handler');
const { requireAdmin } = require('../middleware/auth');
const users = require('../models/users');
const schools = require('../models/schools');

const router = express.Router();

router.use(requireAdmin);

router.get('/', asyncHandler(async (req, res) => {
  const [stats, pendingUsers, latestMembers, schoolOptions, staffUsers] = await Promise.all([
    users.getStats(req.session.user),
    users.pendingUsers(req.session.user),
    users.recentApproved(8, req.session.user),
    req.session.user.role === 'super_admin' ? schools.listSchools() : Promise.resolve([]),
    req.session.user.role === 'super_admin' ? users.listStaff(req.session.user) : Promise.resolve([])
  ]);

  return res.render('admin/dashboard', {
    title: 'Admin',
    stats,
    pendingUsers,
    latestMembers,
    schools: schoolOptions,
    staffUsers
  });
}));

router.post('/schools', asyncHandler(async (req, res) => {
  if (req.session.user.role !== 'super_admin') {
    req.flash('danger', 'Hanya super admin yang bisa membuat workspace sekolah.');
    return res.redirect('/admin');
  }

  const data = {
    name: String(req.body.name || '').trim(),
    type: String(req.body.type || 'sekolah'),
    city: String(req.body.city || '').trim(),
    logoUrl: String(req.body.logoUrl || '').trim()
  };

  if (!data.name) {
    req.flash('danger', 'Nama sekolah wajib diisi.');
    return res.redirect('/admin');
  }

  await schools.createSchool(data);
  req.flash('success', 'Workspace sekolah berhasil dibuat.');

  return res.redirect('/admin');
}));

router.post('/school-admins', asyncHandler(async (req, res) => {
  if (req.session.user.role !== 'super_admin') {
    req.flash('danger', 'Hanya super admin yang bisa membuat admin sekolah.');
    return res.redirect('/admin');
  }

  const data = {
    name: String(req.body.name || '').trim(),
    email: String(req.body.email || '').trim().toLowerCase(),
    password: String(req.body.password || ''),
    phone: String(req.body.phone || '').trim(),
    city: String(req.body.city || '').trim(),
    schoolId: Number(req.body.schoolId) || null,
    role: ['school_admin', 'operator'].includes(req.body.role) ? req.body.role : 'school_admin'
  };

  if (!data.name || !data.email || !data.password || !data.schoolId) {
    req.flash('danger', 'Nama, email, password, dan sekolah wajib diisi.');
    return res.redirect('/admin');
  }

  if (data.password.length < 8) {
    req.flash('danger', 'Password admin minimal 8 karakter.');
    return res.redirect('/admin');
  }

  const [existing, selectedSchool] = await Promise.all([
    users.findByEmail(data.email),
    schools.findById(data.schoolId)
  ]);

  if (existing) {
    req.flash('danger', 'Email admin sudah terdaftar.');
    return res.redirect('/admin');
  }

  if (!selectedSchool) {
    req.flash('danger', 'Workspace sekolah tidak ditemukan.');
    return res.redirect('/admin');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  await users.createStaff({ ...data, passwordHash });
  req.flash('success', 'Admin sekolah berhasil dibuat.');

  return res.redirect('/admin');
}));

router.get('/verifications', asyncHandler(async (req, res) => {
  const pendingUsers = await users.pendingUsers(req.session.user);

  return res.render('admin/verifications', {
    title: 'Verifikasi Alumni',
    pendingUsers
  });
}));

router.post('/users/:id/approve', asyncHandler(async (req, res) => {
  await users.updateStatus(req.params.id, 'approved', req.session.user);
  req.flash('success', 'Alumni berhasil disetujui.');

  return res.redirect('/admin/verifications');
}));

router.post('/users/:id/reject', asyncHandler(async (req, res) => {
  await users.updateStatus(req.params.id, 'rejected', req.session.user);
  req.flash('warning', 'Alumni ditandai ditolak.');

  return res.redirect('/admin/verifications');
}));

module.exports = router;
