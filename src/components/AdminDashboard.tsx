'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Pencil, Trash2, LogOut, ExternalLink, Save, X } from 'lucide-react';
import type { Category, Post } from '@/lib/types';

interface AdminDashboardProps {
  initialUser: { id: number; email: string; name: string; role: string } | null;
  siteName: string;
  siteColor: string;
}

export default function AdminDashboard({
  initialUser,
  siteName,
  siteColor,
}: AdminDashboardProps) {
  const [user, setUser] = useState(initialUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Partial<Post> | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    const [pRes, cRes] = await Promise.all([
      fetch('/api/posts?limit=60'),
      fetch('/api/categories'),
    ]);
    if (pRes.ok) {
      const data = await pRes.json();
      setPosts(data.posts || []);
    }
    if (cRes.ok) {
      const data = await cRes.json();
      setCategories(data.categories || []);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login gagal');
      } else {
        setUser(data.user);
      }
    } catch {
      setAuthError('Gagal terhubung ke server');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setPosts([]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setNotice('');
    try {
      const isEdit = Boolean(editing.id);
      const url = isEdit ? `/api/posts/${editing.id}` : '/api/posts';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(`Error: ${data.error}`);
      } else {
        setEditing(null);
        setNotice(isEdit ? 'Berita diperbarui.' : 'Berita baru diterbitkan.');
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number, title: string) {
    if (!confirm(`Hapus berita "${title}"?`)) return;
    const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice('Berita dihapus.');
      await loadData();
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl shadow-md p-8">
          <div className="mb-6">
            <span
              className="text-xs font-black uppercase tracking-widest"
              style={{ color: siteColor }}
            >
              Panel Redaksi
            </span>
            <h1 className="text-2xl font-black text-zinc-900 mt-1">{siteName}</h1>
            <p className="text-sm text-zinc-500 mt-1">
              Masuk untuk mengelola berita dan rubrik.
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-700 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@beritaindonesia.news"
                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-bold text-white rounded-lg transition-opacity disabled:opacity-50"
              style={{ backgroundColor: siteColor }}
            >
              {loading ? 'Memproses...' : 'Masuk ke Redaksi'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-xs text-zinc-500 hover:underline">
              &larr; Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Topbar */}
      <header className="bg-zinc-900 text-white px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="font-black uppercase tracking-tight text-lg">{siteName}</span>
          <span className="text-xs bg-white/15 px-2.5 py-0.5 rounded">Redaksi</span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-zinc-300 hidden sm:inline">{user.email}</span>
          <Link href="/" className="flex items-center gap-1 hover:text-zinc-300">
            <ExternalLink className="w-3.5 h-3.5" />
            Lihat Situs
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1 text-red-300 hover:text-red-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-zinc-900">Manajemen Berita</h1>
            <p className="text-xs text-zinc-500">
              Menampilkan {posts.length} berita terbaru di database Neon
            </p>
          </div>
          <button
            onClick={() =>
              setEditing({
                title: '',
                slug: '',
                excerpt: '',
                content: '',
                featured_image: '',
                category_id: categories[0]?.id || null,
                status: 'published',
                author: user.name || 'Redaksi',
              })
            }
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white rounded-lg shadow-sm cursor-pointer"
            style={{ backgroundColor: siteColor }}
          >
            <Plus className="w-4 h-4" />
            Tulis Berita Baru
          </button>
        </div>

        {notice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-lg flex items-center justify-between">
            <span>{notice}</span>
            <button onClick={() => setNotice('')} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Editor Modal / Panel */}
        {editing && (
          <form
            onSubmit={handleSave}
            className="bg-white border border-gray-200 rounded-xl p-6 shadow-md space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-base font-black text-zinc-900">
                {editing.id ? 'Edit Berita' : 'Tulis Berita Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-zinc-500 hover:text-zinc-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Judul *</label>
                <input
                  type="text"
                  required
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  Slug URL (opsional)
                </label>
                <input
                  type="text"
                  value={editing.slug || ''}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  placeholder="otomatis-dari-judul"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Kategori</label>
                <select
                  value={editing.category_id || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      category_id: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                >
                  <option value="">-- Pilih Kategori --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  URL Gambar Utama
                </label>
                <input
                  type="text"
                  value={editing.featured_image || ''}
                  onChange={(e) => setEditing({ ...editing, featured_image: e.target.value })}
                  placeholder="/uploads/2026/01/foto.jpg atau https://..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Penulis</label>
                <input
                  type="text"
                  value={editing.author || 'Redaksi'}
                  onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Status</label>
                <select
                  value={editing.status || 'published'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">
                Ringkasan (Excerpt)
              </label>
              <textarea
                rows={2}
                value={editing.excerpt || ''}
                onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">
                Isi Berita (HTML atau teks)
              </label>
              <textarea
                rows={10}
                value={editing.content || ''}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-bold text-zinc-700 border border-gray-300 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white rounded-lg cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: siteColor }}
              >
                <Save className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan Berita'}
              </button>
            </div>
          </form>
        )}

        {/* Table */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100 text-xs uppercase text-zinc-600 border-b">
                <tr>
                  <th className="px-4 py-3">Judul</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-zinc-900 max-w-md truncate">
                      {post.title}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">
                      {post.category_name || '-'}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          post.status === 'published'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600">{post.views}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => setEditing(post)}
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mr-3 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(post.id, post.title)}
                        className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus
                      </button>
                    </td>
                  </tr>
                ))}
                {posts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-xs text-zinc-500">
                      Belum ada berita.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
