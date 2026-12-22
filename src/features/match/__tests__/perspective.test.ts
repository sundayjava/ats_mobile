import { project, rowDepths } from '../perspective';

const frame = { left: 10, top: 100, width: 300, height: 300, far: 0.7 };

describe('perspective', () => {
  it('draws the near end full width and the far end narrower, both centred', () => {
    const nearL = project(frame, 0, 1);
    const nearR = project(frame, 1, 1);
    const farL = project(frame, 0, 0);
    const farR = project(frame, 1, 0);
    expect(nearR.x - nearL.x).toBeCloseTo(300);
    expect(farR.x - farL.x).toBeCloseTo(210);
    expect((farL.x + farR.x) / 2).toBeCloseTo(160);
    expect(nearL.y).toBe(400);
    expect(farL.y).toBe(100);
  });
  it('puts the keeper nearest and the attack farthest', () => {
    const d = rowDepths(5);
    expect(d[0]).toBe(0.9);
    expect(d).toEqual([...d].sort((a, b) => b - a));
    expect(d[4]).toBeCloseTo(0.12);
  });
});
