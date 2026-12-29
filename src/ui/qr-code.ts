import { renderSVG } from 'uqr';

/** Renders text as an inline QR code SVG with high contrast for scanning. */
export function renderQrSvg(text: string): string {
  return renderSVG(text, {
    ecc: 'M',
    border: 2,
    pixelSize: 6,
    blackColor: '#6b3a4e',
    whiteColor: '#ffffff',
  });
}
