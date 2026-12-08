/** Where a video lives on YouTube: the owner's own page, where the view and the ads count for them. */
export const youtubeUrl = (videoId: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;

/** The still picture YouTube shows for a video before it plays. */
export const thumbnailUrl = (videoId: string) => `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;

/** The address of YouTube's own player page for a video, with the settings for a quiet, inline player. */
export function embedUrl(videoId: string, { muted, controls }: { muted: boolean; controls: boolean }): string {
  const id = encodeURIComponent(videoId);
  const params = [
    'autoplay=1',
    `mute=${muted ? 1 : 0}`,
    `controls=${controls ? 1 : 0}`,
    'playsinline=1',
    'rel=0',
    'modestbranding=1',
    'iv_load_policy=3',
    'fs=0',
    `loop=${muted ? 1 : 0}`,
    `playlist=${id}`,
    'origin=https%3A%2F%2Falltimescores.com',
  ];
  return `https://www.youtube.com/embed/${id}?${params.join('&')}`;
}
