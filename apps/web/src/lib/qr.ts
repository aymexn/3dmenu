import QRCode from 'qrcode';
import { validateShareableUrl } from './ar-url';

export interface GeneratedQrResult {
  validUrl: string;
  dataUrl: string;
}

export async function generateValidatedQrCode(rawUrl: string): Promise<GeneratedQrResult> {
  const validUrl = validateShareableUrl(rawUrl);
  if (!validUrl) {
    throw new Error('QR code generation requires a valid HTTP or HTTPS URL.');
  }

  const dataUrl = await QRCode.toDataURL(validUrl, {
    width: 280,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0A0A0A',
      light: '#FFFFFF',
    },
  });

  return { validUrl, dataUrl };
}
