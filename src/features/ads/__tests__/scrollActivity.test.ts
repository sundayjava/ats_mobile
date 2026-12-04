import { isScrolling, scrollReporting, setScrolling } from '../scrollActivity';

describe('scroll activity', () => {
  afterEach(() => setScrolling(false));

  it('is still until a drag begins, scrolling through the drag and the glide, and still at the end', () => {
    expect(isScrolling()).toBe(false);
    scrollReporting.onScrollBeginDrag();
    expect(isScrolling()).toBe(true);
    // The finger lifts and the glide starts: still for an instant, then scrolling again.
    scrollReporting.onScrollEndDrag();
    scrollReporting.onMomentumScrollBegin();
    expect(isScrolling()).toBe(true);
    scrollReporting.onMomentumScrollEnd();
    expect(isScrolling()).toBe(false);
  });

  it('is still when a drag ends with no glide after it', () => {
    scrollReporting.onScrollBeginDrag();
    scrollReporting.onScrollEndDrag();
    expect(isScrolling()).toBe(false);
  });
});
