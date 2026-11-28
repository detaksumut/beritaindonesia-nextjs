export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  parent_id: number | null;
  post_count?: number;
}

export interface Post {
  id: number;
  wp_id: number | null;
  title: string;
  slug: string;
  content: string | null;
  excerpt: string | null;
  featured_image: string | null;
  author: string;
  status: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category_id: number | null;
  category_name?: string | null;
  category_slug?: string | null;
  views: number;
  tags: string[] | null;
}
