export const SUPPORT_WHATSAPP_NUMBER = "01980276132";
export const SUPPORT_WHATSAPP_URL = "https://wa.me/8801980276132";
export const SUPPORT_MESSAGE_MAX = 2000;
export const SUPPORT_SUBJECT_MAX = 120;

export function supportMessageError(body: string): string | null {
  const length = body.trim().length;
  if (length === 0) return "Write a message before sending.";
  if (length > SUPPORT_MESSAGE_MAX) return "Message must be 2,000 characters or less.";
  return null;
}

export function normalizeSupportSubject(subject: string): string {
  const value = subject.trim() || "General support";
  if (value.length > SUPPORT_SUBJECT_MAX) throw new Error("Subject must be 120 characters or less.");
  return value;
}
