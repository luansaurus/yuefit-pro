export function cleanPhoneForWhatsApp(
  phone: string | null | undefined
): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 0) return null;
  return digits.startsWith('55') ? digits : `55${digits}`;
}

export function whatsappUrl(
  phone: string | null | undefined,
  message?: string
): string | null {
  const cleaned = cleanPhoneForWhatsApp(phone);
  if (!cleaned) return null;
  if (!message) return `https://wa.me/${cleaned}`;
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}