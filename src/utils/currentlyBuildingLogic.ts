export const CURRENTLY_BUILDING_ITEMS: readonly string[] = [
  'Currently building ClinicQueue',
  'Developing LifeGrid',
  'Exploring AI & Cloud',
  'Learning Python',
] as const;

export function getNextCurrentlyBuildingIndex(currentIndex: number, total: number): number {
  if (total <= 0) return 0;
  return (Math.max(0, Math.floor(currentIndex)) + 1) % total;
}

export function getCurrentlyBuildingText(index: number): string {
  if (CURRENTLY_BUILDING_ITEMS.length === 0) return '';
  const safeIndex =
    ((Math.floor(index) % CURRENTLY_BUILDING_ITEMS.length) + CURRENTLY_BUILDING_ITEMS.length) %
    CURRENTLY_BUILDING_ITEMS.length;
  return CURRENTLY_BUILDING_ITEMS[safeIndex];
}
