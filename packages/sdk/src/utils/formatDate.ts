const toIsoDate = (apiDate: string) => apiDate.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');

export const formatDate = (
  apiDate: string | null | undefined,
  locale: string,
  options: Intl.DateTimeFormatOptions = {},
) => {
  if (!apiDate) return '';

  const date = new Date(toIsoDate(apiDate));
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(date);
};
