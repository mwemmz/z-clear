import { describe, expect, it } from 'vitest';
import { matchesDeclaredType } from './file-signature';

describe('matchesDeclaredType', () => {
  it('accepts real signatures for each allowed type', () => {
    expect(matchesDeclaredType(Buffer.from('%PDF-1.7\n'), 'application/pdf')).toBe(true);
    expect(matchesDeclaredType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg')).toBe(true);
    expect(
      matchesDeclaredType(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]),
        'image/png',
      ),
    ).toBe(true);
    expect(
      matchesDeclaredType(
        Buffer.from([0x50, 0x4b, 0x03, 0x04, 0]),
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ),
    ).toBe(true);
  });

  it('rejects HTML or script content declared as a PDF or image', () => {
    expect(
      matchesDeclaredType(Buffer.from('<html><script>alert(1)</script>'), 'application/pdf'),
    ).toBe(false);
    expect(matchesDeclaredType(Buffer.from('<?php system($_GET[1]); ?>'), 'image/png')).toBe(false);
    expect(matchesDeclaredType(Buffer.from('GIF89a'), 'image/jpeg')).toBe(false);
  });

  it('rejects empty files and unknown declared types', () => {
    expect(matchesDeclaredType(Buffer.alloc(0), 'application/pdf')).toBe(false);
    expect(matchesDeclaredType(Buffer.from('%PDF-1.7'), 'text/html')).toBe(false);
  });
});
