export const YOUTUBE_PLAYLIST_ID = process.env.NEXT_PUBLIC_YT_PLAYLIST_ID?.trim() || '';

export const YOUTUBE_FALLBACK_VIDEO_ID =
  process.env.NEXT_PUBLIC_YT_FALLBACK_VIDEO_ID?.trim() || '';

export function getYouTubeThumbnail(videoId: string): string {
  if (!videoId) return '';
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function cleanArtistName(author?: string): string {
  if (!author) return 'YouTube Music';
  return author.replace(/\s*-\s*Topic$/i, '').trim() || 'YouTube Music';
}
