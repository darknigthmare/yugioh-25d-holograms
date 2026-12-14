// Keep cosmetic data separate from the collection and duel templates.
export const PACK_LOGO_KEY = 'ygo_pack_logo_v1';
export const DRAW_MODE_KEY = 'ygo_pack_mode_v1';
const allowed = ['image/png','image/jpeg','image/webp'];
const invalid = () => new Error('Sélectionnez une image PNG, JPEG ou WebP valide.');

export async function readPackLogo(file) {
  if (!allowed.includes(file?.type) || !file.size) throw invalid();
  if (file.size > 5 * 1024 * 1024) throw new Error('Choisissez une image de 5 Mo maximum.');
  const bytes = new Uint8Array(await file.slice(0,12).arrayBuffer());
  const sig = String.fromCharCode(...bytes);
  const type = sig.startsWith('\x89PNG\r\n\x1a\n') ? allowed[0]
    : sig.startsWith('\xff\xd8\xff') ? allowed[1]
    : sig.startsWith('RIFF') && sig.endsWith('WEBP') ? allowed[2] : '';
  if (file.type !== type) throw invalid();
  // Decode from a Blob. Re-encode one still frame, never persist raw uploads.
  const image = await createImageBitmap(file).catch(() => { throw invalid(); });
  try {
    const { width, height } = image;
    if (width > 4096 || height > 4096) throw new Error('Dimensions maximales de 4 096 × 4 096 pixels.');
    const scale = Math.min(1024/width,512/height,1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1,Math.round(width*scale));
    canvas.height = Math.max(1,Math.round(height*scale));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const url = canvas.toDataURL('image/webp',.96);
    if (url.length > 1000000) throw new Error('Choisissez un logo plus petit.');
    return url;
  } finally {
    image.close();
  }
}
