import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

const MAX_DIMENSION = 1024;
const JPEG_QUALITY = 0.7;

/**
 * Downscales a picked meal photo before it's sent to the vision model. The
 * picker previously handed over full sensor resolution (easily 3000-4000px)
 * with only JPEG quality compression and no dimension resize at all — the
 * whole thing got base64-encoded client-side and POSTed as-is. The model
 * doesn't use more detail than this anyway, so resizing first cuts both the
 * base64-encoding CPU cost and the upload payload size, which is most of
 * what made a scan feel slow.
 */
export async function resizeForAnalysis(
  uri: string,
  originalWidth?: number,
  originalHeight?: number
): Promise<{ uri: string; base64?: string }> {
  const alreadySmall =
    !!originalWidth &&
    !!originalHeight &&
    originalWidth <= MAX_DIMENSION &&
    originalHeight <= MAX_DIMENSION;

  const constrainByWidth = !originalWidth || !originalHeight || originalWidth >= originalHeight;

  const actions = alreadySmall
    ? []
    : [{ resize: constrainByWidth ? { width: MAX_DIMENSION } : { height: MAX_DIMENSION } }];

  const result = await manipulateAsync(uri, actions, {
    compress: JPEG_QUALITY,
    format: SaveFormat.JPEG,
    base64: true,
  });

  return { uri: result.uri, base64: result.base64 };
}
