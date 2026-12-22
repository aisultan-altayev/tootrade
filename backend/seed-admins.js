// Sets the passwords of the test admins from .env. The seed in database.sql has no usable passwords,
// so nobody can log in to the panel until this script has run: node seed-admins.js
require('dotenv').config({ quiet: true });
const bcrypt = require('bcrypt');
const pool = require('./db');

const ACCOUNTS = [
  ['ice@tootrade.kz', 'SEED_BROKER1_PASSWORD'],
  ['john@tootrade.kz', 'SEED_BROKER2_PASSWORD'],
  ['super@tootrade.kz', 'SEED_SUPERADMIN_PASSWORD']
];

async function seedAdmins() {
  // Check everything first, so a mistake in .env never leaves only a part of the passwords changed
  for (const [, variable] of ACCOUNTS) {
    const password = process.env[variable] || '';
    // The panel's own limits: bcrypt reads only the first 72 bytes
    if (password.length < 12 || Buffer.byteLength(password) > 72) {
      throw new Error(`${variable} in .env must have 12-72 characters`);
    }
  }

  for (const [email, variable] of ACCOUNTS) {
    const hash = await bcrypt.hash(process.env[variable], 10);
    const result = await pool.query('UPDATE admins SET password_hash=$1 WHERE email=$2', [hash, email]);
    console.log(result.rowCount ? `✅ Password set: ${email}` : `⚠️ No such admin: ${email}`);
  }
}

seedAdmins()
  .catch((error) => {
    console.error(`❌ ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
