// src/lib/cloudinary.js
// Service Integrasi Upload & Kompresi Gambar Cloudinary untuk Firefly (Unsigned Preset Aman)

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'beuxkf8t';
const ASSET_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'foto_aset_produk';
const FINANCE_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_FINANCE_PRESET || 'catatan_keuangan';

export const CLOUDINARY_CONFIG = {
  cloudName: CLOUD_NAME,
  uploadPreset: ASSET_UPLOAD_PRESET,
  financeUploadPreset: FINANCE_UPLOAD_PRESET,
  assetFolder: 'firefly/asset',
  financeFolder: 'firefly/catatan keuangan',
  uploadUrl: `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
};

/**
 * Ekstrak public_id dari secure_url Cloudinary
 */
export const extractCloudinaryPublicId = (secureUrl = '') => {
  if (!secureUrl || !secureUrl.includes('/image/upload/')) return '';
  try {
    const afterUpload = secureUrl.split('/image/upload/')[1] || '';
    const cleaned = afterUpload.replace(/^v\d+\//, '');
    const withoutExt = cleaned.replace(/\.[^/.?#]+(\?.*)?$/, '');
    return decodeURIComponent(withoutExt);
  } catch {
    return '';
  }
};

/**
 * Kompresi gambar di sisi browser sebelum upload agar hemat penyimpanan Cloudinary & hemat token AI.
 * Menjaga ketajaman teks nota (maks 1280px, kualitas JPEG 0.80).
 */
export const compressImageFile = (file, maxDimension = 1280, quality = 0.8) =>
  new Promise((resolve) => {
    if (!file || typeof file === 'string' || !file.type?.startsWith('image/')) {
      resolve(file);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => resolve(file);
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const compressed = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
              type: 'image/jpeg',
            });
            resolve(compressed);
          },
          'image/jpeg',
          quality
        );
      };
      img.src = ev.target?.result;
    };
    reader.readAsDataURL(file);
  });

/**
 * Menghasilkan URL Cloudinary versi hemat-token untuk di-scan AI (w_960, q_auto:good, f_jpg)
 */
export const getCompressedCloudinaryUrl = (secureUrl, width = 960) => {
  if (!secureUrl || !secureUrl.includes('/image/upload/')) return secureUrl;
  return secureUrl.replace('/image/upload/', `/image/upload/w_${width},q_auto:good,f_jpg/`);
};

/**
 * Konversi URL gambar (Cloudinary terkompresi) menjadi base64 untuk Vision AI
 */
export const fetchImageUrlAsBase64 = async (imageUrl) => {
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error('Gagal mengunduh gambar terkompresi untuk scan AI.');
  }
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca data gambar.'));
    reader.onloadend = () => {
      const dataUrl = reader.result || '';
      const base64 = String(dataUrl).split(',')[1] || '';
      resolve({ base64, mimeType: blob.type || 'image/jpeg' });
    };
    reader.readAsDataURL(blob);
  });
};

/**
 * Upload gambar ke Cloudinary memakai Unsigned Upload Preset (aman tanpa API Secret di frontend)
 * - folder 'firefly/catatan keuangan' otomatis memakai preset 'catatan_keuangan'
 * - folder aset memakai preset 'foto_aset_produk'
 */
export const uploadToCloudinary = async (
  fileOrUrl,
  folder = CLOUDINARY_CONFIG.assetFolder,
  options = { compress: true }
) => {
  if (!fileOrUrl) throw new Error('File atau URL gambar tidak boleh kosong');

  const targetFolder = folder || CLOUDINARY_CONFIG.assetFolder;
  const isFinanceUpload = targetFolder === CLOUDINARY_CONFIG.financeFolder;
  const activePreset = isFinanceUpload
    ? CLOUDINARY_CONFIG.financeUploadPreset
    : CLOUDINARY_CONFIG.uploadPreset;

  const payloadFile =
    options?.compress !== false && typeof fileOrUrl !== 'string'
      ? await compressImageFile(fileOrUrl)
      : fileOrUrl;

  const formData = new FormData();
  formData.append('file', payloadFile);
  formData.append('upload_preset', activePreset);

  const response = await fetch(CLOUDINARY_CONFIG.uploadUrl, {
    method: 'POST',
    body: formData,
  });

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error.message || 'Gagal mengunggah gambar ke Cloudinary.');
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    compressedUrl: getCompressedCloudinaryUrl(data.secure_url),
  };
};

/**
 * Hapus gambar di Cloudinary memerlukan backend/Edge Function karena API Secret tidak boleh ada di client.
 * Mengembalikan { skipped: true } dengan aman agar penghapusan transaksi tetap berjalan lancar.
 */
export const deleteFromCloudinaryByUrl = async (secureUrl) => {
  const publicId = extractCloudinaryPublicId(secureUrl);
  return { skipped: true, publicId };
};

export const getGoogleImageSearchUrl = (productName) => {
  const query = encodeURIComponent(`${productName} product image`);
  return `https://www.google.com/search?tbm=isch&q=${query}`;
};
