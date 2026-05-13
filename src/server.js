const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const methodOverride = require('method-override');
const dotenv = require('dotenv');
const viewLocals = require('./middleware/view-locals');
const appRoutes = require('./routes/app');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

dotenv.config();

const app = express();
const appName = process.env.APP_NAME || 'Alumni Sekolah';
const port = Number(process.env.APP_PORT || process.env.PORT || 3000);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));

app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(session({
  name: 'alumni_sid',
  secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 7
  }
}));
app.use(viewLocals(appName));

app.use(authRoutes);
app.use('/admin', adminRoutes);
app.use(appRoutes);

app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Halaman Tidak Ditemukan',
    message: 'Halaman yang kamu cari tidak tersedia.'
  });
});

app.use((error, req, res, next) => {
  console.error(error);

  if (['ECONNREFUSED', 'ER_BAD_DB_ERROR', 'ER_NO_SUCH_TABLE', 'ER_ACCESS_DENIED_ERROR'].includes(error.code)) {
    return res.status(503).render('setup-db', {
      title: 'Database Belum Siap',
      error
    });
  }

  return res.status(500).render('error', {
    title: 'Terjadi Kesalahan',
    message: process.env.NODE_ENV === 'production'
      ? 'Ada kendala pada server.'
      : error.message
  });
});

app.listen(port, () => {
  console.log(`${appName} berjalan di http://localhost:${port}`);
});
