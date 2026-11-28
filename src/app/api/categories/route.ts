import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export async function GET() {
  const rows = await sql`
    SELECT id, name, slug, description
    FROM categories
    ORDER BY name ASC
  `;
  return NextResponse.json({ categories: rows });
}

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { name, slug, description } = await req.json();
  if (!name) {
    return NextResponse.json({ error: 'Nama kategori wajib diisi' }, { status: 400 });
  }
  const finalSlug =
    slug ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');

  const rows = await sql`
    INSERT INTO categories (name, slug, description)
    VALUES (${name}, ${finalSlug}, ${description || null})
    ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING *
  `;
  return NextResponse.json({ category: rows[0] }, { status: 201 });
}
