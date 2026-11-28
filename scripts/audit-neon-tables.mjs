import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
const tables = await sql`SELECT table_name, pg_size_pretty(pg_total_relation_size(quote_ident(table_name))) AS size FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name`;
console.log('=== NEON TABLES ===');
for (const t of tables) console.log(t.table_name, '|', t.size);
const cols = await sql`SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`;
console.log('\n=== COLUMNS ===');
for (const c of cols) console.log(c.table_name, '|', c.column_name, '|', c.data_type);
