const SPEAKER_LABEL = /\s+(?=[A-Z][\p{L}'-]{0,19}:\s)/gu;

/**
 * Turns a one-line dialogue or labelled description into readable lines.
 * Line breaks written by the model are kept. The fallback only splits when at
 * least two "Name:" or "Label:" markers are present, so a normal sentence with
 * one colon stays untouched.
 */
export function formatPrompt(prompt: string): string {
  const text = prompt.trim();
  if (text.includes('\n')) return text;

  const parts = text.split(SPEAKER_LABEL);
  return parts.length >= 3 ? parts.join('\n') : text;
}
