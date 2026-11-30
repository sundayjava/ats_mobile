import { nextStep, toState } from '../permission';

describe('reading what the phone says about notification permission', () => {
  it('is granted when granted', () => {
    expect(toState({ granted: true, canAskAgain: true, status: 'granted' })).toBe('granted');
  });
  it('is undetermined before the person has ever been asked', () => {
    expect(toState({ granted: false, canAskAgain: true, status: 'undetermined' })).toBe('undetermined');
  });
  it('can ask again after a first refusal where the phone allows it', () => {
    expect(toState({ granted: false, canAskAgain: true, status: 'denied' })).toBe('denied-can-ask');
  });
  it('is final once the phone will not show the prompt again', () => {
    expect(toState({ granted: false, canAskAgain: false, status: 'denied' })).toBe('denied-final');
  });
});

describe('what to do next', () => {
  it('explains first, never showing the system prompt cold', () => {
    expect(nextStep('undetermined')).toBe('show-primer');
    expect(nextStep('denied-can-ask')).toBe('show-primer');
  });
  it('registers the device when allowed', () => {
    expect(nextStep('granted')).toBe('register-device');
  });
  it('only offers Settings once the prompt can no longer be shown', () => {
    expect(nextStep('denied-final')).toBe('open-settings-offer');
  });
});
