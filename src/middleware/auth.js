function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.flash('warning', 'Masuk dulu untuk lanjut.');
    return res.redirect('/login');
  }

  return next();
}

function requireApproved(req, res, next) {
  if (!req.session.user) {
    req.flash('warning', 'Masuk dulu untuk lanjut.');
    return res.redirect('/login');
  }

  const isAdmin = ['admin', 'super_admin'].includes(req.session.user.role);
  if (req.session.user.status !== 'approved' && !isAdmin) {
    return res.status(403).render('pending', {
      title: 'Menunggu Verifikasi'
    });
  }

  return next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user) {
    req.flash('warning', 'Masuk dulu untuk lanjut.');
    return res.redirect('/login');
  }

  if (!['admin', 'super_admin'].includes(req.session.user.role)) {
    req.flash('danger', 'Area ini khusus admin.');
    return res.redirect('/dashboard');
  }

  return next();
}

module.exports = {
  requireAuth,
  requireApproved,
  requireAdmin
};
