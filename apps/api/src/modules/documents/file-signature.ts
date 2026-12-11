/**
 * The upload's Content-Type header is chosen by the client, so it proves
 * nothing. Check the first bytes against the type that was declared, so an
 * HTML or script file cannot be stored as a PDF or an image.
 */
const SIGNATURES: Record<string, number[][]> = {
  'application/pdf': [[0x25, 0x50, 0x44, 0x46, 0x2d]], // %PDF-
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  // DOCX is a zip container.
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
    [0x50, 0x4b, 0x03, 0x04],
  ],
};

/** True when the bytes match the declared type, or when we hold no signature for it. */
export function matchesDeclaredType(buffer: Buffer, contentType: string): boolean {
  const signatures = SIGNATURES[contentType.toLowerCase()];
  if (!signatures) return false; // unknown types are rejected, never trusted
  return signatures.some(
    (signature) =>
      buffer.length >= signature.length && signature.every((byte, index) => buffer[index] === byte),
  );
}
