// scripts/push-schema.mjs
// Push schema ke Neon dan buat admin user pertama
// Usage: node scripts/push-schema.mjs

import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'fs';
import { config } from 'dotenv';
import bcrypt from 'bcryptjs';

config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL);

async function main() {
  console.log('🔗 Connecting to Neon...');
  
  // Push schema (strip line comments before splitting statements)
  const schema = readFileSync('scripts/schema.sql', 'utf8')
    .replace(/--[^\n]*/g, '');
  const statements = schema
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0);
  
  for (const stmt of statements) {
    await sql.query(stmt + ';');
    process.stdout.write('.');
  }
  console.log('\n✅ Schema created');

  // Create admin user
  const email = process.env.ADMIN_EMAIL || 'admin@beritaindonesia.news';
  const password = process.env.ADMIN_PASSWORD || 'Admin@2026!';
  const hash = await bcrypt.hash(password, 12);
  
  await sql`
    INSERT INTO users (email, password_hash, name, role)
    VALUES (${email}, ${hash}, ${'Administrator'}, ${'admin'})
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
  `;
  console.log(`✅ Admin user: ${email}`);
  console.log('\n🎉 Database ready!');
}

main().catch(err => { console.error('Fatal:', err); process.exit(1); });
