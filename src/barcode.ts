import { BrowserMultiFormatOneDReader } from '@zxing/browser';
import {
  BarcodeFormat,
  ChecksumException,
  DecodeHintType,
  FormatException,
  NotFoundException,
} from '@zxing/library';
import { validBarcode } from './model';

export function scanBarcode(video: HTMLVideoElement, found: (code: string) => void, failed: () => void) {
  const formats = [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A];
  const reader = new BrowserMultiFormatOneDReader(new Map([[DecodeHintType.POSSIBLE_FORMATS, formats]]));
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  let frame = 0;
  let timer: number;

  function scan() {
    // Re-read dimensions after device rotations. Alternate scale and orientation so
    // both distant and close-up labels can be decoded without four passes per frame.
    const { videoWidth, videoHeight } = video;
    if (video.readyState >= 2 && videoWidth && videoHeight) {
      const sideways = frame % 2 === 1;
      const scale = Math.min(1, (frame % 4 < 2 ? 960 : 1280) / Math.max(videoWidth, videoHeight));
      frame++;
      const width = Math.round(videoWidth * scale);
      const height = Math.round(videoHeight * scale);
      try {
        canvas.width = sideways ? height : width;
        canvas.height = sideways ? width : height;
        if (sideways) context.setTransform(0, 1, -1, 0, height, 0);
        context.drawImage(video, 0, 0, width, height);
        const code = reader.decodeFromCanvas(canvas).getText();
        if (validBarcode(code)) return found(code);
      } catch (error) {
        // A partial or blurred barcode can fail validation until the camera focuses.
        if (!(
          error instanceof NotFoundException ||
          error instanceof ChecksumException ||
          error instanceof FormatException
        )) {
          return failed();
        }
      }
    }
    timer = window.setTimeout(scan, 180);
  }

  scan();
  return { stop: () => window.clearTimeout(timer) };
}
