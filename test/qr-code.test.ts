import { describe, expect, it } from 'vitest';
import { renderQrSvg } from '../src/ui/qr-code';

describe('QR code rendering', () => {
  it('renders an SVG QR code that changes with the encoded Exchange Code', () => {
    const code = '0094F-4V6V2-2R82N-019K9-00900';
    const svg = renderQrSvg(code);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('<path');
    expect(renderQrSvg('0094F-4V6V2-2R82N-019K9-00901')).not.toBe(svg);
    expect(renderQrSvg(code.toLowerCase())).not.toBe(svg);
  });
});
