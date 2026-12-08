export const BIRTHDAY_MONTH_INDEX = 8; // September (0-indexed)
export const BIRTHDAY_DAY_OF_MONTH = 25;

export function isBirthdayDate(
  date: Date = new Date(),
  targetMonthIndex: number = BIRTHDAY_MONTH_INDEX,
  targetDay: number = BIRTHDAY_DAY_OF_MONTH,
): boolean {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return false;
  }

  return date.getMonth() === targetMonthIndex && date.getDate() === targetDay;
}
