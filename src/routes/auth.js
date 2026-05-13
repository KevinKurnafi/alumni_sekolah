const express = require('express');
const bcrypt = require('bcryptjs');
const asyncHandler = require('../utils/async-handler');
const users = require('../models/users');

const router = express.Router();

function registrationPayload(body) {
  return {
    name: String(body.name || '').trim(),
    email: String(body.email || '').trim().toLowerCase(),
    password: String(body.password || ''),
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

router.get('/register', (req, res) => {
  res.render('auth/register', {
    title: 'Daftar Alumni',
    form: {},
    errors: []
  });
});

router.post('/register', asyncHandler(async (req, res) => {
  const form = registrationPayload(req.body);
  const errors = [];

  if (!form.name) errors.push('Nama wajib diisi.');
  if (!form.email) errors.push('Email wajib diisi.');
  if (!form.password || form.password.length < 8) errors.push('Password minimal 8 karakter.');
  if (!form.graduationYear) errors.push('Tahun lulus wajib diisi.');

  const existing = form.email ? await users.findByEmail(form.email) : null;
  if (existing) errors.push('Email ini sudah terdaftar.');

  if (errors.length > 0) {
    return res.status(422).render('auth/register', {
      title: 'Daftar Alumni',
      form,
      errors
    });
  }

  const passwordHash = await bcrypt.hash(form.password, 12);
  const alumni = await users.createAlumni({
    ...form,
    passwordHash
  });

  req.session.user = users.publicUser(alumni);
  req.flash('success', 'Pendaftaran masuk. Admin akan memverifikasi profil kamu.');

  return res.redirect('/dashboard');
}));

router.get('/login', (req, res) => {
  res.render('auth/login', {
    title: 'Masuk',
    form: {},
    errors: []
  });
});

router.post('/login', asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const foundUser = email ? await users.findByEmail(email) : null;
  const isValid = foundUser ? await bcrypt.compare(password, foundUser.password_hash) : false;

  if (!foundUser || !isValid) {
    return res.status(422).render('auth/login', {
      title: 'Masuk',
      form: { email },
      errors: ['Email atau password tidak sesuai.']
    });
  }

  if (foundUser.status === 'rejected') {
    return res.status(403).render('auth/login', {
      title: 'Masuk',
      form: { email },
      errors: ['Akun ini ditolak. Hubungi admin alumni untuk koreksi data.']
    });
  }

  req.session.user = users.publicUser(foundUser);
  req.flash('success', 'Berhasil masuk.');

  return res.redirect('/dashboard');
}));

router.post('/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    return res.redirect('/');
  });
});

module.exports = router;
