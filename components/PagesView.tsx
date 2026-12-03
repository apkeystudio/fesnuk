'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Database,
  Edit3,
  Flag,
  Globe,
  Heart,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { FanPageItem, Post, ReactionType, User } from '@/lib/types';
import PostCard from './PostCard';
import ContentGridSkeleton from './ContentGridSkeleton';

interface PagesViewProps {
  currentUser: User;
  allPosts: Post[];
  onReact: (postId: string, reaction: ReactionType) => void;
  onComment: (postId: string, text: string) => void;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onShare: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onAuthorClick: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onPostCreated: (post: Post) => void;
}

const PAGE_CATEGORIES = [
  'Semua',
  'Kreator Digital',
  'Bisnis & Toko',
  'Berita & Media',
  'Gaming',
  'Musik & Hiburan',
  'Olahraga',
  'Kuliner',
  'Komunitas',
];

const COVER_PRESETS = [
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
];

export default function PagesView({
  currentUser,
  allPosts,
  onReact,
  onComment,
  onToggleCommentLike,
  onShare,
  onToggleSave,
  onDeletePost,
  onAuthorClick,
  onOpenChat,
  onPostCreated,
}: PagesViewProps) {
  const [pages, setPages] = useState<FanPageItem[]>([]);
  const [fetchedPagePosts, setFetchedPagePosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'discover' | 'mine' | 'liked'>('discover');
  const [category, setCategory] = useState('Semua');
  const [search, setSearch] = useState('');
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'posts' | 'about'>('posts');
  const [busyPageId, setBusyPageId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Page Post composer
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState('');
  const [uploadingPostImg, setUploadingPostImg] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<FanPageItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formCategory, setFormCategory] = useState('Kreator Digital');
  const [formDescription, setFormDescription] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formAvatar, setFormAvatar] = useState('');
  const [formCover, setFormCover] = useState(COVER_PRESETS[0]);
  const [uploadingFormImg, setUploadingFormImg] = useState<'avatar' | 'cover' | null>(
    null
  );
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }, []);

  const loadPages = useCallback(async () => {
    try {
      const res = await fetch('/api/pages', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        pages?: FanPageItem[];
        posts?: Post[];
      };
      if (Array.isArray(data.pages)) {
        setPages(data.pages);
      }
      if (Array.isArray(data.posts)) {
        setFetchedPagePosts(data.posts);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPages();
  }, [loadPages]);

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [modalOpen]);

  const uploadMediaImage = async (file: File): Promise<string | null> => {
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
    setEditingPage(null);
    setFormName('');
    setFormUsername('');
    setFormCategory('Kreator Digital');
    setFormDescription('');
    setFormLocation('');
    setFormWebsite('');
    setFormPhone('');
    setFormEmail('');
    setFormAvatar('');
    setFormCover(COVER_PRESETS[0]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (page: FanPageItem) => {
    setEditingPage(page);
    setFormName(page.name);
    setFormUsername(page.username);
    setFormCategory(page.category);
    setFormDescription(page.description);
    setFormLocation(page.location || '');
    setFormWebsite(page.website || '');
    setFormPhone(page.phone || '');
    setFormEmail(page.email || '');
    setFormAvatar(page.avatar);
    setFormCover(page.coverImage);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formName.trim().length < 2) {
      setFormError('Nama Fanspage minimal 2 karakter.');
      return;
    }
    setSavingForm(true);
    setFormError(null);

    try {
      const res = await fetch('/api/pages', {
        method: editingPage ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingPage ? { pageId: editingPage.id, action: 'update' } : {}),
          name: formName.trim(),
          username: formUsername.trim(),
          category: formCategory,
          description: formDescription.trim(),
          location: formLocation.trim(),
          website: formWebsite.trim(),
          phone: formPhone.trim(),
          email: formEmail.trim(),
          avatar: formAvatar.trim(),
          coverImage: formCover.trim(),
        }),
      });
      const data = (await res.json()) as { page?: FanPageItem; error?: string };
      if (!res.ok || !data.page) {
        setFormError(data.error || 'Gagal menyimpan Fanspage.');
        return;
      }

      const saved = data.page;
      setPages((prev) =>
        editingPage
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev]
      );
      setModalOpen(false);
      setSelectedPageId(saved.id);
      showToast(
        editingPage
          ? 'Fanspage berhasil diperbarui!'
          : `Fanspage dibuat & disimpan di MongoDB (${saved.serverName || 'auto'})!`
      );
    } catch {
      setFormError('Kesalahan jaringan saat menyimpan Fanspage.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleAction = async (
    pageId: string,
    action: 'toggle_like' | 'toggle_follow'
  ) => {
    setBusyPageId(pageId);
    try {
      const res = await fetch('/api/pages', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageId, action }),
      });
      const data = (await res.json()) as { page?: FanPageItem };
      if (res.ok && data.page) {
        const updated = data.page;
        setPages((prev) => prev.map((p) => (p.id === pageId ? updated : p)));
      }
    } finally {
      setBusyPageId(null);
    }
  };

  const handleDeletePage = async (page: FanPageItem) => {
    if (!confirm(`Hapus Fanspage "${page.name}" secara permanen?`)) return;
    setBusyPageId(page.id);
    try {
      const res = await fetch(
        `/api/pages?pageId=${encodeURIComponent(page.id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setPages((prev) => prev.filter((p) => p.id !== page.id));
        if (selectedPageId === page.id) setSelectedPageId(null);
        showToast('Fanspage berhasil dihapus.');
      }
    } finally {
      setBusyPageId(null);
    }
  };

  const selectedPage = useMemo(
    () => pages.find((p) => p.id === selectedPageId) || null,
    [pages, selectedPageId]
  );

  // Merge live allPosts from FesnukApp with fetchedPagePosts so reactions/comments reflect live
  const mergedPagePosts = useMemo(() => {
    const byId = new Map<string, Post>();
    for (const p of fetchedPagePosts) {
      if (p.pageId) byId.set(p.id, p);
    }
    for (const p of allPosts) {
      if (p.pageId) byId.set(p.id, p);
    }
    return Array.from(byId.values());
  }, [allPosts, fetchedPagePosts]);

  const handleCreatePagePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPage || (!postText.trim() && !postImage.trim())) return;
    setSubmittingPost(true);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: postText.trim(),
          image: postImage.trim() || undefined,
          pageId: selectedPage.id,
          groupName: selectedPage.name,
          audience: 'Public',
        }),
      });
      const data = (await res.json()) as { post?: Post };
      if (res.ok && data.post) {
        const created = data.post;
        setFetchedPagePosts((prev) => [created, ...prev]);
        onPostCreated(created);
        setPostText('');
        setPostImage('');
        showToast('Postingan Fanspage berhasil diterbitkan!');
      }
    } finally {
      setSubmittingPost(false);
    }
  };

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((p) => {
      if (tab === 'mine' && !p.isOwner) return false;
      if (tab === 'liked' && !p.isLiked && !p.isFollowing) return false;
      if (category !== 'Semua' && p.category !== category) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !p.username.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [pages, tab, category, search]);

  const modalPortal =
    modalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-[90] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[560px] max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-modal-enter">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-[#1d2129]">
                    {editingPage ? 'Edit Fanspage' : 'Buat Fanspage Baru'}
                  </h3>
                  <p className="text-[11.5px] text-[#65676b]">
                    Tersimpan otomatis ke MongoDB dengan rotasi server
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
                onSubmit={handleSavePage}
                className="flex-1 overflow-y-auto p-5 space-y-4"
              >
                {formError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[12px] font-medium">
                    {formError}
                  </div>
                )}

                {/* Cover & Avatar Preview */}
                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={formCover || COVER_PRESETS[0]}
                    alt="Cover preview"
                    className="w-full h-[130px] object-cover"
                  />
                  <label className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/65 hover:bg-black/80 text-white text-[11px] font-semibold cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>
                      {uploadingFormImg === 'cover' ? 'Mengunggah...' : 'Foto Sampul'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingFormImg('cover');
                        const url = await uploadMediaImage(file);
                        if (url) setFormCover(url);
                        setUploadingFormImg(null);
                      }}
                    />
                  </label>
                  <div className="p-3 bg-white flex items-center gap-3">
                    <div className="relative -mt-9 w-16 h-16 rounded-full border-4 border-white shadow-md bg-[#1877f2] text-white flex items-center justify-center font-bold text-xl overflow-hidden shrink-0">
                      {formAvatar ? (
                        <img
                          src={formAvatar}
                          alt="Avatar preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        (formName.trim().charAt(0) || 'F').toUpperCase()
                      )}
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-semibold cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>
                        {uploadingFormImg === 'avatar'
                          ? 'Mengunggah...'
                          : 'Unggah Foto Profil Page'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploadingFormImg('avatar');
                          const url = await uploadMediaImage(file);
                          if (url) setFormAvatar(url);
                          setUploadingFormImg(null);
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* Preset Covers */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-[11px] text-[#65676b] shrink-0">
                    Sampul Cepat:
                  </span>
                  {COVER_PRESETS.map((preset, idx) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormCover(preset)}
                      className={`w-12 h-8 rounded-md overflow-hidden border-2 cursor-pointer shrink-0 ${
                        formCover === preset
                          ? 'border-[#1877f2]'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset}
                        alt={`Preset ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Nama Fanspage *
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Contoh: Kopi Nusantara Official"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Username (@handle)
                    </label>
                    <input
                      type="text"
                      value={formUsername}
                      onChange={(e) => setFormUsername(e.target.value)}
                      placeholder="kopinusantara"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Kategori *
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2] bg-white"
                    >
                      {PAGE_CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Kota / Lokasi
                    </label>
                    <input
                      type="text"
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                      placeholder="Jakarta Selatan"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                    Bio / Deskripsi Halaman
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Ceritakan tentang brand, layanan, atau komunitas Anda..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2] resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#65676b] mb-1">
                      Website
                    </label>
                    <input
                      type="text"
                      value={formWebsite}
                      onChange={(e) => setFormWebsite(e.target.value)}
                      placeholder="https://contoh.id"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-[12.5px] outline-none focus:border-[#1877f2]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#65676b] mb-1">
                      No. Telepon / WA
                    </label>
                    <input
                      type="text"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="0812-3456-7890"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-[12.5px] outline-none focus:border-[#1877f2]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#65676b] mb-1">
                      Email Kontak
                    </label>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="halo@brand.id"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-[12.5px] outline-none focus:border-[#1877f2]"
                    />
                  </div>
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
                    disabled={savingForm || uploadingFormImg !== null}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1877f2] hover:bg-[#166fe5] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer"
                  >
                    {savingForm && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {editingPage ? 'Simpan Perubahan' : 'Buat Fanspage'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )
      : null;

  // Full Page Detail View
  if (selectedPage) {
    const postsForPage = mergedPagePosts.filter(
      (p) => p.pageId === selectedPage.id
    );

    return (
      <div className="space-y-3.5">
        {modalPortal}
        {toast && (
          <div className="bg-slate-900 text-white text-[12.5px] font-semibold px-4 py-2.5 rounded-xl shadow-md animate-card-enter">
            {toast}
          </div>
        )}

        <button
          type="button"
          onClick={() => setSelectedPageId(null)}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1877f2] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke semua Fanspage</span>
        </button>

        {/* Facebook-style Page Hero */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden animate-card-enter">
          <div className="relative h-[190px] sm:h-[220px] bg-slate-200">
            <img
              src={selectedPage.coverImage}
              alt={selectedPage.name}
              className="w-full h-full object-cover"
            />
            {selectedPage.serverName && (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 text-white text-[10.5px] font-semibold backdrop-blur-xs">
                <Database className="w-3 h-3" />
                MongoDB · {selectedPage.serverName}
              </span>
            )}
          </div>

          <div className="px-5 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 -mt-10 relative">
              <div className="flex items-end gap-3.5">
                <img
                  src={selectedPage.avatar}
                  alt={selectedPage.name}
                  className="w-24 h-24 rounded-full border-4 border-white shadow-md object-cover bg-white shrink-0"
                />
                <div className="pt-10 sm:pt-0 pb-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-[20px] font-extrabold text-[#1d2129] leading-tight">
                      {selectedPage.name}
                    </h2>
                    {selectedPage.verified && (
                      <BadgeCheck className="w-5 h-5 text-[#1877f2]" />
                    )}
                  </div>
                  <div className="text-[12.5px] text-[#65676b] mt-0.5">
                    @{selectedPage.username} · {selectedPage.category}
                  </div>
                  <div className="text-[12.5px] font-semibold text-[#1d2129] mt-1 flex items-center gap-3">
                    <span>{selectedPage.likesCount} Suka</span>
                    <span>·</span>
                    <span>{selectedPage.followersCount} Pengikut</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyPageId === selectedPage.id}
                  onClick={() => handleToggleAction(selectedPage.id, 'toggle_like')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-bold transition-all cursor-pointer ${
                    selectedPage.isLiked
                      ? 'bg-[#e7f3ff] text-[#1877f2] border border-[#1877f2]/30'
                      : 'bg-[#1877f2] hover:bg-[#166fe5] text-white'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span>{selectedPage.isLiked ? 'Disukai' : 'Sukai'}</span>
                </button>

                <button
                  type="button"
                  disabled={busyPageId === selectedPage.id}
                  onClick={() =>
                    handleToggleAction(selectedPage.id, 'toggle_follow')
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-bold transition-all cursor-pointer ${
                    selectedPage.isFollowing
                      ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  <Heart className="w-4 h-4" />
                  <span>
                    {selectedPage.isFollowing ? 'Mengikuti' : 'Ikuti'}
                  </span>
                </button>

                {!selectedPage.isOwner && (
                  <button
                    type="button"
                    onClick={() => onOpenChat(selectedPage.ownerId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[12.5px] font-bold cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Pesan</span>
                  </button>
                )}

                {selectedPage.isOwner && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEditModal(selectedPage)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[12.5px] font-bold cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePage(selectedPage)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[12.5px] font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="mt-4 pt-2 border-t border-slate-100 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDetailTab('posts')}
                className={`px-4 py-2 rounded-lg text-[13px] font-bold cursor-pointer transition-colors ${
                  detailTab === 'posts'
                    ? 'bg-[#e7f3ff] text-[#1877f2]'
                    : 'text-[#65676b] hover:bg-slate-100'
                }`}
              >
                Postingan ({postsForPage.length})
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('about')}
                className={`px-4 py-2 rounded-lg text-[13px] font-bold cursor-pointer transition-colors ${
                  detailTab === 'about'
                    ? 'bg-[#e7f3ff] text-[#1877f2]'
                    : 'text-[#65676b] hover:bg-slate-100'
                }`}
              >
                Tentang Halaman
              </button>
            </div>
          </div>
        </div>

        {detailTab === 'about' ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3.5 animate-card-enter">
            <h3 className="text-[15px] font-bold text-[#1d2129]">
              Detail & Info Kontak
            </h3>
            {selectedPage.description && (
              <p className="text-[13.5px] text-[#1d2129] leading-relaxed whitespace-pre-wrap">
                {selectedPage.description}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-[13px] text-[#4b4f56]">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-[#f97316] shrink-0" />
                <span>Kategori: {selectedPage.category}</span>
              </div>
              {selectedPage.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#1877f2] shrink-0" />
                  <span>{selectedPage.location}</span>
                </div>
              )}
              {selectedPage.website && (
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#1877f2] shrink-0" />
                  <a
                    href={selectedPage.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#1877f2] hover:underline truncate"
                  >
                    {selectedPage.website}
                  </a>
                </div>
              )}
              {selectedPage.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{selectedPage.phone}</span>
                </div>
              )}
              {selectedPage.email && (
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>{selectedPage.email}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  Dikelola oleh{' '}
                  <button
                    type="button"
                    onClick={() => onAuthorClick(selectedPage.ownerId)}
                    className="font-bold text-[#1877f2] hover:underline cursor-pointer"
                  >
                    {selectedPage.ownerName}
                  </button>
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {selectedPage.description && (
              <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs text-[13px] text-[#4b4f56]">
                <span className="font-bold text-[#1d2129] block mb-1">
                  Intro Halaman
                </span>
                {selectedPage.description}
              </div>
            )}

            {/* Admin Post Composer */}
            {selectedPage.isOwner && (
              <form
                onSubmit={handleCreatePagePost}
                className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <img
                    src={selectedPage.avatar}
                    alt={selectedPage.name}
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                  <textarea
                    rows={2}
                    value={postText}
                    onChange={(e) => setPostText(e.target.value)}
                    placeholder={`Tulis pembaruan sebagai ${selectedPage.name}...`}
                    className="flex-1 bg-slate-100 rounded-xl px-3.5 py-2.5 text-[13px] outline-none focus:bg-white focus:ring-2 focus:ring-[#1877f2]/25 resize-none transition-all"
                  />
                </div>

                {postImage && (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200">
                    <img
                      src={postImage}
                      alt="Preview lampiran"
                      className="w-full max-h-[240px] object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPostImage('')}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[12px] font-semibold cursor-pointer">
                    <ImagePlus className="w-4 h-4 text-emerald-600" />
                    <span>{uploadingPostImg ? 'Mengunggah...' : 'Tambah Foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingPostImg(true);
                        const url = await uploadMediaImage(file);
                        if (url) setPostImage(url);
                        setUploadingPostImg(false);
                      }}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={
                      submittingPost ||
                      uploadingPostImg ||
                      (!postText.trim() && !postImage.trim())
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#1877f2] hover:bg-[#166fe5] disabled:opacity-50 text-white text-[12.5px] font-bold cursor-pointer"
                  >
                    {submittingPost ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Publikasikan ke Halaman</span>
                  </button>
                </div>
              </form>
            )}

            {postsForPage.length === 0 ? (
              <div className="bg-white border border-slate-200/90 rounded-xl p-8 text-center text-[13px] text-[#65676b]">
                Belum ada postingan di Fanspage ini.
              </div>
            ) : (
              postsForPage.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUser={currentUser}
                  onReact={onReact}
                  onComment={onComment}
                  onToggleCommentLike={onToggleCommentLike}
                  onShare={onShare}
                  onToggleSave={onToggleSave}
                  onDeletePost={onDeletePost}
                  onAuthorClick={onAuthorClick}
                />
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {modalPortal}
      {toast && (
        <div className="bg-slate-900 text-white text-[12.5px] font-semibold px-4 py-2.5 rounded-xl shadow-md animate-card-enter">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3.5 animate-card-enter">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#f97316] to-[#ea580c] text-white flex items-center justify-center shadow-xs shrink-0">
              <Flag className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-[17px] font-extrabold text-[#1d2129] leading-tight">
                Fanspage
              </h2>
              <p className="text-[12px] text-[#65676b]">
                Halaman publik, brand, dan kreator · Tersimpan di MongoDB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] active:scale-95 text-white text-[12.5px] font-bold shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Fanspage</span>
          </button>
        </div>

        {/* Search & Tabs */}
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                ['discover', `Jelajahi (${pages.length})`],
                [
                  'mine',
                  `Fanspage Saya (${pages.filter((p) => p.isOwner).length})`,
                ],
                [
                  'liked',
                  `Disukai (${
                    pages.filter((p) => p.isLiked || p.isFollowing).length
                  })`,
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

          <div className="relative flex-1 max-w-[260px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Fanspage..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full bg-slate-100 border border-transparent focus:border-[#1877f2] focus:bg-white text-[12.5px] outline-none"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {PAGE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1 rounded-lg text-[11.5px] font-semibold shrink-0 cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[#e7f3ff] text-[#1877f2]'
                  : 'bg-slate-50 hover:bg-slate-100 text-[#65676b]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Pages Grid */}
      {loading ? (
        <ContentGridSkeleton columns="two" variant="cover" />
      ) : filteredPages.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-10 text-center space-y-2.5 animate-card-enter">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#f97316] mx-auto flex items-center justify-center">
            <Flag className="w-6 h-6" />
          </div>
          <div className="text-[14.5px] font-bold text-[#1d2129]">
            Belum ada Fanspage yang cocok
          </div>
          <p className="text-[12.5px] text-[#65676b] max-w-[340px] mx-auto">
            Buat Fanspage baru untuk brand, komunitas, atau portofolio Anda dan
            simpan langsung ke MongoDB.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1877f2] text-white text-[12.5px] font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Fanspage Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredPages.map((pg) => (
            <div
              key={pg.id}
              className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 animate-card-enter"
            >
              <button
                type="button"
                onClick={() => setSelectedPageId(pg.id)}
                className="relative h-[108px] w-full bg-slate-200 text-left cursor-pointer group overflow-hidden"
              >
                <img
                  src={pg.coverImage}
                  alt={pg.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {pg.serverName && (
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-semibold">
                    {pg.serverName}
                  </span>
                )}
              </button>

              <div className="p-3.5 pt-0 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-end gap-2.5 -mt-6 relative mb-2">
                    <img
                      src={pg.avatar}
                      alt={pg.name}
                      className="w-13 h-13 rounded-full border-3 border-white shadow-sm object-cover bg-white shrink-0"
                    />
                    <span className="px-2 py-0.5 rounded-md bg-orange-50 text-[#ea580c] text-[10.5px] font-bold mb-1">
                      {pg.category}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPageId(pg.id)}
                    className="text-left group cursor-pointer"
                  >
                    <h3 className="text-[14.5px] font-extrabold text-[#1d2129] group-hover:text-[#1877f2] transition-colors line-clamp-1">
                      {pg.name}
                    </h3>
                  </button>
                  <div className="text-[11.5px] text-[#65676b]">
                    @{pg.username} · {pg.likesCount} suka · {pg.followersCount}{' '}
                    pengikut
                  </div>
                  {pg.description && (
                    <p className="text-[12px] text-[#4b4f56] mt-1.5 line-clamp-2">
                      {pg.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={busyPageId === pg.id}
                    onClick={() => handleToggleAction(pg.id, 'toggle_like')}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] font-bold cursor-pointer transition-colors ${
                      pg.isLiked
                        ? 'bg-[#e7f3ff] text-[#1877f2]'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{pg.isLiked ? 'Disukai' : 'Sukai'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPageId(pg.id)}
                    className="flex-1 py-1.5 rounded-lg bg-[#1877f2] hover:bg-[#166fe5] text-white text-[12px] font-bold cursor-pointer transition-colors"
                  >
                    Kunjungi
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
