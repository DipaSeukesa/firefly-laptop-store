import React, { useState, useMemo } from 'react';
import { Landmark, SlidersHorizontal, Check, X, RefreshCw, Eye, EyeOff } from 'lucide-react';
import WalletLogo from './WalletLogo';
import IconHint from '../IconHint';

const WalletList = ({
  wallets,
  showWalletList,
  setShowWalletList,
  onAdjustBalance,
  onSyncBalances,
  showBalances = false,
  setShowBalances,
}) => {
  const [editingWalletId, setEditingWalletId] = useState(null);
  const [balanceInput, setBalanceInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncDone, setSyncDone] = useState(false);

  const totalPositiveBalance = useMemo(
    () =>
      Math.max(
        1,
        wallets.reduce((acc, w) => acc + Math.max(0, Number(w.balance) || 0), 0)
      ),
    [wallets]
  );

  const startAdjust = (wallet) => {
    setEditingWalletId(wallet.id);
    setBalanceInput(String(Number(wallet.balance) || 0));
  };

  const cancelAdjust = () => {
    setEditingWalletId(null);
    setBalanceInput('');
  };

  const saveAdjust = async (wallet) => {
    if (!onAdjustBalance) return;
    setSaving(true);
    try {
      await onAdjustBalance(wallet.id, Number(balanceInput) || 0);
      setEditingWalletId(null);
    } finally {
      setSaving(false);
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
            const isEditing = editingWalletId === w.id;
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

                    {!isEditing && onAdjustBalance && (
                      <IconHint
                        title="Atur Saldo Awal"
                        description="Sesuaikan saldo sekarang & hitung ulang initial_balance"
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

                  {!isEditing ? (
                    <p
                      className={`font-mono text-xs sm:text-xl font-bold mt-2 sm:mt-3 truncate ${
                        bal < 0 && showBalances ? 'text-rose-400' : 'text-slate-50'
                      }`}
                    >
                      {showBalances ? `Rp ${bal.toLocaleString('id-ID')}` : 'Rp ********'}
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <label className="block text-[11px] font-semibold text-slate-400">
                        Target Saldo Sekarang (Rp)
                      </label>
                      <input
                        type="number"
                        value={balanceInput}
                        onChange={(e) => setBalanceInput(e.target.value)}
                        className="w-full rounded-xl border border-cyan-500/50 bg-slate-900 px-3 py-2 font-mono text-sm font-bold text-slate-100 focus:outline-none"
                        placeholder="Target saldo sekarang..."
                      />
                      <p className="font-mono text-[10px] text-slate-400">
                        Initial:{' '}
                        {(
                          (Number(w.initial_balance) || 0) +
                          ((Number(balanceInput) || 0) - (Number(w.balance) || 0))
                        ).toLocaleString('id-ID')}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <IconHint title="Simpan Saldo" description="Simpan penyesuaian initial_balance & saldo" className="flex-1">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => saveAdjust(w)}
                            className="w-full inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-500 px-2.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                          >
                            <Check size={14} />
                            Simpan
                          </button>
                        </IconHint>
                        <IconHint title="Batal" description="Batalkan perubahan saldo" align="right">
                          <button
                            type="button"
                            onClick={cancelAdjust}
                            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-slate-100"
                          >
                            <X size={14} />
                          </button>
                        </IconHint>
                      </div>
                    </div>
                  )}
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
    </div>
  );
};

export default WalletList;
