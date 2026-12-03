'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  CheckCircle2,
  Database,
  Edit3,
  ImagePlus,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Store,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { MarketplaceCondition, MarketplaceItem, User } from '@/lib/types';
import ContentGridSkeleton from './ContentGridSkeleton';

interface MarketplaceViewProps {
  currentUser: User;
  onAuthorClick: (userId: string) => void;
  onOpenChatWithInquiry: (sellerId: string, text: string) => void;
}

const MARKETPLACE_CATEGORIES = [
  'Semua',
  'Elektronik',
  'Kendaraan',
  'Properti',
  'Pakaian & Aksesoris',
  'Rumah & Taman',
  'Hobi & Olahraga',
  'Gaming',
];

const CONDITION_OPTIONS: MarketplaceCondition[] = [
  'Baru',
  'Bekas - Seperti Baru',
  'Bekas - Baik',
  'Bekas - Cukup Baik',
];

const PRODUCT_PRESETS = [
  'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80',
];

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function MarketplaceView({
  currentUser,
  onAuthorClick,
  onOpenChatWithInquiry,
}: MarketplaceViewProps) {
  const [listings, setListings] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'browse' | 'selling' | 'saved'>('browse');
  const [category, setCategory] = useState('Semua');
  const [locationFilter, setLocationFilter] = useState('');
  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MarketplaceItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formCategory, setFormCategory] = useState('Elektronik');
  const [formCondition, setFormCondition] =
    useState<MarketplaceCondition>('Bekas - Baik');
  const [formLocation, setFormLocation] = useState(
    currentUser.location || 'Jakarta'
  );
  const [formDescription, setFormDescription] = useState('');
  const [formImages, setFormImages] = useState<string[]>([]);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }, []);

  const loadListings = useCallback(async () => {
    try {
      const res = await fetch('/api/marketplace', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { listings?: MarketplaceItem[] };
      if (Array.isArray(data.listings)) {
        setListings(data.listings);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  useEffect(() => {
    if (!modalOpen && !selectedItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [modalOpen, selectedItem]);

  const uploadProductPhoto = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('kind', 'media');
    fd.append('save', 'false');
    const res = await fetch('/api/profile/upload-image', {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { url?: string };
    return data.url || null;
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormTitle('');
    setFormPrice('');
    setFormCategory('Elektronik');
    setFormCondition('Bekas - Seperti Baru');
    setFormLocation(currentUser.rawLocation || 'Jakarta');
    setFormDescription('');
    setFormImages([]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: MarketplaceItem) => {
    setSelectedItem(null);
    setEditingItem(item);
    setFormTitle(item.title);
    setFormPrice(String(item.price));
    setFormCategory(item.category);
    setFormCondition(item.condition);
    setFormLocation(item.location);
    setFormDescription(item.description);
    setFormImages(item.images);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(formPrice.replace(/[^0-9]/g, ''));
    if (formTitle.trim().length < 3) {
      setFormError('Judul produk minimal 3 karakter.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError('Masukkan harga yang valid.');
      return;
    }

    setSavingForm(true);
    setFormError(null);

    try {
      const res = await fetch('/api/marketplace', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingItem ? { listingId: editingItem.id, action: 'update' } : {}),
          title: formTitle.trim(),
          price: numericPrice,
          category: formCategory,
          condition: formCondition,
          location: formLocation.trim() || 'Jakarta',
          description: formDescription.trim(),
          images: formImages,
        }),
      });
      const data = (await res.json()) as {
        item?: MarketplaceItem;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setFormError(data.error || 'Gagal menyimpan produk.');
        return;
      }

      const saved = data.item;
      setListings((prev) =>
        editingItem
          ? prev.map((it) => (it.id === saved.id ? saved : it))
          : [saved, ...prev]
      );
      setModalOpen(false);
      showToast(
        editingItem
          ? 'Iklan produk diperbarui!'
          : `Produk dipublikasikan ke MongoDB (${saved.serverName || 'auto'})!`
      );
    } catch {
      setFormError('Kesalahan jaringan saat menyimpan produk.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleSave = async (item: MarketplaceItem) => {
    setBusyId(item.id);
    try {
      const res = await fetch('/api/marketplace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: item.id, action: 'toggle_save' }),
      });
      const data = (await res.json()) as { item?: MarketplaceItem };
      if (res.ok && data.item) {
        const updated = data.item;
        setListings((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
        setSelectedItem((prev) => (prev?.id === item.id ? updated : prev));
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSold = async (item: MarketplaceItem) => {
    setBusyId(item.id);
    try {
      const res = await fetch('/api/marketplace', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: item.id, action: 'toggle_sold' }),
      });
      const data = (await res.json()) as { item?: MarketplaceItem };
      if (res.ok && data.item) {
        const updated = data.item;
        setListings((prev) => prev.map((it) => (it.id === item.id ? updated : it)));
        setSelectedItem((prev) => (prev?.id === item.id ? updated : prev));
        showToast(
          updated.status === 'sold'
            ? 'Ditandai sebagai Terjual.'
            : 'Produk dibuka kembali sebagai Tersedia.'
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteListing = async (item: MarketplaceItem) => {
    if (!confirm(`Hapus iklan "${item.title}" dari Marketplace?`)) return;
    setBusyId(item.id);
    try {
      const res = await fetch(
        `/api/marketplace?listingId=${encodeURIComponent(item.id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setListings((prev) => prev.filter((it) => it.id !== item.id));
        if (selectedItem?.id === item.id) setSelectedItem(null);
        showToast('Iklan berhasil dihapus.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();
    const minP = minPrice ? Number(minPrice) : null;
    const maxP = maxPrice ? Number(maxPrice) : null;

    const result = listings.filter((item) => {
      if (tab === 'selling' && !item.isSeller) return false;
      if (tab === 'saved' && !item.isSaved) return false;
      if (category !== 'Semua' && item.category !== category) return false;
      if (loc && !item.location.toLowerCase().includes(loc)) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.location.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (minP !== null && Number.isFinite(minP) && item.price < minP) return false;
      if (maxP !== null && Number.isFinite(maxP) && item.price > maxP) return false;
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...result].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price_desc') {
      return [...result].sort((a, b) => b.price - a.price);
    }
    return result;
  }, [
    listings,
    tab,
    category,
    locationFilter,
    search,
    minPrice,
    maxPrice,
    sortBy,
  ]);

  // Create/Edit Modal Portal
  const createModalPortal =
    modalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-[90] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[540px] max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-modal-enter">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-[#1d2129]">
                    {editingItem ? 'Edit Iklan Produk' : 'Jual Barang di Marketplace'}
                  </h3>
                  <p className="text-[11.5px] text-[#65676b]">
                    Disimpan ke MongoDB cluster dengan rotasi otomatis
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleSaveListing}
                className="flex-1 overflow-y-auto p-5 space-y-4"
              >
                {formError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[12px] font-medium">
                    {formError}
                  </div>
                )}

                {/* Photos */}
                <div>
                  <label className="block text-[12px] font-bold text-[#1d2129] mb-1.5">
                    Foto Produk (Maks. 4)
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {formImages.map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200"
                      >
                        <img
                          src={imgUrl}
                          alt={`Produk ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}

                    {formImages.length < 4 && (
                      <label className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#1877f2] flex flex-col items-center justify-center gap-1 text-slate-500 hover:text-[#1877f2] cursor-pointer transition-colors">
                        {uploadingImg ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <>
                            <ImagePlus className="w-5 h-5" />
                            <span className="text-[10px] font-bold">Unggah</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploadingImg(true);
                            const url = await uploadProductPhoto(file);
                            if (url) {
                              setFormImages((prev) => [...prev, url].slice(0, 4));
                            }
                            setUploadingImg(false);
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {/* Quick sample photos */}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[11px] text-[#65676b]">Atau pilih contoh:</span>
                    {PRODUCT_PRESETS.map((preset, idx) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setFormImages((prev) =>
                            prev.includes(preset)
                              ? prev
                              : [...prev, preset].slice(0, 4)
                          )
                        }
                        className="w-8 h-8 rounded-md overflow-hidden border border-slate-200 hover:border-[#1877f2] cursor-pointer"
                      >
                        <img
                          src={preset}
                          alt={`Contoh ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                    Judul Barang *
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Contoh: MacBook Pro M3 14-inch 16GB/512GB"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Harga (IDR) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      placeholder="12500000"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Kategori *
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2] bg-white"
                    >
                      {MARKETPLACE_CATEGORIES.filter((c) => c !== 'Semua').map(
                        (cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Kondisi *
                    </label>
                    <select
                      value={formCondition}
                      onChange={(e) =>
                        setFormCondition(e.target.value as MarketplaceCondition)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2] bg-white"
                    >
                      {CONDITION_OPTIONS.map((cond) => (
                        <option key={cond} value={cond}>
                          {cond}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Kota / Lokasi *
                    </label>
                    <input
                      type="text"
                      required
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                      placeholder="Jakarta Pusat"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                    Deskripsi Kondisi & Kelengkapan
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Jelaskan kondisi barang, garansi, kelengkapan box, dan opsi COD/kirim..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2] resize-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-semibold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingForm || uploadingImg}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1877f2] hover:bg-[#166fe5] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer"
                  >
                    {savingForm && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {editingItem ? 'Simpan Perubahan' : 'Terbitkan Produk'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )
      : null;

  // Product Detail Modal Portal
  const detailModalPortal =
    selectedItem && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[780px] max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col md:flex-row animate-modal-enter relative">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-md flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Left Gallery */}
              <div className="md:w-[54%] bg-slate-950 flex flex-col justify-between">
                <div className="relative flex-1 min-h-[240px] max-h-[380px] flex items-center justify-center overflow-hidden">
                  <img
                    src={
                      selectedItem.images[activeImgIdx] || selectedItem.images[0]
                    }
                    alt={selectedItem.title}
                    className="w-full h-full object-contain"
                  />
                  {selectedItem.status === 'sold' && (
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-rose-600 text-white text-[11px] font-extrabold tracking-wide">
                      TERJUAL
                    </span>
                  )}
                </div>
                {selectedItem.images.length > 1 && (
                  <div className="p-2.5 flex items-center gap-2 bg-slate-900 overflow-x-auto">
                    {selectedItem.images.map((url, idx) => (
                      <button
                        key={`${url}-${idx}`}
                        type="button"
                        onClick={() => setActiveImgIdx(idx)}
                        className={`w-12 h-12 rounded-lg overflow-hidden border-2 cursor-pointer shrink-0 ${
                          activeImgIdx === idx
                            ? 'border-[#1877f2]'
                            : 'border-transparent opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`Thumb ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Details */}
              <div className="md:w-[46%] p-5 overflow-y-auto flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div>
                    <div className="text-[21px] font-extrabold text-[#1d2129]">
                      {formatRupiah(selectedItem.price)}
                    </div>
                    <h3 className="text-[16px] font-bold text-[#1d2129] mt-0.5 leading-snug">
                      {selectedItem.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#65676b] mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#1877f2]" />
                        {selectedItem.location}
                      </span>
                      <span>·</span>
                      <span>{selectedItem.createdAtLabel}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-[11.5px] font-semibold">
                      {selectedItem.category}
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-[11.5px] font-semibold">
                      {selectedItem.condition}
                    </span>
                    {selectedItem.serverName && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-[#1877f2] text-[11px] font-semibold">
                        <Database className="w-3 h-3" />
                        {selectedItem.serverName}
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-[12px] font-bold text-[#1d2129] mb-1">
                      Detail Produk
                    </div>
                    <p className="text-[13px] text-[#4b4f56] leading-relaxed whitespace-pre-wrap">
                      {selectedItem.description ||
                        'Tidak ada deskripsi tambahan dari penjual.'}
                    </p>
                  </div>

                  {/* Seller Info */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(null);
                        onAuthorClick(selectedItem.sellerId);
                      }}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                    >
                      <img
                        src={selectedItem.sellerAvatar}
                        alt={selectedItem.sellerName}
                        className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200"
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-bold text-[#1d2129] group-hover:text-[#1877f2] truncate">
                          {selectedItem.sellerName}
                        </div>
                        <div className="text-[11px] text-[#65676b]">
                          Penjual · Lihat Profil
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-2 pt-3 border-t border-slate-100">
                  {selectedItem.isSeller ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyId === selectedItem.id}
                        onClick={() => handleToggleSold(selectedItem)}
                        className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-[13px] font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {selectedItem.status === 'sold'
                            ? 'Buka Kembali (Tersedia)'
                            : 'Tandai Sudah Terjual'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(selectedItem)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[12.5px] font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(selectedItem)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[12.5px] font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const msg = `Halo kak ${selectedItem.sellerName}, apakah "${selectedItem.title}" (${formatRupiah(selectedItem.price)}) masih tersedia?`;
                          setSelectedItem(null);
                          onOpenChatWithInquiry(selectedItem.sellerId, msg);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] text-white text-[13px] font-bold cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Tanya Penjual</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === selectedItem.id}
                        onClick={() => handleToggleSave(selectedItem)}
                        className={`px-3.5 py-2.5 rounded-xl text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                          selectedItem.isSaved
                            ? 'bg-rose-50 text-rose-600 border border-rose-200'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                        <span>{selectedItem.isSaved ? 'Tersimpan' : 'Simpan'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="space-y-3.5">
      {createModalPortal}
      {detailModalPortal}
      {toast && (
        <div className="bg-slate-900 text-white text-[12.5px] font-semibold px-4 py-2.5 rounded-xl shadow-md animate-card-enter">
          {toast}
        </div>
      )}

      {/* Header & Filter Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3.5 animate-card-enter">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0ea5e9] to-[#0284c7] text-white flex items-center justify-center shadow-xs shrink-0">
              <Store className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-[17px] font-extrabold text-[#1d2129] leading-tight">
                Marketplace
              </h2>
              <p className="text-[12px] text-[#65676b]">
                Jual beli aman dengan live chat penjual · Tersimpan di MongoDB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] active:scale-95 text-white text-[12.5px] font-bold shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Jual Barang</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                ['browse', `Jelajahi (${listings.length})`],
                [
                  'selling',
                  `Iklan Saya (${listings.filter((l) => l.isSeller).length})`,
                ],
                [
                  'saved',
                  `Tersimpan (${listings.filter((l) => l.isSaved).length})`,
                ],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-bold cursor-pointer transition-all ${
                  tab === key
                    ? 'bg-[#1877f2] text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as 'newest' | 'price_asc' | 'price_desc'
              )
            }
            className="px-3 py-1.5 rounded-full bg-slate-100 text-[12px] font-semibold text-slate-700 outline-none"
          >
            <option value="newest">Urutkan: Terbaru</option>
            <option value="price_asc">Harga Termurah</option>
            <option value="price_desc">Harga Termahal</option>
          </select>
        </div>

        {/* Search, Location & Price Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <div className="relative sm:col-span-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk di Marketplace..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 border border-transparent focus:border-[#1877f2] focus:bg-white text-[12.5px] outline-none"
            />
          </div>
          <div className="relative">
            <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Kota..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 border border-transparent focus:border-[#1877f2] focus:bg-white text-[12.5px] outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min Rp"
              className="w-1/2 px-2.5 py-1.5 rounded-xl bg-slate-100 text-[12px] outline-none focus:bg-white focus:ring-1 focus:ring-[#1877f2]"
            />
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max Rp"
              className="w-1/2 px-2.5 py-1.5 rounded-xl bg-slate-100 text-[12px] outline-none focus:bg-white focus:ring-1 focus:ring-[#1877f2]"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {MARKETPLACE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-lg text-[11.5px] font-semibold shrink-0 cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[#e0f2fe] text-[#0284c7]'
                  : 'bg-slate-50 hover:bg-slate-100 text-[#65676b]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <ContentGridSkeleton columns="three" variant="product" count={6} />
      ) : filteredListings.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-10 text-center space-y-2.5 animate-card-enter">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#0284c7] mx-auto flex items-center justify-center">
            <Tag className="w-6 h-6" />
          </div>
          <div className="text-[14.5px] font-bold text-[#1d2129]">
            Belum ada produk ditemukan
          </div>
          <p className="text-[12.5px] text-[#65676b] max-w-[340px] mx-auto">
            Mulai jual barang elektronik, kendaraan, fashion, atau perlengkapan
            lainnya langsung ke komunitas Anda.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1877f2] text-white text-[12.5px] font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Pasang Iklan Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filteredListings.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 animate-card-enter"
            >
              <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setActiveImgIdx(0);
                    setSelectedItem(item);
                  }}
                  className="w-full h-full block cursor-pointer group"
                >
                  <img
                    src={item.images[0]}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>
                {item.status === 'sold' && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold">
                    TERJUAL
                  </span>
                )}
                {item.serverName && (
                  <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9.5px] font-semibold">
                    {item.serverName}
                  </span>
                )}
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleToggleSave(item)}
                  className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-sm cursor-pointer transition-colors ${
                    item.isSaved
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/90 text-slate-700 hover:bg-white'
                  }`}
                  title="Simpan produk"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveImgIdx(0);
                  setSelectedItem(item);
                }}
                className="p-3 text-left flex-1 flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="text-[14.5px] font-extrabold text-[#1d2129]">
                    {formatRupiah(item.price)}
                  </div>
                  <div className="text-[12.5px] font-semibold text-[#1d2129] line-clamp-2 mt-0.5 leading-snug">
                    {item.title}
                  </div>
                </div>
                <div className="text-[11px] text-[#65676b] mt-2 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{item.location}</span>
                </div>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
