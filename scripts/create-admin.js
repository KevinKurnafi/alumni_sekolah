const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const { query, pool } = require('../src/config/db');

dotenv.config();

async function main() {
  const name = process.env.ADMIN_NAME || 'Admin Alumni';
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL dan ADMIN_PASSWORD wajib diisi di .env');
  }

  const existing = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
  if (existing.length > 0) {
    console.log(`Admin sudah ada: ${email}`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await query(
    `INSERT INTO users
      (role, status, name, email, password_hash, graduation_year, major, occupation, city, show_email)
     VALUES
      ('super_admin', 'approved', ?, ?, ?, YEAR(CURDATE()), 'Pengelola Alumni', 'Administrator', 'Sekolah', TRUE)`,
    [name, email, passwordHash]
  );

  console.log(`Admin dibuat: ${email}`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
