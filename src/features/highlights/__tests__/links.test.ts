import { thumbnailUrl, youtubeUrl } from '../links';

describe('highlight links', () => {
  it('points at the video on YouTube and its picture', () => {
    expect(youtubeUrl('abc_123-X')).toBe('https://www.youtube.com/watch?v=abc_123-X');
    expect(thumbnailUrl('abc_123-X')).toBe('https://i.ytimg.com/vi/abc_123-X/hqdefault.jpg');
  });

  it('never lets an odd id change the address', () => {
    expect(youtubeUrl('a&b=c')).not.toContain('&b=');
  });
});
