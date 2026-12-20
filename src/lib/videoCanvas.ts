import { CropRect } from "@/types/siteConfig";

/**
 * Draws `video`'s current frame into `ctx`, cropped by `crop` (percent
 * trimmed from each edge of the source frame) and rotated by `rotate`
 * degrees, filling the destination rectangle (dx, dy, dw, dh) the way
 * CSS `object-fit: cover` would. This is a playback-time transform —
 * it never touches the underlying video file, same as the trim feature.
 */
export function drawCroppedRotatedFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  crop: CropRect,
  rotate: 0 | 90 | 180 | 270,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const vw = video.videoWidth || 16;
  const vh = video.videoHeight || 9;

  // Source rect after applying the crop percentages
  const sx = (crop.left / 100) * vw;
  const sy = (crop.top / 100) * vh;
  const sw = vw * (1 - crop.left / 100 - crop.right / 100);
  const sh = vh * (1 - crop.top / 100 - crop.bottom / 100);
  if (sw <= 0 || sh <= 0) return;

  const rotated90 = rotate === 90 || rotate === 270;

  ctx.save();
  ctx.translate(dx + dw / 2, dy + dh / 2);
  ctx.rotate((rotate * Math.PI) / 180);

  const targetW = rotated90 ? dh : dw;
  const targetH = rotated90 ? dw : dh;
  const scale = Math.max(targetW / sw, targetH / sh);
  const drawW = sw * scale;
  const drawH = sh * scale;

  ctx.drawImage(video, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}
