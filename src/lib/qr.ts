import jsQR from "jsqr";
import { Jimp } from "jimp";
import type { DecodeResult } from "./types";

export class QRDecodeError extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "QRDecodeError";
  }
}

function tryJsqr(data: Uint8ClampedArray, width: number, height: number): string | null {
  const code = jsQR(data, width, height);
  return code?.data ?? null;
}

async function decodeBuffer(buffer: Buffer): Promise<DecodeResult> {
  const image = await Jimp.read(buffer);
  const width = image.bitmap.width;
  const height = image.bitmap.height;
  const rgba = new Uint8ClampedArray(image.bitmap.data);

  const result = tryJsqr(rgba, width, height);
  if (result) return { success: true, data: result, strategyUsed: "jsqr" };

  // Try grayscale
  const gray = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    const v = Math.round(rgba[i] * 0.299 + rgba[i + 1] * 0.587 + rgba[i + 2] * 0.114);
    gray[i] = gray[i + 1] = gray[i + 2] = v;
    gray[i + 3] = rgba[i + 3];
  }
  const result2 = tryJsqr(gray, width, height);
  if (result2) return { success: true, data: result2, strategyUsed: "jsqr_grayscale" };

  throw new QRDecodeError("Could not decode QR code from image");
}

export async function decodeQr(imageBytes: Buffer): Promise<DecodeResult> {
  return decodeBuffer(imageBytes);
}
