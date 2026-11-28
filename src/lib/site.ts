export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || 'Berita Indonesia',
  tagline: process.env.NEXT_PUBLIC_SITE_TAGLINE || 'Portal Berita Terpercaya',
  color: process.env.NEXT_PUBLIC_SITE_COLOR || '#c0392b',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://beritaindonesia.news',
  logo: process.env.NEXT_PUBLIC_SITE_LOGO || '',
  footerNote:
    process.env.NEXT_PUBLIC_SITE_FOOTER ||
    'Media informasi terkini, akurat, dan berimbang.',
};

export function formatTanggal(dateStr: string | null): string {
  if (!dateStr) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

export function formatTanggalSingkat(dateStr: string | null): string {
  if (!dateStr) return '';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

export function stripHtml(html: string | null): string {
  if (!html) return '';
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}
