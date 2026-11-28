import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const postId = Number(id);
  if (!postId) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { title, slug, content, excerpt, featured_image, category_id, status, author } = body;

    const rows = await sql`
      UPDATE posts
      SET title = COALESCE(${title}, title),
          slug = COALESCE(${slug}, slug),
          content = COALESCE(${content}, content),
          excerpt = ${excerpt ?? null},
          featured_image = ${featured_image ?? null},
          category_id = ${category_id ? Number(category_id) : null},
          status = COALESCE(${status}, status),
          author = COALESCE(${author}, author),
          updated_at = NOW()
      WHERE id = ${postId}
      RETURNING *
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
    }
    return NextResponse.json({ post: rows[0] });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal memperbarui berita';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const postId = Number(id);
  if (!postId) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }

  await sql`DELETE FROM posts WHERE id = ${postId}`;
  return NextResponse.json({ ok: true });
}
