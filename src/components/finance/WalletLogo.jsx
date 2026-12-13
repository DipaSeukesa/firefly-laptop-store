import React from 'react';

export const resolveWalletLogo = (walletName = '') => {
  const name = walletName.toLowerCase();
  if (name.includes('bni')) {
    return { src: '/images/wallets/bni.svg', label: 'Bank BNI' };
  }
  if (name.includes('shopee') || name.includes('spay')) {
    return { src: '/images/wallets/shopeepay.svg', label: 'ShopeePay' };
  }
  if (name.includes('bpd') || name.includes('daerah')) {
    return { src: '/images/wallets/bpd.svg', label: 'Bank BPD' };
  }
  if (name.includes('hutang') || name.includes('piutang') || name.includes('kasbon') || name.includes('pinjam')) {
    return { src: '/images/wallets/hutang.svg', label: 'Hutang Piutang' };
  }
  if (name.includes('aset') || name.includes('gudang') || name.includes('stok')) {
    return { src: '/images/wallets/aset.svg', label: 'Dompet Aset' };
  }
  if (name.includes('cash') || name.includes('tunai') || name.includes('laci')) {
    return { src: '/images/wallets/cash.svg', label: 'Cash Tunai' };
  }
  return { src: '/images/wallets/default.svg', label: 'Akun Keuangan' };
};

const WalletLogo = ({ name, className = 'h-10 w-10' }) => {
  const { src, label } = resolveWalletLogo(name);
  return (
    <img
      src={src}
      alt={label}
      className={`rounded-xl shrink-0 shadow-sm ${className}`}
      loading="lazy"
    />
  );
};

export default WalletLogo;
