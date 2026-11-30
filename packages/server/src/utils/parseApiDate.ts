const API_DATE_REGEX = /^([0-9]{4})-?([0-9]{2})-?([0-9]{2})$/;

export const parseApiDate = (apiDate?: string | null): Date | null => {
  const match = apiDate?.match(API_DATE_REGEX);
  if (!match) return null;
  const [y, m, d] = match.slice(1).map(Number);
  const date = new Date(y, m - 1, d);
  const isMatchingDate =
    date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  return isMatchingDate ? date : null;
};

export const toIsoDate = (apiDate?: string | null): string | undefined => {
  const date = parseApiDate(apiDate);
  if (!date) return undefined;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};
