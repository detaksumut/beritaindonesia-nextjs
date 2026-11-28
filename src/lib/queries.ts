import { sql } from './db';
import type { Category, Post } from './types';

export async function getCategories(): Promise<Category[]> {
  const rows = await sql`
    SELECT c.id, c.name, c.slug, c.description, c.parent_id,
           COUNT(p.id)::int AS post_count
    FROM categories c
    LEFT JOIN posts p ON p.category_id = c.id AND p.status = 'published'
    GROUP BY c.id
    ORDER BY post_count DESC, c.name ASC
  `;
  return rows as Category[];
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const rows = await sql`
    SELECT id, name, slug, description, parent_id
    FROM categories
    WHERE slug = ${slug}
    LIMIT 1
  `;
  return (rows[0] as Category) || null;
}

export async function getLatestPosts(limit = 20, offset = 0): Promise<Post[]> {
  const rows = await sql`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM posts p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.status = 'published'
    ORDER BY p.published_at DESC NULLS LAST, p.id DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return rows as Post[];
}

export async function getPopularPosts(limit = 6): Promise<Post[]> {
  const rows = await sql`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM posts p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.status = 'published'
    ORDER BY p.views DESC, p.published_at DESC NULLS LAST
    LIMIT ${limit}
  `;
  return rows as Post[];
}

export async function getPostsByCategory(
  categorySlug: string,
  limit = 18,
  offset = 0
): Promise<{ posts: Post[]; total: number }> {
  const rows = await sql`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM posts p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.status = 'published' AND c.slug = ${categorySlug}
    ORDER BY p.published_at DESC NULLS LAST, p.id DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  const countRows = await sql`
    SELECT COUNT(*)::int AS total
    FROM posts p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.status = 'published' AND c.slug = ${categorySlug}
  `;
  return {
    posts: rows as Post[],
    total: (countRows[0]?.total as number) || 0,
  };
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const rows = await sql`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM posts p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.slug = ${slug} AND p.status = 'published'
    LIMIT 1
  `;
  return (rows[0] as Post) || null;
}

export async function incrementPostViews(id: number): Promise<void> {
  await sql`UPDATE posts SET views = views + 1 WHERE id = ${id}`;
}

export async function getRelatedPosts(
  categoryId: number | null,
  excludeId: number,
  limit = 4
): Promise<Post[]> {
  if (!categoryId) {
    const rows = await sql`
      SELECT p.*, c.name AS category_name, c.slug AS category_slug
      FROM posts p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.status = 'published' AND p.id != ${excludeId}
      ORDER BY p.published_at DESC NULLS LAST
      LIMIT ${limit}
    `;
    return rows as Post[];
  }
  const rows = await sql`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM posts p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.status = 'published' AND p.category_id = ${categoryId} AND p.id != ${excludeId}
    ORDER BY p.published_at DESC NULLS LAST
    LIMIT ${limit}
  `;
  return rows as Post[];
}

export async function searchPosts(query: string, limit = 24): Promise<Post[]> {
  const q = `%${query}%`;
  const rows = await sql`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM posts p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.status = 'published'
      AND (p.title ILIKE ${q} OR p.excerpt ILIKE ${q} OR p.content ILIKE ${q})
    ORDER BY p.published_at DESC NULLS LAST
    LIMIT ${limit}
  `;
  return rows as Post[];
}
