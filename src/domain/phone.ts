/**
 * Número para WhatsApp a partir de un teléfono escrito a mano: con indicativo y
 * sin signos. null si no se puede saber cuál es (por ejemplo, un fijo).
 */
export function toWhatsAppNumber(phone: string): string | null {
  const text = phone.trim();
  const digits = text.replace(/\D/g, "").replace(/^00/, "");
  if (/^3\d{9}$/.test(digits)) return `57${digits}`;
  if (/^573\d{9}$/.test(digits)) return digits;
  const international = /^(\+|00)/.test(text) && !digits.startsWith("57");
  return international && /^\d{8,15}$/.test(digits) ? digits : null;
}
