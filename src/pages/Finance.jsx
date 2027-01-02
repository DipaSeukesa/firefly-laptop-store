import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';

// Import Komponen
import FinanceHero from '../components/finance/FinanceHero';
import WalletList from '../components/finance/WalletList';
import TransactionTable from '../components/finance/TransactionTable';
import TransactionModal from '../components/finance/TransactionModal';
import TransactionArchive from '../components/finance/TransactionArchive';
import RealityFinance from '../components/finance/RealityFinance';
import FinanceCashflowChart from '../components/finance/FinanceCashflowChart';
import { deleteFromCloudinaryByUrl } from '../lib/cloudinary';
import {
  isAssetPurchase,
  syncFinanceBatchToAssets,
  syncFinanceRecordToAsset,
} from '../lib/financeAssetSync';

const getTodayWitaDate = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date());

const getCurrentWitaYearMonth = () => {
  const [y, m] = getTodayWitaDate().split('-').map(Number);
  return { year: y, month: m - 1 }; // month 0-indexed
};

const getMonthBounds = (year, month) => {
  const mm = String(month + 1).padStart(2, '0');
  const lastDay = new Date(year, month + 1, 0).getDate();
  return {
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
};

const Finance = () => {

  // --- [1] STATE ---
  const [transactions, setTransactions] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [linkedAssetsByFinanceId, setLinkedAssetsByFinanceId] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlderMonths, setHasOlderMonths] = useState(false);
  const [loadedFromMonth, setLoadedFromMonth] = useState(getCurrentWitaYearMonth);
  const [showModal, setShowModal] = useState(false);
  const [showFinanceDetail, setShowFinanceDetail] = useState(false);
  const [showWalletList, setShowWalletList] = useState(false);
  const [showBalances, setShowBalances] = useState(false);
  const [viewMode, setViewMode] = useState('table'); // 'table' atau 'archive'

  const [formData, setFormData] = useState({
    tanggal: getTodayWitaDate(),
    keterangan: '',
    jumlah: '',
    harga_beli: 0,
    fee_transfer: 0,
    tipe_transaksi: 'toko',
    kategori: 'pemasukan penjualan',
    sub_kategori: '',
    dari_wallet_id: '',
    ke_wallet_id: '',
    foto_url: '',
    asset_status: 'Dalam Pengiriman',
  });

  // --- [2] TOUCH SWIPE LOGIC ---
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const minSwipeDistance = 60; // Sensitivitas geseran

  const onTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && viewMode === 'table') {
      setViewMode('archive');
    }
    if (isRightSwipe && viewMode === 'archive') {
      setViewMode('table');
    }
  };

  // --- [3] FETCH DATA (DEFAULT 1 BULAN BERJALAN, MUAT BULAN SEBELUMNYA ON-DEMAND) ---
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (fromMonthOverride = loadedFromMonth) => {
    try {
      setLoading(true);
      const { start } = getMonthBounds(fromMonthOverride.year, fromMonthOverride.month);

      const [{ data: walletData }, { data: financeData }, { data: olderCheck }] =
        await Promise.all([
          supabase.from('wallets').select('*').order('name'),
          supabase
            .from('finances')
            .select('*')
            .gte('tanggal', start)
            .order('tanggal', { ascending: false }),
          supabase.from('finances').select('id').lt('tanggal', start).limit(1),
        ]);

      if (walletData) setWallets(walletData);
      if (financeData) {
        setTransactions(financeData);
        const assetIds = financeData.filter(isAssetPurchase).map((f) => f.id);
        const linkedMap = await fetchLinkedAssetsMap(assetIds);
        setLinkedAssetsByFinanceId(linkedMap);
      }
      setHasOlderMonths((olderCheck || []).length > 0);
    } catch (err) {
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const refreshLinkedAssets = async () => {
    const assetIds = transactions.filter(isAssetPurchase).map((f) => f.id);
    const linkedMap = await fetchLinkedAssetsMap(assetIds);
    setLinkedAssetsByFinanceId(linkedMap);
  };

  const loadPreviousMonth = async () => {
    if (loadingOlder || !hasOlderMonths) return;
    setLoadingOlder(true);
    try {
      const currentStart = getMonthBounds(loadedFromMonth.year, loadedFromMonth.month).start;
      // Cari transaksi paling baru sebelum batas bulan yang sudah dimuat agar tidak melompati bulan kosong
      const { data: latestOlder } = await supabase
        .from('finances')
        .select('tanggal')
        .lt('tanggal', currentStart)
        .order('tanggal', { ascending: false })
        .limit(1);

      if (!latestOlder || latestOlder.length === 0) {
        setHasOlderMonths(false);
        return;
      }

      const [tYear, tMonth] = latestOlder[0].tanggal.split('-').map(Number);
      const targetMonth = { year: tYear, month: tMonth - 1 };
      const { start, end } = getMonthBounds(targetMonth.year, targetMonth.month);

      const [{ data: olderRows }, { data: moreCheck }] = await Promise.all([
        supabase
          .from('finances')
          .select('*')
          .gte('tanggal', start)
          .lte('tanggal', end)
          .order('tanggal', { ascending: false }),
        supabase.from('finances').select('id').lt('tanggal', start).limit(1),
      ]);

      if (olderRows && olderRows.length > 0) {
        setTransactions((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          const uniqueNew = olderRows.filter((item) => !existingIds.has(item.id));
          return [...prev, ...uniqueNew];
        });
      }
      setLoadedFromMonth(targetMonth);
      setHasOlderMonths((moreCheck || []).length > 0);
    } catch (err) {
      console.error('Gagal memuat bulan sebelumnya:', err);
    } finally {
      setLoadingOlder(false);
    }
  };

  // --- [4] AUTOMATION LOGIC ---
  useEffect(() => {
    const asetWallet = wallets.find(w => w.name.toLowerCase().includes('aset'));
    const asetId = asetWallet ? asetWallet.id : '';

    if (formData.tipe_transaksi === 'toko') {
      if (formData.kategori === 'pemasukan penjualan' || formData.kategori === 'pemasukan jasa') {
        setFormData(prev => ({ ...prev, dari_wallet_id: '' }));
      } else if (formData.kategori === 'pembelian aset') {
        setFormData(prev => ({ ...prev, ke_wallet_id: asetId, harga_beli: 0 }));
      } else if (formData.kategori === 'pengeluaran operasional') {
        setFormData(prev => ({ ...prev, ke_wallet_id: '', harga_beli: 0 }));
      }
    } else {
      if (formData.kategori === 'Pemasukan') {
        setFormData(prev => ({ ...prev, dari_wallet_id: '', harga_beli: 0 }));
      } else if (formData.kategori === 'Pengeluaran') {
        setFormData(prev => ({ ...prev, ke_wallet_id: '', harga_beli: 0 }));
      } else if (formData.kategori === 'transfer') {
        setFormData(prev => ({ ...prev, harga_beli: 0 }));
      }
    }
  }, [formData.kategori, formData.tipe_transaksi, wallets]);

  // --- [5] CALCULATIONS ---
  const stats = useMemo(() => {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();

    const monthly = transactions.filter(t => {
      const d = new Date(t.tanggal);
      return d.getMonth() === m && d.getFullYear() === y;
    });

    const tk = wallets.reduce((acc, curr) => acc + Number(curr.balance || 0), 0);
    const ot = monthly.filter(t => t.tipe_transaksi === 'toko' && t.kategori.toLowerCase().includes('pemasukan')).reduce((acc, curr) => acc + Number(curr.jumlah || 0), 0);
    const pt = monthly.filter(t => t.kategori === 'pemasukan penjualan' || t.kategori === 'pemasukan jasa').reduce((acc, curr) => acc + (Number(curr.jumlah || 0) - Number(curr.harga_beli || 0)), 0);
    const pl = monthly.filter(t => t.tipe_transaksi === 'pribadi' && t.kategori.toLowerCase().includes('pemasukan')).reduce((acc, curr) => acc + Number(curr.jumlah || 0), 0);
    const kt = monthly.filter(t => t.tipe_transaksi === 'toko' && t.kategori.toLowerCase().includes('pengeluaran')).reduce((acc, curr) => acc + Number(curr.jumlah || 0) + Number(curr.fee_transfer || 0), 0);
    const kp = monthly.filter(t => t.tipe_transaksi === 'pribadi' && t.kategori.toLowerCase().includes('pengeluaran')).reduce((acc, curr) => acc + Number(curr.jumlah || 0) + Number(curr.fee_transfer || 0), 0);

    return {
      totalKekayaan: tk, omsetToko: ot, profitToko: pt, profitLain: pl, keluarToko: kt, keluarPribadi: kp, totalProfitAll: pt + pl, totalKeluarAll: kt + kp
    };
  }, [transactions, wallets]);

  // --- [6] ACTIONS ---
  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      keterangan: formData.keterangan,
      tipe_transaksi: formData.tipe_transaksi,
      kategori: formData.kategori,
      sub_kategori: formData.sub_kategori || null,
      dari_wallet_id: formData.dari_wallet_id || null,
      ke_wallet_id: formData.ke_wallet_id || null,
      jumlah: Number(formData.jumlah || 0),
      harga_beli: Number(formData.harga_beli || 0),
      fee_transfer: Number(formData.fee_transfer || 0),
      tanggal: formData.tanggal,
      foto_url: formData.foto_url || null
    };

    try {
      const saveRecord = async (dataPayload) => {
        if (formData.id) {
          return supabase.from('finances').update(dataPayload).eq('id', formData.id).select().single();
        }
        return supabase.from('finances').insert([dataPayload]).select().single();
      };

      const { data: savedRecord, error } = await saveRecord(payload);
      if (error) {
        if (/foto_url/i.test(error.message || '')) {
          alert(
            'Kolom "foto_url" belum ada di tabel finances Supabase. Jalankan SQL ini di Supabase SQL Editor:\n\nALTER TABLE public.finances ADD COLUMN IF NOT EXISTS foto_url text;'
          );
          return;
        }
        throw error;
      }

      if (savedRecord) {
        await syncFinanceRecordToAsset(savedRecord, formData.asset_status);
      }

      setShowModal(false);
      resetForm();
      fetchData();
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  const handleSaveBatch = async (itemsArray = []) => {
    if (!Array.isArray(itemsArray) || itemsArray.length === 0) return;
    const payloads = itemsArray.map((item) => ({
      keterangan: item.keterangan,
      tipe_transaksi: item.tipe_transaksi,
      kategori: item.kategori,
      sub_kategori: item.sub_kategori || null,
      dari_wallet_id: item.dari_wallet_id || null,
      ke_wallet_id: item.ke_wallet_id || null,
      jumlah: Number(item.jumlah || 0),
      harga_beli: Number(item.harga_beli || 0),
      fee_transfer: Number(item.fee_transfer || 0),
      tanggal: item.tanggal || getTodayWitaDate(),
      foto_url: item.foto_url || null,
    }));

    try {
      const { data: savedRows, error } = await supabase.from('finances').insert(payloads).select();
      if (error) {
        if (/foto_url/i.test(error.message || '')) {
          alert(
            'Kolom "foto_url" belum ada di tabel finances Supabase. Jalankan SQL ini di Supabase SQL Editor:\n\nALTER TABLE public.finances ADD COLUMN IF NOT EXISTS foto_url text;'
          );
          return;
        }
        throw error;
      }

      if (Array.isArray(savedRows) && savedRows.length > 0) {
        await syncFinanceBatchToAssets(savedRows);
      }

      setShowModal(false);
      resetForm();
      fetchData();
    } catch (err) {
      alert("Gagal menyimpan batch transaksi: " + err.message);
    }
  };

  const handleDelete = async (id) => {
    const targetTx = transactions.find((t) => t.id === id);
    const assetWarning = isAssetPurchase(targetTx)
      ? ' Barang terkait di Gudang Aset juga akan ikut terhapus.'
      : '';
    const confirmMsg = targetTx?.foto_url
      ? `Yakin ingin menghapus catatan beserta foto nota di Cloudinary? Saldo akan dikembalikan otomatis.${assetWarning}`
      : `Yakin ingin menghapus? Saldo akan dikembalikan otomatis.${assetWarning}`;

    if (window.confirm(confirmMsg)) {
      try {
        const { error } = await supabase.from('finances').delete().eq('id', id);
        if (error) throw error;

        if (targetTx?.foto_url) {
          try {
            await deleteFromCloudinaryByUrl(targetTx.foto_url);
          } catch (cloudErr) {
            console.warn('Gagal hapus foto di Cloudinary:', cloudErr.message);
          }
        }

        fetchData();
      } catch (err) {
        alert("Gagal menghapus: " + err.message);
      }
    }
  };

  const handleEdit = (t) => {
    const linked = linkedAssetsByFinanceId[t.id];
    setFormData({
      id: t.id, keterangan: t.keterangan, jumlah: t.jumlah, kategori: t.kategori, tipe_transaksi: t.tipe_transaksi,
      sub_kategori: t.sub_kategori || '', dari_wallet_id: t.dari_wallet_id || '', ke_wallet_id: t.ke_wallet_id || '',
      harga_beli: t.harga_beli || 0, fee_transfer: t.fee_transfer || 0, tanggal: t.tanggal, foto_url: t.foto_url || '',
      asset_status: linked?.status_barang === 'Tersedia' ? 'Tersedia' : 'Dalam Pengiriman',
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      id: null, keterangan: '', jumlah: '', harga_beli: 0, fee_transfer: 0,
      dari_wallet_id: '', ke_wallet_id: '', tipe_transaksi: 'toko', kategori: 'pemasukan penjualan',
      sub_kategori: '', tanggal: getTodayWitaDate(), foto_url: '', asset_status: 'Dalam Pengiriman',
    });
  };

  const handleAdjustWalletBalance = async (walletId, targetBalance, reason, password) => {
    const cleanReason = String(reason || '').trim();
    if (!cleanReason) {
      throw new Error('Alasan penyesuaian wajib diisi.');
    }
    if (!password) {
      throw new Error('Password admin wajib diisi untuk konfirmasi.');
    }

    const { data: userRes, error: userErr } = await supabase.auth.getUser();
    const adminEmail = userRes?.user?.email;
    if (userErr || !adminEmail) {
      throw new Error('Sesi admin tidak ditemukan. Silakan login ulang.');
    }

    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: adminEmail,
      password,
    });
    if (authErr) {
      throw new Error('Password admin salah. Penyesuaian saldo dibatalkan.');
    }

    const targetWallet = wallets.find((w) => w.id === walletId);
    const oldBalance = Number(targetWallet?.balance) || 0;
    const oldInitial = Number(targetWallet?.initial_balance) || 0;
    const desiredBalance = Number(targetBalance) || 0;

    // Rumus penyesuaian saldo awal agar selaras dengan trigger sync_wallet_balance_v7:
    // new_initial_balance = old_initial_balance + (target_balance - old_balance)
    const delta = desiredBalance - oldBalance;
    const newInitialBalance = oldInitial + delta;

    const { error } = await supabase
      .from('wallets')
      .update({
        initial_balance: newInitialBalance,
        balance: desiredBalance,
      })
      .eq('id', walletId);

    if (error) throw error;

    const { error: logErr } = await supabase.from('wallet_adjustment_logs').insert([
      {
        wallet_id: walletId,
        wallet_name: targetWallet?.name || 'Dompet',
        old_balance: oldBalance,
        new_balance: desiredBalance,
        old_initial_balance: oldInitial,
        new_initial_balance: newInitialBalance,
        delta,
        reason: cleanReason,
        adjusted_by: adminEmail,
      },
    ]);
    if (logErr) {
      console.warn('Gagal mencatat log penyesuaian saldo:', logErr.message);
    }

    setWallets((prev) =>
      prev.map((w) =>
        w.id === walletId
          ? { ...w, initial_balance: newInitialBalance, balance: desiredBalance }
          : w
      )
    );
  };

  const fetchWalletAdjustmentLogs = async () => {
    const { data, error } = await supabase
      .from('wallet_adjustment_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return data || [];
  };

  const handleSyncAllWalletBalances = async () => {
    try {
      // Ambil seluruh transaksi dari Supabase (bukan hanya bulan yang sedang dimuat di UI)
      let allTx = [];
      let from = 0;
      const pageSize = 1000;
      while (true) {
        const { data: batch, error: txErr } = await supabase
          .from('finances')
          .select('dari_wallet_id, ke_wallet_id, jumlah, fee_transfer')
          .range(from, from + pageSize - 1);
        if (txErr) throw txErr;
        if (!batch || batch.length === 0) break;
        allTx = allTx.concat(batch);
        if (batch.length < pageSize) break;
        from += pageSize;
      }

      const updates = wallets.map((w) => {
        const netTx = allTx.reduce((acc, t) => {
          const amt = Number(t.jumlah) || 0;
          const fee = Number(t.fee_transfer) || 0;
          let delta = 0;
          if (String(t.ke_wallet_id) === String(w.id)) delta += amt;
          if (String(t.dari_wallet_id) === String(w.id)) delta -= amt + fee;
          return acc + delta;
        }, 0);

        const expectedBalance = (Number(w.initial_balance) || 0) + netTx;
        return { id: w.id, balance: expectedBalance };
      });

      await Promise.all(
        updates.map((u) =>
          supabase.from('wallets').update({ balance: u.balance }).eq('id', u.id)
        )
      );

      setWallets((prev) =>
        prev.map((w) => {
          const found = updates.find((u) => u.id === w.id);
          return found ? { ...w, balance: found.balance } : w;
        })
      );
    } catch (err) {
      alert('Gagal menyinkronkan saldo dompet: ' + err.message);
    }
  };

  if (loading && transactions.length === 0) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
        <FinanceHero
          totalKekayaan={stats.totalKekayaan}
          totalProfitAll={stats.totalProfitAll}
          profitToko={stats.profitToko}
          profitLain={stats.profitLain}
          totalKeluarAll={stats.totalKeluarAll}
          keluarToko={stats.keluarToko}
          keluarPribadi={stats.keluarPribadi}
          omsetToko={stats.omsetToko}
          showFinanceDetail={showFinanceDetail}
          setShowFinanceDetail={setShowFinanceDetail}
          showBalances={showBalances}
          setShowBalances={setShowBalances}
        />

        {/* DESKTOP ASYMMETRIC BENTO WORKSPACE (8 COL MAIN + 4 COL STICKY ANALYTICS) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* KOLOM KIRI (8 KOLOM): DOMPET + ARUS KAS / ARSIP */}
          <div className="lg:col-span-8 min-w-0">
            <WalletList
              wallets={wallets}
              showWalletList={showWalletList}
              setShowWalletList={setShowWalletList}
              onAdjustBalance={handleAdjustWalletBalance}
              onSyncBalances={handleSyncAllWalletBalances}
              onFetchAdjustmentLogs={fetchWalletAdjustmentLogs}
              showBalances={showBalances}
              setShowBalances={setShowBalances}
            />

            {/* --- SLIDING CONTENT WINDOW WITH TOUCH HANDLER --- */}
            <div
              className="relative overflow-hidden w-full touch-pan-y"
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              <div
                className="flex transition-transform duration-500 ease-in-out"
                style={{ transform: `translateX(${viewMode === 'table' ? '0%' : '-100%'})` }}
              >
                {/* HALAMAN 1: ARUS KAS */}
                <div className="w-full shrink-0 px-0.5">
                  <TransactionTable
                    transactions={transactions}
                    wallets={wallets}
                    linkedAssetsByFinanceId={linkedAssetsByFinanceId}
                    onRefreshAssets={refreshLinkedAssets}
                    setShowModal={setShowModal}
                    handleEdit={handleEdit}
                    handleDelete={handleDelete}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    hasOlderMonths={hasOlderMonths}
                    loadingOlder={loadingOlder}
                    onLoadPreviousMonth={loadPreviousMonth}
                  />
                </div>

                {/* HALAMAN 2: ARSIP */}
                <div className="w-full shrink-0 px-0.5">
                  <TransactionArchive
                    transactions={transactions}
                    wallets={wallets}
                    handleEdit={handleEdit}
                    handleDelete={handleDelete}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    hasOlderMonths={hasOlderMonths}
                    loadingOlder={loadingOlder}
                    onLoadPreviousMonth={loadPreviousMonth}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* KOLOM KANAN (4 KOLOM STICKY): GRAFIK DATA NYATA + REALITY FINANCE */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <FinanceCashflowChart
              transactions={transactions}
              wallets={wallets}
              showBalances={showBalances}
            />

            <RealityFinance
              stats={stats}
              transactions={transactions}
              wallets={wallets}
            />
          </div>
        </div>

        <TransactionModal
          showModal={showModal}
          setShowModal={(val) => {
            setShowModal(val);
            if (!val) resetForm();
          }}
          formData={formData}
          setFormData={setFormData}
          handleSave={handleSave}
          handleSaveBatch={handleSaveBatch}
          wallets={wallets}
        />
      </div>
    </div>
  );
};

export default Finance;