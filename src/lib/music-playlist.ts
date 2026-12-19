export function getYouTubeThumbnail(videoId: string): string {
  if (!videoId) return '';
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function cleanArtistName(author?: string): string {
  if (!author) return 'YouTube Music';
  return author.replace(/\s*-\s*Topic$/i, '').trim() || 'YouTube Music';
}
