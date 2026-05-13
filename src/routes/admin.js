const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { requireAdmin } = require('../middleware/auth');
const users = require('../models/users');

const router = express.Router();

router.use(requireAdmin);

router.get('/', asyncHandler(async (req, res) => {
  const [stats, pendingUsers, latestMembers] = await Promise.all([
    users.getStats(),
    users.pendingUsers(),
    users.recentApproved(8)
  ]);

  return res.render('admin/dashboard', {
    title: 'Admin',
    stats,
    pendingUsers,
    latestMembers
  });
}));

router.get('/verifications', asyncHandler(async (req, res) => {
  const pendingUsers = await users.pendingUsers();

  return res.render('admin/verifications', {
    title: 'Verifikasi Alumni',
    pendingUsers
  });
}));

router.post('/users/:id/approve', asyncHandler(async (req, res) => {
  await users.updateStatus(req.params.id, 'approved');
  req.flash('success', 'Alumni berhasil disetujui.');

  return res.redirect('/admin/verifications');
}));

router.post('/users/:id/reject', asyncHandler(async (req, res) => {
  await users.updateStatus(req.params.id, 'rejected');
  req.flash('warning', 'Alumni ditandai ditolak.');

  return res.redirect('/admin/verifications');
}));

module.exports = router;
