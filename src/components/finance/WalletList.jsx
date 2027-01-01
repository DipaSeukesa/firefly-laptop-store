import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Landmark,
  SlidersHorizontal,
  Check,
  X,
  RefreshCw,
  Eye,
  EyeOff,
  History,
  Lock,
  AlertCircle,
} from 'lucide-react';
import WalletLogo from './WalletLogo';
import IconHint from '../IconHint';

const WalletList = ({
  wallets,
  showWalletList,
  setShowWalletList,
  onAdjustBalance,
  onSyncBalances,
  onFetchAdjustmentLogs,
  showBalances = false,
  setShowBalances,
}) => {
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [balanceInput, setBalanceInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [adjustError, setAdjustError] = useState('');
  const [saving, setSaving] = useState(false);

  const [syncing, setSyncing] = useState(false);
  const [syncDone, setSyncDone] = useState(false);

  const [showLogsModal, setShowLogsModal] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState('');
  const [adjustmentLogs, setAdjustmentLogs] = useState([]);

  const totalPositiveBalance = useMemo(
    () =>
      Math.max(
        1,
        wallets.reduce((acc, w) => acc + Math.max(0, Number(w.balance) || 0), 0)
      ),
    [wallets]
  );

  const startAdjust = (wallet) => {
    setAdjustTarget(wallet);
    setBalanceInput(String(Number(wallet.balance) || 0));
    setReasonInput('');
    setPasswordInput('');
    setAdjustError('');
  };

  const closeAdjustModal = () => {
    if (saving) return;
    setAdjustTarget(null);
    setBalanceInput('');
    setReasonInput('');
    setPasswordInput('');
    setAdjustError('');
  };

  const saveAdjust = async (e) => {
    e.preventDefault();
    if (!onAdjustBalance || !adjustTarget) return;
    setAdjustError('');
    setSaving(true);
    try {
      await onAdjustBalance(
        adjustTarget.id,
        Number(balanceInput) || 0,
        reasonInput,
        passwordInput
      );
      setAdjustTarget(null);
      setBalanceInput('');
      setReasonInput('');
      setPasswordInput('');
    } catch (err) {
      setAdjustError(err?.message || 'Gagal menyesuaikan saldo awal.');
    } finally {
      setSaving(false);
    }
  };

  const openLogsModal = async () => {
    setShowLogsModal(true);
    if (!onFetchAdjustmentLogs) return;
    setLogsLoading(true);
    setLogsError('');
    try {
      const rows = await onFetchAdjustmentLogs();
      setAdjustmentLogs(rows);
    } catch (err) {
      setLogsError(err?.message || 'Gagal memuat riwayat penyesuaian.');
    } finally {
      setLogsLoading(false);
    }
  };

  const handleSync = async () => {
    if (!onSyncBalances || syncing) return;
    setSyncing(true);
    setSyncDone(false);
    try {
      await onSyncBalances();
      setSyncDone(true);
      setTimeout(() => setSyncDone(false), 3000);
    } finally {
      setSyncing(false);
    }
  };

  const oldBal = Number(adjustTarget?.balance) || 0;
  const oldInit = Number(adjustTarget?.initial_balance) || 0;
  const nextBal = Number(balanceInput) || 0;
  const deltaBal = nextBal - oldBal;
  const nextInit = oldInit + deltaBal;

  return (
    <div className="mb-4 sm:mb-6 rounded-2xl sm:rounded-3xl border border-slate-800 bg-slate-900/80 p-3.5 sm:p-5 backdrop-blur-xl">
      {/* HEADER SECTION */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <h3 className="font-display text-xs sm:text-base font-bold flex items-center gap-2 text-slate-100">
          <Landmark size={16} className="text-cyan-400" />
          Dompet & Akun ({wallets.length})
        </h3>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {setShowBalances && (
            <IconHint
              title={showBalances ? 'Sensor Saldo' : 'Lihat Saldo'}
              description="Tampilkan atau sembunyikan nominal saldo dompet"
              align="right"
            >
              <button
                type="button"
                onClick={() => setShowBalances((prev) => !prev)}
                aria-label={showBalances ? 'Sensor saldo dompet' : 'Lihat saldo dompet'}
                className="flex h-8 w-8 sm:min-h-[38px] sm:w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/75 text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
              >
                {showBalances ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </IconHint>
          )}
          {onFetchAdjustmentLogs && (
            <IconHint
              title="Riwayat Saldo Awal"
              description="Lihat log perubahan & penyesuaian saldo awal dompet"
              align="right"
            >
              <button
                type="button"
                onClick={openLogsModal}
                aria-label="Riwayat penyesuaian saldo awal"
                className="flex h-8 w-8 sm:min-h-[38px] sm:w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/75 text-amber-300 hover:border-amber-400 hover:text-amber-200 transition-colors"
              >
                <History size={14} />
              </button>
            </IconHint>
          )}
          {onSyncBalances && (
            <IconHint
              title="Sinkronkan Saldo"
              description="Hitung ulang saldo seluruh dompet dari initial_balance + transaksi"
              align="right"
            >
              <button
                type="button"
                disabled={syncing}
                onClick={handleSync}
                className="inline-flex h-8 sm:min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 transition-colors disabled:opacity-50"
              >
                <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
                <span>{syncDone ? 'Tersinkron' : syncing ? 'Sinkron...' : 'Sinkronkan'}</span>
              </button>
            </IconHint>
          )}
          <IconHint
            title={showWalletList ? 'Sembunyikan Dompet' : 'Tampilkan Dompet'}
            description="Buka atau tutup daftar saldo per dompet"
            align="right"
          >
            <button
              type="button"
              onClick={() => setShowWalletList(!showWalletList)}
              className="h-8 sm:min-h-[38px] text-[11px] sm:text-xs font-bold bg-slate-950/75 text-cyan-400 px-3 sm:px-4 py-1 rounded-xl border border-slate-700 hover:border-cyan-500/50 transition-colors"
            >
              {showWalletList ? 'Tutup' : `Lihat (${wallets.length})`}
            </button>
          </IconHint>
        </div>
      </div>

      {/* MOBILE: 1 BARIS HORIZONTAL SCROLL | DESKTOP: GRID */}
      {showWalletList && (
        <div className="mt-3 sm:mt-4 flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-1 sm:grid sm:grid-cols-2 xl:grid-cols-3 sm:gap-3.5 sm:overflow-visible sm:pb-0">
          {wallets.map((w) => {
            const bal = Number(w.balance) || 0;
            const sharePct =
              bal > 0 ? Math.min(100, Math.round((bal / totalPositiveBalance) * 100)) : 0;

            return (
              <div
                key={w.id}
                className="w-[162px] shrink-0 snap-start sm:w-auto bg-slate-950/75 border border-slate-800 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl hover:border-cyan-500/45 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-1.5 sm:gap-2.5">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <WalletLogo name={w.name} className="h-7 w-7 sm:h-10 sm:w-10 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-display text-xs sm:text-sm font-bold text-slate-100 truncate">
                          {w.name}
                        </p>
                        <p className="font-mono text-[10px] sm:text-[11px] text-slate-400 truncate">
                          {w.account_number || 'Internal'}
                        </p>
                      </div>
                    </div>

                    {onAdjustBalance && (
                      <IconHint
                        title="Atur Saldo Awal"
                        description="Sesuaikan saldo sekarang (wajib alasan & password admin)"
                        align="right"
                      >
                        <button
                          type="button"
                          onClick={() => startAdjust(w)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-1.5 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold text-slate-300 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
                        >
                          <SlidersHorizontal size={11} />
                          <span className="hidden sm:inline">Atur</span>
                        </button>
                      </IconHint>
                    )}
                  </div>

                  <p
                    className={`font-mono text-xs sm:text-xl font-bold mt-2 sm:mt-3 truncate ${bal < 0 && showBalances ? 'text-rose-400' : 'text-slate-50'
                      }`}
                  >
                    {showBalances ? `Rp ${bal.toLocaleString('id-ID')}` : 'Rp ********'}
                  </p>
                </div>

                {/* Animated Wallet Share Meter */}
                <div className="mt-3.5 pt-2.5 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                    <span>Porsi Saldo</span>
                    <span className="font-mono font-bold text-cyan-400">
                      {showBalances ? `${sharePct}%` : '**%'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-700"
                      style={{ width: `${showBalances ? sharePct : 0}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL KONFIRMASI ATUR SALDO AWAL (ALASAN + PASSWORD ADMIN + LOG) */}
      {adjustTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={closeAdjustModal}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl relative"
            >
              <button
                type="button"
                onClick={closeAdjustModal}
                className="absolute right-5 top-5 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
                aria-label="Tutup"
              >
                <X size={16} />
              </button>

              <div className="flex items-center gap-3">
                <WalletLogo name={adjustTarget.name} className="h-10 w-10 shrink-0" />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-50">
                    Atur Saldo Awal • {adjustTarget.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Dilindungi password admin & tercatat otomatis ke log audit
                  </p>
                </div>
              </div>

              <form onSubmit={saveAdjust} className="mt-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Target Saldo Sekarang (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    value={balanceInput}
                    onChange={(e) => setBalanceInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm font-bold text-cyan-400 focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                {/* Ringkasan Perubahan */}
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-1.5 text-[11px] font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Saldo Lama → Baru</span>
                    <span className="text-slate-100 font-bold">
                      Rp {oldBal.toLocaleString('id-ID')} → Rp {nextBal.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Selisih (Delta)</span>
                    <span
                      className={`font-bold ${deltaBal === 0
                        ? 'text-slate-400'
                        : deltaBal > 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                        }`}
                    >
                      {deltaBal > 0 ? '+' : ''}Rp {deltaBal.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-800">
                    <span className="text-slate-400">Initial Balance Baru</span>
                    <span className="text-amber-300 font-bold">
                      Rp {oldInit.toLocaleString('id-ID')} → Rp {nextInit.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Alasan Penyesuaian <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Selisih uang fisik di laci / biaya admin bank"
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                    <Lock size={12} className="text-amber-400" />
                    Password Admin (Verifikasi) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Masukkan password akun login Anda..."
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {adjustError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{adjustError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={closeAdjustModal}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    <Check size={14} />
                    <span>{saving ? 'Memverifikasi...' : 'Simpan & Catat Log'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL RIWAYAT LOG PENYESUAIAN SALDO AWAL */}
      {showLogsModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setShowLogsModal(false)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-slate-800 bg-slate-900 p-6 shadow-2xl max-h-[88vh] flex flex-col relative"
            >
              <button
                type="button"
                onClick={() => setShowLogsModal(false)}
                className="absolute right-5 top-5 rounded-full bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
                aria-label="Tutup"
              >
                <X size={16} />
              </button>

              <div className="flex items-center gap-2 text-amber-300">
                <History size={18} />
                <h3 className="font-display text-lg font-bold text-slate-50">
                  Log Penyesuaian Saldo Awal
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Riwayat audit perubahan `initial_balance` dompet di database Supabase
              </p>

              <div className="mt-4 flex-1 overflow-y-auto space-y-2.5 pr-1">
                {logsLoading ? (
                  <p className="py-8 text-center text-xs text-slate-400">Memuat riwayat...</p>
                ) : logsError ? (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                    {logsError}
                  </div>
                ) : adjustmentLogs.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    Belum ada riwayat penyesuaian saldo awal.
                  </p>
                ) : (
                  adjustmentLogs.map((log) => {
                    const d = Number(log.delta) || 0;
                    const waktu = new Date(log.created_at).toLocaleString('id-ID', {
                      timeZone: 'Asia/Makassar',
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <div
                        key={log.id}
                        className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-100">
                            {log.wallet_name}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {waktu} WITA
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                          <span className="text-slate-300">
                            Rp {Number(log.old_balance || 0).toLocaleString('id-ID')} →{' '}
                            <strong className="text-cyan-300">
                              Rp {Number(log.new_balance || 0).toLocaleString('id-ID')}
                            </strong>
                          </span>
                          <span
                            className={`font-bold ${d >= 0 ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                          >
                            {d >= 0 ? '+' : ''}Rp {d.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-200/90">Alasan: {log.reason}</p>
                        {log.adjusted_by && (
                          <p className="text-[10px] text-slate-500">Oleh: {log.adjusted_by}</p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default WalletList;
