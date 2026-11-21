import { describe, expect, it } from '@jest/globals';

import { viewBoxOf } from '../SvgImage';

describe('viewBoxOf', () => {
  it('derives a viewBox from the segno QR size so the whole code is drawn', () => {
    const xml =
      '<?xml version="1.0" encoding="utf-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="450" height="450" class="segno"><path/></svg>';
    expect(viewBoxOf(xml)).toBe('0 0 450 450');
  });

  it('keeps an existing viewBox', () => {
    expect(viewBoxOf('<svg viewBox="0 0 10 10" width="100" height="100"></svg>')).toBeUndefined();
  });
});
