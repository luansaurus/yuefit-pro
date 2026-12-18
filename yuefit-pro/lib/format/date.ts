const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Formata uma data no padrão brasileiro (DD/MM/AAAA).
 * Strings no formato "YYYY-MM-DD" são tratadas como data local (sem conversão UTC).
 */
export function formatDateBR(
  value: string | Date | null | undefined
): string {
  if (!value) return '';

  if (typeof value === 'string') {
    const trimmed = value.trim();
    const match = DATE_ONLY_REGEX.exec(trimmed);
    if (match) {
      const [, year, month, day] = match;
      return `${day}/${month}/${year}`;
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString('pt-BR');
  }

  if (Number.isNaN(value.getTime())) return '';
  return value.toLocaleDateString('pt-BR');
}