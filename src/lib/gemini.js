// src/lib/gemini.js
// Service Integrasi Google Gemini AI & Voice-to-Text (Web Speech API)
import { FINANCE_SUBCATEGORIES, getSubcategoriesFor } from './financeCategories';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

/**
 * Mengumpulkan seluruh token Gemini dari .env (mendukung banyak token gratis untuk rotasi):
 * - VITE_GEMINI_API_KEYS (dipisah koma)
 * - VITE_GEMINI_API_KEY, VITE_GEMINI_API_KEY_2 .. VITE_GEMINI_API_KEY_10
 */
export const getGeminiApiKeys = () => {
  const keys = [];
  const multi = import.meta.env.VITE_GEMINI_API_KEYS || '';
  if (multi) {
    multi
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean)
      .forEach((k) => keys.push(k));
  }

  const numbered = [
    GEMINI_API_KEY,
    import.meta.env.VITE_GEMINI_API_KEY_1,
    import.meta.env.VITE_GEMINI_API_KEY_2,
    import.meta.env.VITE_GEMINI_API_KEY_3,
    import.meta.env.VITE_GEMINI_API_KEY_4,
    import.meta.env.VITE_GEMINI_API_KEY_5,
    import.meta.env.VITE_GEMINI_API_KEY_6,
    import.meta.env.VITE_GEMINI_API_KEY_7,
    import.meta.env.VITE_GEMINI_API_KEY_8,
    import.meta.env.VITE_GEMINI_API_KEY_9,
    import.meta.env.VITE_GEMINI_API_KEY_10,
  ];

  numbered
    .map((k) => (k || '').trim())
    .filter(Boolean)
    .forEach((k) => {
      if (!keys.includes(k)) keys.push(k);
    });

  return keys;
};

let currentKeyCursor = 0;

export const callGeminiWithRotation = async (
  promptText,
  timeoutMs = 35000,
  imageData = null,
  options = {}
) => {
  const { onProgress, allowPaidFallback = false, usePaidOnly = false } = options;
  const emit = (payload) => {
    if (typeof onProgress === 'function') {
      onProgress({ time: new Date().toLocaleTimeString('id-ID'), ...payload });
    }
  };

  const apiKeys = getGeminiApiKeys();
  const models = [
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-3.5-flash',
    'gemini-flash-latest',
  ];
  const parts = [{ text: promptText }];
  if (imageData?.base64) {
    parts.push({
      inline_data: {
        mime_type: imageData.mimeType || 'image/jpeg',
        data: imageData.base64,
      },
    });
  }
  const requestBody = {
    contents: [{ parts }],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  };

  let lastError = null;

  if (!usePaidOnly) {
    for (let offset = 0; offset < apiKeys.length; offset += 1) {
      const keyIdx = (currentKeyCursor + offset) % apiKeys.length;
      const apiKey = apiKeys[keyIdx];
      const accountNumber = keyIdx + 1;
      const accountLabel = `Akun #${accountNumber} (${apiKeys.length} akun gratis)`;

      if (offset > 0) {
        emit({
          status: 'switching',
          accountNumber,
          model: '-',
          message: `Beralih ke ${accountLabel}...`,
        });
      }

      for (const model of models) {
        try {
          emit({
            status: 'trying',
            accountNumber,
            model,
            message: `Mencoba ${accountLabel} • Model: ${model}`,
          });

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(requestBody),
              signal: controller.signal,
            }
          );
          clearTimeout(timeoutId);

          const data = await response.json();
          if (data.error) {
            const errMsg = data.error.message || `HTTP ${response.status}`;
            lastError = new Error(errMsg);
            emit({
              status: 'failed',
              accountNumber,
              model,
              message: `Gagal di ${accountLabel} (${model}): ${errMsg}`,
            });

            if (
              response.status === 429 ||
              response.status === 403 ||
              /quota|rate|limit|key/i.test(errMsg)
            ) {
              break;
            }
            continue;
          }

          const textResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!textResponse) {
            lastError = new Error('Respon Gemini kosong.');
            emit({
              status: 'failed',
              accountNumber,
              model,
              message: `Respon kosong di ${accountLabel} (${model}).`,
            });
            continue;
          }

          currentKeyCursor = (keyIdx + 1) % apiKeys.length;
          emit({
            status: 'success',
            accountNumber,
            model,
            message: `Berhasil menggunakan ${accountLabel} (${model}).`,
          });
          return { text: textResponse, provider: `Akun #${accountNumber} • ${model}` };
        } catch (err) {
          lastError = err;
          emit({
            status: 'failed',
            accountNumber,
            model,
            message: `Error di ${accountLabel} (${model}): ${err.message}`,
          });
        }
      }
    }

    if (!allowPaidFallback) {
      const exhaustErr = new Error(
        `Semua ${apiKeys.length} akun gratis Gemini gagal atau mencapai batas kuota.`
      );
      exhaustErr.code = 'ALL_FREE_FAILED';
      exhaustErr.cause = lastError;
      throw exhaustErr;
    }
  }

  // OPSI TERAKHIR (Berbayar): Hanya dijalankan jika diizinkan eksplisit oleh user
  const relayKey = (import.meta.env.VITE_RELAYROUTER_API_KEY || '').trim();
  const relayBase = (import.meta.env.VITE_RELAYROUTER_BASE_URL || 'https://api.relayrouter.ai').replace(/\/+$/, '');
  const relayModel = (import.meta.env.VITE_RELAYROUTER_MODEL || 'claude-opus-4-7').trim();

  if (relayKey) {
    try {
      emit({
        status: 'trying',
        accountNumber: 'Berbayar',
        model: relayModel,
        message: `Menggunakan akun berbayar RelayRouter • Model: ${relayModel}`,
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const relayContent = [];
      if (imageData?.base64) {
        relayContent.push({
          type: 'image',
          source: {
            type: 'base64',
            media_type: imageData.mimeType || 'image/jpeg',
            data: imageData.base64,
          },
        });
      }
      relayContent.push({ type: 'text', text: promptText });

      const response = await fetch(`${relayBase}/v1/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': relayKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: relayModel,
          max_tokens: 1024,
          messages: [{ role: 'user', content: relayContent }],
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = await response.json();
      const text = data?.content?.[0]?.text;
      if (text) {
        emit({
          status: 'success',
          accountNumber: 'Berbayar',
          model: relayModel,
          message: `Berhasil menggunakan RelayRouter (${relayModel}).`,
        });
        return { text, provider: `RelayRouter (Berbayar) • ${relayModel}` };
      }
      if (data?.error?.message) {
        lastError = new Error(data.error.message);
      }
    } catch (err) {
      lastError = err;
      emit({
        status: 'failed',
        accountNumber: 'Berbayar',
        model: relayModel,
        message: `Gagal di RelayRouter (${relayModel}): ${err.message}`,
      });
    }
  }

  throw lastError || new Error('Gagal menghubungi Gemini AI maupun RelayRouter.');
};

/**
 * Speech Recognition Wrapper (Web Speech API Native)
 * Mode Continuous (seperti Gboard / Google Keyboard):
 * - Tidak cepat menutup saat jeda bicara
 * - Otomatis mengumpulkan kalimat panjang & multi-item
 * - Mendukung Bahasa Indonesia (id-ID)
 */
/**
 * Membersihkan frasa berulang bersebelahan yang sering terjadi akibat bug Web Speech API di Android
 * Contoh: "tambahkan aset tambahkan aset" -> "tambahkan aset"
 */
export const cleanDuplicatePhrases = (text) => {
  if (!text) return '';
  const words = text.trim().split(/\s+/);
  if (words.length <= 1) return text.trim();

  // Cek frasa berulang bersebelahan (window 1 hingga words.length / 2)
  const maxPhraseLen = Math.floor(words.length / 2);
  let cleanedWords = [...words];

  for (let n = maxPhraseLen; n >= 1; n--) {
    let i = 0;
    while (i + 2 * n <= cleanedWords.length) {
      const phrase1 = cleanedWords.slice(i, i + n).map(w => w.toLowerCase()).join(' ');
      const phrase2 = cleanedWords.slice(i + n, i + 2 * n).map(w => w.toLowerCase()).join(' ');

      if (phrase1 === phrase2) {
        cleanedWords.splice(i + n, n);
      } else {
        i++;
      }
    }
  }

  return cleanedWords.join(' ');
};

/**
 * Menggabungkan transkrip eksisting dengan potongan kata baru secara aman
 * Mencegah akumulasi ganda atau pengulangan dari event mobile/Android
 */
export const mergeTranscript = (existing, newPiece) => {
  const existingTrim = (existing || '').trim();
  const pieceTrim = (newPiece || '').trim();

  if (!existingTrim) return cleanDuplicatePhrases(pieceTrim);
  if (!pieceTrim) return cleanDuplicatePhrases(existingTrim);

  // Jika kata baru identik dengan eksisting (duplikat penuh)
  if (existingTrim.toLowerCase() === pieceTrim.toLowerCase()) {
    return existingTrim;
  }

  // Jika potongan baru adalah versi akumulatif dari kalimat sebelumnya (ciri khas Android Chrome)
  // Contoh: existing = "tambahkan", piece = "tambahkan aset"
  if (pieceTrim.toLowerCase().startsWith(existingTrim.toLowerCase())) {
    return cleanDuplicatePhrases(pieceTrim);
  }

  // Jika teks eksisting sudah mengandung atau berakhiran dengan potongan baru
  // Contoh: existing = "tambahkan aset", piece = "aset" atau "tambahkan aset"
  if (existingTrim.toLowerCase().endsWith(pieceTrim.toLowerCase())) {
    return existingTrim;
  }

  // Cek overlap kata di ujung
  const existingWords = existingTrim.split(/\s+/);
  const pieceWords = pieceTrim.split(/\s+/);
  const maxOverlap = Math.min(existingWords.length, pieceWords.length);

  for (let overlap = maxOverlap; overlap > 0; overlap--) {
    const endSlice = existingWords.slice(-overlap).map(w => w.toLowerCase()).join(' ');
    const startSlice = pieceWords.slice(0, overlap).map(w => w.toLowerCase()).join(' ');
    if (endSlice === startSlice) {
      const merged = existingWords.concat(pieceWords.slice(overlap)).join(' ');
      return cleanDuplicatePhrases(merged);
    }
  }

  const combined = existingTrim + ' ' + pieceTrim;
  return cleanDuplicatePhrases(combined);
};

/**
 * Speech Recognition Wrapper (Web Speech API Native)
 * Mode Continuous Cerdas (Kompatibel Desktop Windows & Android Mobile):
 * - Mengatasi Chromium Android Bug (suara berulang ganda "tambahkan aset tambahkan aset")
 * - Menggunakan single-turn + auto-resume di Android, continuous di Windows/Desktop
 * - Filter deduplikasi kata & frasa ganda secara otomatis
 * - Mendukung Bahasa Indonesia (id-ID)
 */
export const initSpeechRecognition = ({ onResult, onStatusChange, onError }) => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.warn('⚠️ [Voice VTT] Web Speech API tidak didukung di browser ini.');
    if (onError) onError('Browser tidak mendukung Speech Recognition. Gunakan Google Chrome atau Edge.');
    return null;
  }

  // Deteksi platform Android untuk mitigasi bug Web Speech API Android Chrome
  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

  const recognition = new SpeechRecognition();
  recognition.lang = 'id-ID';
  // Pada Android Chrome, continuous=true memicu engine Google mengirimkan hasil berulang ganda.
  // Gunakan continuous=false di Android (auto-resume di onend tetap menjaga mic aktif tanpa bug).
  recognition.continuous = !isAndroid;
  recognition.interimResults = true;

  let isExplicitlyStopped = true;
  let finalTranscript = '';
  let lastProcessedFinal = '';

  recognition.onstart = () => {
    console.log(`🎙️ [Voice VTT] Mikrofon aktif (${isAndroid ? 'Android Mode + Anti-Duplicate' : 'Desktop Continuous Dictation'})...`);
    if (onStatusChange) onStatusChange('LISTENING');
  };

  recognition.onresult = (event) => {
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      const piece = result[0]?.transcript?.trim();
      if (!piece) continue;

      if (result.isFinal) {
        // Abaikan jika Android memicu event final ganda dengan isi persis sama
        if (piece.toLowerCase() === lastProcessedFinal.toLowerCase()) {
          continue;
        }
        lastProcessedFinal = piece;
        finalTranscript = mergeTranscript(finalTranscript, piece);
      } else {
        interimTranscript = piece;
      }
    }

    let currentCombined = '';
    if (interimTranscript) {
      currentCombined = mergeTranscript(finalTranscript, interimTranscript);
    } else {
      currentCombined = finalTranscript;
    }

    currentCombined = cleanDuplicatePhrases(currentCombined);
    console.log('📝 [Voice VTT] Transkrip aktif:', currentCombined);
    if (onResult) onResult(currentCombined);
  };

  recognition.onerror = (event) => {
    // Abaikan error "no-speech" agar tidak mematikan mic jika teknisi sedang membaca part/jeda bicara
    if (event.error === 'no-speech') {
      console.log('⏳ [Voice VTT] Menunggu ucapan teknisi (hening sejenak)...');
      return;
    }
    console.warn('⚠️ [Voice VTT] Event status:', event.error);
    if (event.error === 'not-allowed') {
      isExplicitlyStopped = true;
      if (onStatusChange) onStatusChange('ERROR');
      if (onError) onError('Akses mikrofon ditolak oleh browser.');
    }
  };

  recognition.onend = () => {
    // Jika tidak dihentikan sengaja oleh user, auto-resume agar mic tetap menyala seperti Google Keyboard
    if (!isExplicitlyStopped) {
      console.log('🔄 [Voice VTT] Mempertahankan mikrofon tetap aktif...');
      try {
        recognition.start();
      } catch (err) {
        console.warn('⚠️ [Voice VTT] Gagal auto-restart:', err.message);
        if (onStatusChange) onStatusChange('IDLE');
      }
    } else {
      console.log('⏹️ [Voice VTT] Sesi mikrofon dihentikan oleh pengguna.');
      if (onStatusChange) onStatusChange('IDLE');
    }
  };

  return {
    start: (initialText = '') => {
      isExplicitlyStopped = false;
      finalTranscript = (initialText || '').trim();
      lastProcessedFinal = '';
      try {
        recognition.start();
      } catch (err) {
        console.warn('Recognition start warning:', err.message);
      }
    },
    stop: () => {
      isExplicitlyStopped = true;
      try {
        recognition.stop();
      } catch (err) { /* ignore */ }
    },
    reset: () => {
      finalTranscript = '';
      lastProcessedFinal = '';
    }
  };
};

/**
 * Menganalisis ucapan teknisi / teks input (Mendukung Batch Multi-Item Sekaligus)
 * Menghasilkan data aset terstruktur, estimasi harga modal pasaran ID, target jual ~25%, dan spesifikasi lengkap
 */
export const computeMissingAssetFields = (item = {}) => {
  const missing = [];
  if (!item.nama_barang || !String(item.nama_barang).trim()) {
    missing.push({
      field: 'nama_barang',
      question: 'Apa nama barang / aset ini?',
      type: 'text',
    });
  }
  if (!item.kategori_barang || !String(item.kategori_barang).trim()) {
    missing.push({
      field: 'kategori_barang',
      question: 'Masuk ke kategori barang apa?',
      type: 'kategori_barang',
    });
  }
  if (!item.harga_modal || Number(item.harga_modal) <= 0) {
    missing.push({
      field: 'harga_modal',
      question: 'Berapa harga modal per unit (Rp)?',
      type: 'number',
    });
  }
  if (Number(item.kategori_layer) === 1 && (!item.harga_jual_target || Number(item.harga_jual_target) <= 0)) {
    missing.push({
      field: 'harga_jual_target',
      question: 'Berapa target harga jual laptop ini (Rp)?',
      type: 'number',
    });
  }
  const loc = String(item.lokasi_penyimpanan || '').trim();
  const isOnlyLevel1 = /^(RK[1-3]|MJ[1-3])$/i.test(loc);
  if (!loc) {
    missing.push({
      field: 'lokasi_penyimpanan',
      question: 'Disimpan di mana? (Pilih Rak/Meja, Wadah/Box, dan Cup jika ada)',
      type: 'lokasi',
    });
  } else if (isOnlyLevel1 && !item._locationConfirmed) {
    missing.push({
      field: 'lokasi_penyimpanan',
      question: `Lokasi "${loc}" belum lengkap: pakai Box/Wadah nomor berapa & apakah ada Cup kecil? (Atau klik Langsung di ${loc})`,
      type: 'lokasi',
      prefillRak: loc.toUpperCase(),
    });
  }
  return missing;
};

const buildAssetRulesPrompt = (todayStr) => `
Kamu adalah Sistem Intelijen Inventaris untuk Firefly Laptop Store & Reality Lab.
Hari ini tanggal: ${todayStr} (format YYYY-MM-DD).
Tugasmu adalah menganalisis input teknisi (teks/suara atau foto barang/nota) untuk registrasi aset yang sudah ada (sumber_perolehan: "input_awal").
Teknisi dapat menyebutkan SATU BARANG atau BEBERAPA BARANG SEKALIGUS (Multi-Item Batch).

PANDUAN EKSTRAKSI BATCH & INTELIJEN:
1. DETEKSI MULTI-ITEM:
   - Jika menyebut lebih dari 1 barang (dipisahkan "dan", koma, baris baru, atau daftar item di nota), pisahkan menjadi objek terpisah di array 'items'.
2. PEMBERSIHAN NAMA BARANG:
   - Bersihkan kata awalan ("TAMBAHKAN", "INPUT", "BELI", dll). Ambil nama barang resmi dan lengkap beserta varian/daya.
3. HARGA MODAL & TARGET JUAL (+25% & REFERENSI E-COMMERCE):
   - Jika harga modal disebutkan, pakai angka integer tersebut (harga satuan). Jika tidak disebutkan, cari estimasi harga modal pasaran wajar di e-commerce Indonesia (Tokopedia/Shopee) sesuai barang tersebut.
   - Untuk 'harga_jual_target' (khusus Layer 1 & 2): jika tidak disebutkan oleh pengguna, hitung otomatis = harga_modal * 1.25 (margin +25%, bulatkan ke kelipatan Rp 1.000 terdekat) dan set "ai_harga_jual_suggested": true. Jika harga jual sudah disebutkan pengguna, set "ai_harga_jual_suggested": false.
4. KATEGORI, LAYER & SATUAN:
   - 'kategori_layer': 1 = Laptop Dagangan, 2 = Komponen / Sparepart / Bahan Servis / Charger / Enclosure / Aksesoris, 3 = Alat Kerja / Tools.
   - 'kategori_barang': contoh "Laptop Second", "Charger & Adaptor", "Sparepart", "Enclosure & Casing", "Bahan Servis", "Sensor", "Modul", "Alat Kerja", "Suku Cadang".
   - 'satuan': "pcs" | "unit" | "set" | "ml" | "gram" | "meter" | "roll" (default "pcs", atau "unit" untuk laptop).
5. LOKASI PENYIMPANAN 3 TINGKAT (DILARANG MENGARANG!):
   - Sistem penyimpanan Reality Lab memiliki 3 tingkat:
     1) Rak / Meja: RK1 (Rak Kaca 1), RK2 (Rak Kaca 2), RK3 (Rak Gudang), MJ1-MJ3 (Meja).
     2) Wadah Induk + Nomor: BX1..BX30 (Donat), TB1..TB5 (Toolbox), TW1.. (Box 500ml).
     3) Cup Kecil + Nomor: CA1.., CB1.. (opsional).
   - ATURAN KETAT: JANGAN PERNAH mengarang nomor box/wadah atau cup jika tidak disebutkan oleh pengguna!
     * Jika pengguna hanya menyebut "rak kaca 1" / "rak 1" tanpa menyebut box/cup, isi "lokasi_penyimpanan": "RK1" (hanya kode raknya saja) agar sistem menanyakan box/cup-nya.
     * Jika pengguna sama sekali tidak menyebut lokasi, isi "lokasi_penyimpanan": "".
     * Hanya isi format lengkap (mis. "RK1-BX2-CA1") jika pengguna benar-benar menyebutkannya.
6. ATURAN CHECK CONSTRAINT SUPABASE & JSON VALID:
   - 'kondisi': 'Bagus' | 'Rusak' | 'Butuh Servis' | 'Suku Cadang' (Default: 'Bagus').
   - 'status_barang': 'Tersedia' | 'Servis' | 'Digunakan' | 'Habis' (Default: 'Tersedia').
   - 'qty': integer >= 1.
   - 'tanggal_masuk': YYYY-MM-DD (default ${todayStr}).
   - 'sumber_perolehan': "input_awal".
   - JANGAN menulis tanda kutip ganda (") di dalam teks nilai (contoh: tulis "2.5 inch", JANGAN tulis "2.5\"").
7. SPESIFIKASI TEKNIS PROAKTIF:
   - Secara proaktif lengkapi objek 'spesifikasi' berdasarkan pengetahuan teknis barang (brand, ukuran, antarmuka, part_number, daya, kompatibilitas, warna, material, dll.) meskipun pengguna tidak menyebutkannya lengkap, lalu set "ai_spek_suggested": true.
8. KODE UNIT:
   - Jangan isi kode_unit berdasarkan lokasi; biarkan "" (kosong) agar sistem menghasilkan kode unik anti-bentrok.

KEMBALIKAN HANYA OBJEK JSON MURNI TANPA BACKTICK MARKDOWN:
{
  "total_items": 1,
  "items": [
    {
      "nama_barang": "Adaptor Acer 65W ADP-65JH BB",
      "kategori_layer": 2,
      "kategori_barang": "Charger & Adaptor",
      "kondisi": "Bagus",
      "status_barang": "Tersedia",
      "qty": 1,
      "satuan": "pcs",
      "harga_modal": 95000,
      "harga_jual_target": 120000,
      "lokasi_penyimpanan": "RK2-BX1",
      "kode_unit": "SN-ACR-65W",
      "tanggal_masuk": "${todayStr}",
      "sumber_perolehan": "input_awal",
      "spesifikasi": {
        "brand": "Acer",
        "part_number": "ADP-65JH BB",
        "daya": "65W"
      },
      "catatan_teknis": "Ringkasan teknis singkat"
    }
  ]
}
`;

const safeParseAIJson = (textResponse = '') => {
  let jsonStr = String(textResponse || '');
  const jsonBlockMatch = jsonStr.match(/```json\s*([\s\S]*?)\s*```/i);
  if (jsonBlockMatch) {
    jsonStr = jsonBlockMatch[1];
  } else {
    const objectMatch = jsonStr.match(/\{[\s\S]*\}/);
    const arrayMatch = jsonStr.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (objectMatch) jsonStr = objectMatch[0];
    else if (arrayMatch) jsonStr = arrayMatch[0];
  }

  const cleaned = jsonStr.trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    // Perbaiki koma berlebih sebelum } atau ] serta newline mentah di dalam string
    const repaired = cleaned
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/\r?\n/g, ' ');
    return JSON.parse(repaired);
  }
};

const normalizeAssetAIResponse = (textResponse, provider) => {
  const parsed = safeParseAIJson(textResponse);
  let rawItems = [];
  if (Array.isArray(parsed)) rawItems = parsed;
  else if (Array.isArray(parsed.items)) rawItems = parsed.items;
  else if (parsed.nama_barang) rawItems = [parsed];

  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date());
  const items = rawItems.map((it) => {
    const modal = Number(it.harga_modal) || 0;
    const rawTarget = Number(it.harga_jual_target) || 0;
    const layer = Number(it.kategori_layer) || 2;
    const autoTarget =
      rawTarget > 0
        ? rawTarget
        : modal > 0 && (layer === 1 || layer === 2)
          ? Math.round((modal * 1.25) / 1000) * 1000
          : 0;

    const normalized = {
      nama_barang: it.nama_barang || '',
      foto_url: it.foto_url || null,
      kategori_layer: layer,
      kategori_barang: it.kategori_barang || '',
      kondisi: it.kondisi || 'Bagus',
      status_barang: it.status_barang || 'Tersedia',
      qty: Math.max(1, Number(it.qty) || 1),
      satuan: it.satuan || (layer === 1 ? 'unit' : 'pcs'),
      harga_modal: modal,
      harga_jual_target: autoTarget,
      lokasi_penyimpanan: it.lokasi_penyimpanan || '',
      kode_unit: it.kode_unit || '',
      tanggal_masuk: it.tanggal_masuk || todayStr,
      sumber_perolehan: it.sumber_perolehan || 'input_awal',
      min_stok: Number(it.min_stok) || 0,
      spesifikasi: it.spesifikasi || {},
      catatan_teknis: it.catatan_teknis || '',
      _aiHargaJualSuggested:
        Boolean(it.ai_harga_jual_suggested) || (rawTarget <= 0 && autoTarget > 0),
      _aiSpekSuggested:
        Boolean(it.ai_spek_suggested) ||
        (it.spesifikasi && Object.keys(it.spesifikasi).length > 0),
    };
    return {
      ...normalized,
      missingFields: computeMissingAssetFields(normalized),
    };
  });

  return {
    total_items: items.length,
    items,
    provider,
    ...(items[0] || {}),
  };
};

export const parseAssetWithGemini = async (inputPrompt, options = {}) => {
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date());
  const prompt = `${buildAssetRulesPrompt(todayStr)}\n\nInput Teknisi:\n"${inputPrompt}"`;
  const lineCount = (inputPrompt.match(/\n/g) || []).length + 1;
  const timeoutMs = Math.min(Math.max(35000, lineCount * 2500), 90000);

  const { text, provider } = await callGeminiWithRotation(prompt, timeoutMs, null, options);
  return normalizeAssetAIResponse(text, provider);
};

export const parseAssetReceiptWithGemini = async (imageData, inputPrompt = '', options = {}) => {
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date());
  const prompt = `${buildAssetRulesPrompt(todayStr)}
Analisa gambar barang atau nota pembelian berikut ini dan ekstrak menjadi item aset terstruktur.
${inputPrompt ? `Catatan tambahan teknisi: "${inputPrompt}"` : ''}`;

  const { text, provider } = await callGeminiWithRotation(prompt, 45000, imageData, options);
  return normalizeAssetAIResponse(text, provider);
};

/**
 * Parser Perintah Suara / Teks Catatan Keuangan dengan Gemini AI (Multi-Token Rotation)
 * Mengembalikan objek transaksi siap pakai untuk TransactionModal
 */
const buildFinanceRulesPrompt = (todayStr, walletContext) => `
Anda adalah Asisten Pembukuan Keuangan Cerdas untuk Firefly Laptop Store & Pribadi.
Hari ini tanggal: ${todayStr} (format YYYY-MM-DD).

Daftar Dompet yang tersedia:
${walletContext || '- (Belum ada dompet)'}

ATURAN SMART GROUPING (WAJIB DIIKUTI):
- Jika terdapat beberapa item dengan KATEGORI / SUB-KATEGORI berbeda, KEJADIAN terpisah, atau DOMPET berbeda (contoh: "cukur 20.000 dan air mineral 5.000"), PISAHKAN menjadi beberapa objek di dalam array "items".
- Jika seluruh item berasal dari 1 struk / 1 toko dengan KATEGORI dan DOMPET yang SAMA (contoh: Indomaret beli mi instan, roti, air mineral semuanya Makanan Pokok pakai Cash), GABUNGKAN menjadi 1 objek transaksi dengan "keterangan" merangkum nama toko & item utama, dan "jumlah" adalah total akhirnya.
- Jika dalam 1 struk tercampur barang TOKO dan belanja PRIBADI, kelompokkan menjadi 1 objek Toko dan 1 objek Pribadi.

ATURAN PEMETAAN FIELD PER ITEM:
1. "tanggal": format YYYY-MM-DD. ("hari ini" -> "${todayStr}", "kemarin" -> kurangi 1 hari, default "${todayStr}").
2. "tipe_transaksi": "toko" atau "pribadi".
3. "kategori":
   - Jika "toko": "pemasukan penjualan" | "pemasukan jasa" | "pembelian aset" | "pengeluaran operasional".
   - Jika "pribadi": "Pemasukan" | "Pengeluaran" | "transfer".
4. "sub_kategori":
   - Jika "pribadi" & "Pemasukan": pilih satu dari ${JSON.stringify(FINANCE_SUBCATEGORIES.pribadi.Pemasukan)}.
   - Jika "pribadi" & "Pengeluaran": pilih satu dari ${JSON.stringify(FINANCE_SUBCATEGORIES.pribadi.Pengeluaran)}.
     (Panduan: makan siap saji/lauk harian -> "Makanan Pokok"; belanja stok sembako seperti beras/minyak goreng/gas/galon/bumbu -> "Bahan Dapur & Sembako"; uang saku/harian keluarga -> "Tanggungan & Keluarga"; transfer bulanan orang tua/cicilan/SPP/iuran -> "Tanggungan Bulanan & Cicilan").
   - Jika "toko" & "pemasukan penjualan": pilih satu dari ${JSON.stringify(FINANCE_SUBCATEGORIES.toko['pemasukan penjualan'])}.
   - Jika "toko" & "pemasukan jasa": pilih satu dari ${JSON.stringify(FINANCE_SUBCATEGORIES.toko['pemasukan jasa'])}.
   - Jika "toko" & "pembelian aset": pilih satu dari ${JSON.stringify(FINANCE_SUBCATEGORIES.toko['pembelian aset'])}.
   - Jika "toko" & "pengeluaran operasional": pilih satu dari ${JSON.stringify(FINANCE_SUBCATEGORIES.toko['pengeluaran operasional'])}.
   - Jika "transfer": "".
5. "keterangan": deskripsi ringkas & jelas (nama produk/kegiatan, tanpa harga).
6. "jumlah": angka integer rupiah (contoh "Rp5.000" -> 5000, "20rb" -> 20000).
7. "harga_beli": angka integer modal jika penjualan (default 0).
8. "fee_transfer": angka integer biaya admin jika ada (default 0).
9. "dari_wallet_id" & "ke_wallet_id":
   - Cocokkan nama dompet dari daftar di atas. Jika tidak disebut/tidak jelas, kosongkan "".
   - Pengeluaran: isi "dari_wallet_id", kosongkan "ke_wallet_id".
   - Pemasukan: isi "ke_wallet_id", kosongkan "dari_wallet_id".
   - Transfer: isi keduanya.

KEMBALIKAN HANYA OBJEK JSON MURNI TANPA BACKTICK MARKDOWN:
{
  "items": [
    {
      "tanggal": "${todayStr}",
      "tipe_transaksi": "pribadi",
      "kategori": "Pengeluaran",
      "sub_kategori": "Kebutuhan Sekunder",
      "keterangan": "Cukur rambut",
      "jumlah": 20000,
      "harga_beli": 0,
      "fee_transfer": 0,
      "dari_wallet_id": "",
      "ke_wallet_id": ""
    }
  ]
}
`;

const getTodayWitaDate = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date());

export const parseFinanceCommandWithGemini = async (
  inputPrompt,
  wallets = [],
  options = {}
) => {
  if (!inputPrompt || !inputPrompt.trim()) {
    throw new Error('Perintah atau ucapan catatan keuangan tidak boleh kosong.');
  }

  const todayStr = getTodayWitaDate();
  const walletContext = (wallets || [])
    .map((w) => `- id: "${w.id}", nama: "${w.name}"`)
    .join('\n');

  const prompt = `${buildFinanceRulesPrompt(todayStr, walletContext)}
Perintah Pengguna:
"${inputPrompt}"`;

  const { text: textResponse, provider } = await callGeminiWithRotation(
    prompt,
    35000,
    null,
    options
  );

  let jsonStr = textResponse;
  const jsonBlockMatch = textResponse.match(/```json\s*([\s\S]*?)\s*```/i);
  if (jsonBlockMatch) {
    jsonStr = jsonBlockMatch[1];
  } else {
    const objectMatch = textResponse.match(/\{[\s\S]*\}/);
    if (objectMatch) jsonStr = objectMatch[0];
  }

  const parsed = JSON.parse(jsonStr.trim());
  return normalizeFinanceAIList(parsed, inputPrompt.trim(), wallets, provider, todayStr);
};

const normalizeSingleFinanceItem = (parsed, fallbackDesc, wallets, todayStr) => {
  const tipe = parsed.tipe_transaksi === 'toko' ? 'toko' : 'pribadi';
  const kategori = parsed.kategori || (tipe === 'toko' ? 'pengeluaran operasional' : 'Pengeluaran');
  const asetWallet = (wallets || []).find((w) => (w.name || '').toLowerCase().includes('aset'));

  const result = {
    tanggal: parsed.tanggal || todayStr,
    tipe_transaksi: tipe,
    kategori,
    sub_kategori: parsed.sub_kategori || '',
    keterangan: parsed.keterangan || fallbackDesc,
    jumlah: Number(parsed.jumlah) || 0,
    harga_beli: Number(parsed.harga_beli) || 0,
    fee_transfer: Number(parsed.fee_transfer) || 0,
    dari_wallet_id: parsed.dari_wallet_id || '',
    ke_wallet_id:
      kategori === 'pembelian aset' && asetWallet ? asetWallet.id : parsed.ke_wallet_id || '',
  };

  const isIncome = kategori.toLowerCase().includes('pemasukan') || kategori === 'Pemasukan';
  const isExpense =
    kategori.toLowerCase().includes('pengeluaran') ||
    kategori === 'Pengeluaran' ||
    kategori === 'pembelian aset';
  const isTransfer = kategori === 'transfer';

  const missingFields = [];
  if (!result.jumlah || result.jumlah <= 0) {
    missingFields.push({
      field: 'jumlah',
      question: 'Berapa nominal uangnya?',
      type: 'number',
    });
  }
  if ((isExpense || isTransfer) && !result.dari_wallet_id) {
    missingFields.push({
      field: 'dari_wallet_id',
      question: 'Uangnya keluar dari dompet mana?',
      type: 'wallet',
    });
  }
  if ((isIncome || isTransfer) && !result.ke_wallet_id) {
    missingFields.push({
      field: 'ke_wallet_id',
      question: 'Uangnya masuk / disimpan di dompet mana?',
      type: 'wallet',
    });
  }
  const expectedSubs = getSubcategoriesFor(tipe, kategori);
  if (expectedSubs.length > 0 && !result.sub_kategori) {
    missingFields.push({
      field: 'sub_kategori',
      question: `Pilih sub-kategori untuk ${kategori}:`,
      type: 'sub_kategori',
    });
  }

  return {
    ...result,
    missingFields,
  };
};

const normalizeFinanceAIList = (parsed, fallbackDesc, wallets, provider, todayStr) => {
  const rawList = Array.isArray(parsed?.items)
    ? parsed.items
    : Array.isArray(parsed)
      ? parsed
      : [parsed || {}];

  const items = rawList.map((entry) =>
    normalizeSingleFinanceItem(entry, fallbackDesc, wallets, todayStr)
  );

  return {
    items,
    provider,
    ...(items[0] || {}),
  };
};

/**
 * Scan Foto Nota / Struk Belanja menggunakan Vision AI (setelah dikompres Cloudinary)
 */
export const parseFinanceReceiptWithGemini = async (
  base64Image,
  mimeType = 'image/jpeg',
  wallets = [],
  options = {}
) => {
  if (!base64Image) {
    throw new Error('Gambar nota tidak boleh kosong.');
  }

  const todayStr = getTodayWitaDate();
  const walletContext = (wallets || [])
    .map((w) => `- id: "${w.id}", nama: "${w.name}"`)
    .join('\n');

  const prompt = `${buildFinanceRulesPrompt(todayStr, walletContext)}
Tugas Tambahan: Baca foto nota / struk belanja / bukti transfer terlampir, terapkan ATURAN SMART GROUPING di atas, dan kembalikan JSON murni.`;

  const { text: textResponse, provider } = await callGeminiWithRotation(
    prompt,
    45000,
    {
      base64: base64Image,
      mimeType,
    },
    options
  );

  let jsonStr = textResponse;
  const jsonBlockMatch = textResponse.match(/```json\s*([\s\S]*?)\s*```/i);
  if (jsonBlockMatch) {
    jsonStr = jsonBlockMatch[1];
  } else {
    const objectMatch = textResponse.match(/\{[\s\S]*\}/);
    if (objectMatch) jsonStr = objectMatch[0];
  }

  const parsed = JSON.parse(jsonStr.trim());
  return normalizeFinanceAIList(parsed, 'Transaksi dari foto nota', wallets, provider, todayStr);
};

