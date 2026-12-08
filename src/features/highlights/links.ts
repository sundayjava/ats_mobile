/** Where a video lives on YouTube: the owner's own page, where the view and the ads count for them. */
export const youtubeUrl = (videoId: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;

/** The still picture YouTube shows for a video before it plays. */
export const thumbnailUrl = (videoId: string) => `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;
