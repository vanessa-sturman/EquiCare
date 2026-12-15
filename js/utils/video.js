/**
 * Safe, memory-friendly browser media utilities.
 * - Decodes photos via Object URL (avoids 48MP FileReader base64 OOM on iOS Safari)
 * - Explicitly detects HEIC/HEIF files and surfaces clear guidance
 * - Infers video MIME types by filename extension when browser leaves file.type empty (e.g. .mov on Windows)
 */

const VIDEO_EXT_MIME = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  ogv: 'video/ogg',
  avi: 'video/x-msvideo',
  mkv: 'video/x-matroska',
  '3gp': 'video/3gpp',
};

export function inferVideoMimeType(file) {
  if (!file) return '';
  if (file.type && file.type.startsWith('video/')) {
    return file.type.split(';')[0].trim();
  }
  const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
  return VIDEO_EXT_MIME[ext] || '';
}

export function isSupportedVideoFile(file) {
  return Boolean(inferVideoMimeType(file));
}

export function compressImageFile(file, maxDim = 1280, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image selected.'));
      return;
    }
    const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
    if (ext === 'heic' || ext === 'heif' || /heic|heif/i.test(file.type || '')) {
      reject(
        new Error(
          'HEIC/HEIF photos are not supported directly in this browser. On iPhone, set Camera > Formats > Most Compatible (JPEG) or share as JPEG.'
        )
      );
      return;
    }
    if (file.type && !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPEG, PNG, or WebP).'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode this photo. Please try a JPEG or PNG image.'));
    };
    img.onload = () => {
      try {
        let { naturalWidth: width, naturalHeight: height } = img;
        if (!width || !height) {
          throw new Error('Image has zero dimensions.');
        }
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * maxDim) / width));
            width = maxDim;
          } else {
            width = Math.max(1, Math.round((width * maxDim) / height));
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.src = objectUrl;
  });
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function dataUrlToInlinePart(dataUrl, fallbackMime = '') {
  const match = /^data:([^;]*);base64,(.+)$/.exec(dataUrl || '');
  if (!match) return null;
  const mimeType = (match[1] || fallbackMime || '').trim();
  if (!mimeType) return null;
  return {
    inlineData: {
      mimeType,
      data: match[2],
    },
  };
}
