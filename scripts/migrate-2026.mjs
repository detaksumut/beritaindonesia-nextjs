// scripts/migrate-2026.mjs
// Baca SQL backup WordPress (streaming) → insert 2026 posts ke Neon
// Usage: node scripts/migrate-2026.mjs

import { createReadStream } from 'fs';
import { createGunzip } from 'zlib';
import readline from 'readline';
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

config({ path: '.env.local' });

const SQL_GZ =
  'D:/DMIGRASI-VERCELberitaindonesia.news/u974071152_gRhag.beritaindonesia-news.20261123180604.sql.gz';

const sql = neon(process.env.DATABASE_URL);

const TARGET_TABLES = new Set([
  'wp_terms',
  'wp_term_taxonomy',
  'wp_term_relationships',
  'wp_posts',
  'wp_postmeta',
]);

/**
 * Parse a MySQL `INSERT INTO `table` [cols] VALUES (...),(...);` statement
 * into an array of row arrays, safely handling escaped quotes, newlines, and parens inside strings.
 */
function parseInsertRows(valuesPart) {
  const rows = [];
  let i = 0;
  const len = valuesPart.length;

  while (i < len) {
    // Find start of tuple '('
    while (i < len && valuesPart[i] !== '(') i++;
    if (i >= len) break;
    i++; // skip '('

    const fields = [];
    while (i < len) {
      while (i < len && (valuesPart[i] === ' ' || valuesPart[i] === '\t')) i++;
      if (i >= len) break;

      if (valuesPart[i] === "'") {
        // Quoted string
        i++;
        let str = '';
        while (i < len) {
          const ch = valuesPart[i];
          if (ch === '\\' && i + 1 < len) {
            const next = valuesPart[i + 1];
            if (next === 'n') str += '\n';
            else if (next === 'r') str += '\r';
            else if (next === 't') str += '\t';
            else str += next;
            i += 2;
            continue;
          }
          if (ch === "'") {
            if (valuesPart[i + 1] === "'") {
              str += "'";
              i += 2;
              continue;
            }
            i++; // closing quote
            break;
          }
          str += ch;
          i++;
        }
        fields.push(str);
      } else {
        // Unquoted token (number or NULL)
        let tok = '';
        while (i < len && valuesPart[i] !== ',' && valuesPart[i] !== ')') {
          tok += valuesPart[i];
          i++;
        }
        tok = tok.trim();
        fields.push(tok === 'NULL' ? null : tok);
      }

      // Skip whitespace before ',' or ')'
      while (i < len && (valuesPart[i] === ' ' || valuesPart[i] === '\t')) i++;
      if (valuesPart[i] === ',') {
        i++;
        continue;
      }
      if (valuesPart[i] === ')') {
        i++;
        break;
      }
    }

    rows.push(fields);
  }

  return rows;
}

async function main() {
  console.log('📂 Streaming SQL backup...');

  const terms = [];
  const taxonomies = [];
  const relationships = [];
  const postsRaw = [];
  const postmeta = [];

  const rl = readline.createInterface({
    input: createReadStream(SQL_GZ).pipe(createGunzip()),
    crlfDelay: Infinity,
  });

  const insertPrefixRe = /^INSERT INTO `([^`]+)`(?:\s*\([^)]+\))?\s*VALUES\s*/i;
  let activeTable = null;
  let buffer = [];

  function flushBuffer() {
    if (!activeTable || buffer.length === 0) return;
    const rows = parseInsertRows(buffer.join('\n'));
    if (activeTable === 'wp_terms') terms.push(...rows);
    else if (activeTable === 'wp_term_taxonomy') taxonomies.push(...rows);
    else if (activeTable === 'wp_term_relationships') relationships.push(...rows);
    else if (activeTable === 'wp_posts') postsRaw.push(...rows);
    else if (activeTable === 'wp_postmeta') postmeta.push(...rows);
    buffer = [];
  }

  for await (const line of rl) {
    if (line.startsWith('INSERT INTO `')) {
      flushBuffer();
      const m = line.match(insertPrefixRe);
      if (m && TARGET_TABLES.has(m[1])) {
        activeTable = m[1];
        const rest = line.slice(m[0].length);
        if (rest) buffer.push(rest);
      } else {
        activeTable = null;
      }
      continue;
    }

    if (activeTable) {
      if (
        line.startsWith('UNLOCK TABLES') ||
        line.startsWith('/*!40000 ALTER TABLE') ||
        line.startsWith('DROP TABLE') ||
        line.startsWith('CREATE TABLE')
      ) {
        flushBuffer();
        activeTable = null;
      } else {
        buffer.push(line);
      }
    }
  }
  flushBuffer();

  console.log(
    `📊 Parsed: ${terms.length} terms, ${taxonomies.length} taxonomies, ${postsRaw.length} wp_posts, ${postmeta.length} meta`
  );

  // 1. Categories
  console.log('\n📁 Migrating categories...');
  const termMap = new Map();
  for (const f of terms) {
    termMap.set(f[0], { name: f[1], slug: f[2] });
  }

  const taxToTerm = new Map();
  const catInserted = new Map(); // termId -> db id

  for (const f of taxonomies) {
    // term_taxonomy_id, term_id, taxonomy, description, parent, count
    taxToTerm.set(f[0], f[1]);
    if (f[2] !== 'category') continue;
    const t = termMap.get(f[1]);
    if (!t || t.slug === 'uncategorized') continue;

    try {
      const cleanName = (t.name || '').replace(/&amp;/g, '&');
      const res = await sql`
        INSERT INTO categories (name, slug, description)
        VALUES (${cleanName}, ${t.slug}, ${f[3] || null})
        ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
        RETURNING id
      `;
      catInserted.set(f[1], res[0].id);
    } catch (e) {
      console.error('Category error:', e.message);
    }
  }
  console.log(`✅ ${catInserted.size} categories ready`);

  // 2. Featured image & attachment lookup
  const thumbnailIds = new Map(); // post_id -> attachment_id
  for (const f of postmeta) {
    if (f[2] === '_thumbnail_id') thumbnailIds.set(f[1], f[3]);
  }

  const attachGuids = new Map(); // attachment_id -> guid
  for (const f of postsRaw) {
    if (f[20] === 'attachment') attachGuids.set(f[0], f[18]);
  }

  const postCatMap = new Map(); // post_id -> term_taxonomy_id[]
  for (const f of relationships) {
    if (!postCatMap.has(f[0])) postCatMap.set(f[0], []);
    postCatMap.get(f[0]).push(f[1]);
  }

  // 3. Insert 2026 published posts
  console.log('\n📰 Migrating 2026 published posts...');
  let inserted = 0;
  let skipped = 0;

  for (const f of postsRaw) {
    const [
      wpId,
      ,
      postDate,
      ,
      content,
      title,
      excerpt,
      status,
      ,
      ,
      ,
      slug,
      ,
      ,
      ,
      ,
      ,
      ,
      ,
      ,
      type,
    ] = f;

    if (type !== 'post' || status !== 'publish') continue;
    if (!postDate || !postDate.startsWith('2026')) continue;
    if (!slug) continue;

    let categoryId = null;
    for (const taxId of postCatMap.get(wpId) || []) {
      const termId = taxToTerm.get(taxId);
      if (termId && catInserted.has(termId)) {
        categoryId = catInserted.get(termId);
        break;
      }
    }

    let featuredImage = null;
    const attachId = thumbnailIds.get(wpId);
    if (attachId && attachGuids.has(attachId)) {
      const guidUrl = attachGuids.get(attachId) || '';
      const match = guidUrl.match(/\/wp-content\/uploads\/(.*)/);
      if (match) featuredImage = '/uploads/' + match[1];
    }

    // Rewrite inline image URLs from beritaindonesia.news/wp-content/uploads/ -> /uploads/
    const cleanContent = (content || '').replace(
      /https?:\/\/(?:www\.)?beritaindonesia\.news\/wp-content\/uploads\//gi,
      '/uploads/'
    );

    const decodedSlug = decodeURIComponent(slug);

    try {
      await sql`
        INSERT INTO posts (wp_id, title, slug, content, excerpt, featured_image, author, status, published_at, category_id)
        VALUES (
          ${parseInt(wpId, 10)},
          ${title || 'Tanpa Judul'},
          ${decodedSlug},
          ${cleanContent},
          ${excerpt || null},
          ${featuredImage},
          ${'Redaksi'},
          ${'published'},
          ${new Date(postDate.replace(' ', 'T') + '+07:00').toISOString()},
          ${categoryId}
        )
        ON CONFLICT (slug) DO NOTHING
      `;
      inserted++;
      if (inserted % 50 === 0) process.stdout.write(` ${inserted}`);
      else process.stdout.write('.');
    } catch (e) {
      skipped++;
      if (skipped <= 5) console.error(`\nPost error (slug=${decodedSlug}):`, e.message);
    }
  }

  console.log(`\n\n✅ Migrated: ${inserted} posts (2026), skipped: ${skipped}`);
  console.log('🎉 Migration complete!');
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
