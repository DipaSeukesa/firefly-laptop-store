import { callGeminiWithRotation } from './gemini';
import {
  PROJECT_STATUSES,
  PROJECT_TYPES,
  getTodayWitaDate,
} from '../components/Projects/projectConstants';

const normalizeType = (val) => {
  const lower = String(val || '').toLowerCase();
  if (lower.includes('servis') || lower.includes('klien')) return 'Servis Klien';
  if (lower.includes('refurbish') || lower.includes('rakit') || lower.includes('upgrade')) {
    return 'Refurbish Laptop';
  }
  const exact = PROJECT_TYPES.find((t) => t.toLowerCase() === lower);
  return exact || 'Project Utama';
};

const normalizeStatus = (val) => {
  const lower = String(val || '').toLowerCase();
  if (lower.includes('rencana') || lower.includes('plan')) return 'Rencana';
  if (lower.includes('mengerjakan') || lower.includes('kerja')) return 'Mengerjakan';
  if (lower.includes('alat') || lower.includes('tunggu')) return 'Menunggu Alat';
  if (lower.includes('review') || lower.includes('tes')) return 'Review / Tes';
  if (lower.includes('tunda') || lower.includes('hold')) return 'Ditunda';
  if (lower.includes('selesai') || lower.includes('done')) return 'Selesai';
  const exact = PROJECT_STATUSES.find((s) => s.toLowerCase() === lower);
  return exact || 'Mengerjakan';
};

const normalizeDate = (val) => {
  if (!val) return '';
  const match = String(val).match(/^\d{4}-\d{2}-\d{2}$/);
  return match ? match[0] : '';
};

/**
 * Mengubah perintah teks / suara menjadi struktur Project + Klien + Deadline + Alat + Checklist
 */
export const parseProjectWithGemini = async (userText, assets = [], options = {}) => {
  if (!userText || !userText.trim()) {
    throw new Error('Teks atau ucapan project tidak boleh kosong.');
  }

  const todayStr = getTodayWitaDate();
  const assetContext = (assets || [])
    .slice(0, 120)
    .map(
      (a) =>
        `- id: ${a.id}, nama: "${a.nama_barang}", stok: ${a.qty || 0}, modal: ${Number(a.harga_modal) || 0}`
    )
    .join('\n');

  const prompt = `Kamu adalah asisten manajemen project toko & lab servis laptop (Firefly Laptop Store & Reality Lab).
Tanggal hari ini (WITA): ${todayStr}.
Ubah teks/ucapan user menjadi JSON murni untuk membuat project baru beserta kebutuhan alat dan checklist langkah kerjanya.

ATURAN:
1. "title": Judul project yang singkat, jelas, dan rapi (Bahasa Indonesia).
2. "type": Pilih TEPAT SATU dari: "Project Utama", "Servis Klien", "Refurbish Laptop".
3. "status": Pilih TEPAT SATU dari: "Rencana", "Mengerjakan", "Menunggu Alat", "Review / Tes", "Ditunda", "Selesai" (default "Mengerjakan" jika tidak disebut).
4. "clientName": Nama klien / pemberi job jika disebut (misal "Pak Udy", "Budi"), atau "" jika tidak disebut.
5. "dueDate": Format "YYYY-MM-DD" jika user menyebut deadline/target selesai (misal "besok", "lusa", "tanggal 5"), atau null jika tidak disebut.
6. "notes": Catatan singkat tujuan atau keluhan (boleh kosong "" jika tidak ada).
7. "tools": Array daftar alat/komponen yang dibutuhkan (jika disebut atau relevan). Tiap item:
   - "assetId": number atau null. Cocokkan dengan DAFTAR GUDANG ASET di bawah jika ada barang yang mirip/sesuai, jika tidak ada isi null.
   - "name": string nama alat/komponen.
   - "qtyNeeded": integer >= 1.
   - "estCost": number estimasi harga satuan (ambil dari modal aset jika cocok, atau angka yang disebut user, atau 0).
8. "tasks": Array string langkah kerja yang spesifik dan urut (jika user menyebut langkah-langkah atau bisa dipecah dari tugasnya).

DAFTAR GUDANG ASET TERSEDIA:
${assetContext || '(Gudang aset kosong)'}

TEKS USER:
"${userText.trim()}"

Balas HANYA JSON murni dengan format:
{
  "title": "...",
  "type": "Project Utama",
  "status": "Mengerjakan",
  "clientName": "",
  "dueDate": null,
  "notes": "...",
  "tools": [
    { "assetId": null, "name": "...", "qtyNeeded": 1, "estCost": 0 }
  ],
  "tasks": ["...", "..."]
}`;

  const { text: textResponse, provider } = await callGeminiWithRotation(
    prompt,
    35000,
    null,
    options
  );

  let jsonStr = textResponse;
  const blockMatch = textResponse.match(/```json\s*([\s\S]*?)\s*```/i);
  if (blockMatch) {
    jsonStr = blockMatch[1];
  } else {
    const objMatch = textResponse.match(/\{[\s\S]*\}/);
    if (objMatch) jsonStr = objMatch[0];
  }

  const parsed = JSON.parse(jsonStr.trim());

  const tools = Array.isArray(parsed.tools)
    ? parsed.tools
        .filter((t) => t && String(t.name || '').trim())
        .map((t) => {
          const matchedAsset =
            (t.assetId && assets.find((a) => String(a.id) === String(t.assetId))) ||
            assets.find(
              (a) =>
                String(a.nama_barang || '').toLowerCase() ===
                String(t.name || '').trim().toLowerCase()
            );
          return {
            assetId: matchedAsset ? matchedAsset.id : null,
            name: matchedAsset ? matchedAsset.nama_barang : String(t.name).trim(),
            qtyNeeded: Math.max(1, Number(t.qtyNeeded) || 1),
            estCost:
              Number(t.estCost) || (matchedAsset ? Number(matchedAsset.harga_modal) || 0 : 0),
          };
        })
    : [];

  const tasks = Array.isArray(parsed.tasks)
    ? parsed.tasks.map((t) => String(t || '').trim()).filter(Boolean)
    : [];

  return {
    title: String(parsed.title || userText.trim().slice(0, 60)).trim(),
    type: normalizeType(parsed.type),
    status: normalizeStatus(parsed.status),
    clientName: String(parsed.clientName || '').trim(),
    dueDate: normalizeDate(parsed.dueDate),
    notes: String(parsed.notes || '').trim(),
    tools,
    tasks,
    provider,
  };
};
