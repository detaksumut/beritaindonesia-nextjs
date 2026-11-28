import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export async function GET(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(100, parseInt(searchParams.get('limit') || '50', 10));

  const rows = await sql`
    SELECT p.id, p.title, p.slug, p.excerpt, p.featured_image, p.author, p.status,
           p.published_at, p.category_id, p.views, c.name AS category_name, p.content
    FROM posts p
    LEFT JOIN categories c ON c.id = p.category_id
    ORDER BY p.published_at DESC NULLS LAST, p.id DESC
    LIMIT ${limit}
  `;
  return NextResponse.json({ posts: rows });
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { title, slug, content, excerpt, featured_image, category_id, status, author } = body;
    if (!title) {
      return NextResponse.json({ error: 'Judul wajib diisi' }, { status: 400 });
    }

    const finalSlug = slug ? toSlug(slug) : `${toSlug(title)}-${Date.now().toString(36)}`;
    const now = new Date().toISOString();

    const rows = await sql`
      INSERT INTO posts (title, slug, content, excerpt, featured_image, author, status, published_at, category_id)
      VALUES (
        ${title},
        ${finalSlug},
        ${content || ''},
        ${excerpt || null},
        ${featured_image || null},
        ${author || session.name || 'Redaksi'},
        ${status || 'published'},
        ${now},
        ${category_id ? Number(category_id) : null}
      )
      RETURNING *
    `;

    return NextResponse.json({ post: rows[0] }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal menyimpan berita';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
