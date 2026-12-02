import * as Device from 'expo-device';

const GB = 1024 ** 3;

/** A phone with under 3 GB of memory: the kind that struggles with several web views (ads) alive at once. */
export const isLowEnd = (totalMemory: number | null | undefined): boolean => typeof totalMemory === 'number' && totalMemory > 0 && totalMemory < 3 * GB;

export const LOW_END = isLowEnd(Device.totalMemory);
