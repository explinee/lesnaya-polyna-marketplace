import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';

const MAX_WIDTH = 1200;
const JPEG_QUALITY = 82;

export async function optimizeUploadedImage(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) return filePath;

  const tempPath = `${filePath}.optimized`;

  try {
    const image = sharp(filePath);
    const meta = await image.metadata();
    let pipeline = image.rotate();

    if (meta.width && meta.width > MAX_WIDTH) {
      pipeline = pipeline.resize(MAX_WIDTH, null, { withoutEnlargement: true });
    }

    if (ext === '.png') {
      await pipeline.png({ compressionLevel: 8, effort: 7 }).toFile(tempPath);
    } else {
      await pipeline.jpeg({ quality: JPEG_QUALITY, mozjpeg: true }).toFile(tempPath);
    }

    await fs.rename(tempPath, filePath);
  } catch (err) {
    await fs.unlink(tempPath).catch(() => {});
    console.warn('Оптимизация изображения пропущена:', err.message);
  }

  return filePath;
}

export async function optimizeUploadedFiles(files = []) {
  await Promise.all(files.map((file) => optimizeUploadedImage(file.path)));
}
