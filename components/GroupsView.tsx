'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Camera,
  Check,
  Database,
  Edit3,
  Globe,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { GroupItem, Post, ReactionType, User } from '@/lib/types';
import PostCard from './PostCard';
import ContentGridSkeleton from './ContentGridSkeleton';

interface GroupsViewProps {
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

const GROUP_CATEGORIES = [
  'Semua',
  'Komunitas & Hobi',
  'Teknologi & Coding',
  'Gaming',
  'Olahraga',
  'Bisnis & Karir',
  'Kuliner',
  'Fotografi & Seni',
];

const GROUP_COVERS = [
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
];

export default function GroupsView({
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
}: GroupsViewProps) {
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [fetchedGroupPosts, setFetchedGroupPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'discover' | 'joined' | 'managed'>('discover');
  const [privacyFilter, setPrivacyFilter] = useState<'All' | 'Public' | 'Private'>('All');
  const [category, setCategory] = useState('Semua');
  const [search, setSearch] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'feed' | 'members' | 'about'>('feed');
  const [busyGroupId, setBusyGroupId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Discussion composer
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState('');
  const [uploadingPostImg, setUploadingPostImg] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<GroupItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formPrivacy, setFormPrivacy] = useState<'Public' | 'Private'>('Public');
  const [formCategory, setFormCategory] = useState('Komunitas & Hobi');
  const [formLocation, setFormLocation] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formRules, setFormRules] = useState(
    'Bersikap sopan dan saling menghargai.\nDilarang spam atau promosi ilegal.\nBagikan konten yang relevan dengan topik grup.'
  );
  const [formCover, setFormCover] = useState(GROUP_COVERS[0]);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }, []);

  const loadGroups = useCallback(async () => {
    try {
      const res = await fetch('/api/groups', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        groups?: GroupItem[];
        posts?: Post[];
      };
      if (Array.isArray(data.groups)) setGroups(data.groups);
      if (Array.isArray(data.posts)) setFetchedGroupPosts(data.posts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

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
    setEditingGroup(null);
    setFormName('');
    setFormPrivacy('Public');
    setFormCategory('Komunitas & Hobi');
    setFormLocation('');
    setFormDescription('');
    setFormRules(
      'Bersikap sopan dan saling menghargai.\nDilarang spam atau promosi ilegal.\nBagikan konten yang relevan dengan topik grup.'
    );
    setFormCover(GROUP_COVERS[0]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (group: GroupItem) => {
    setEditingGroup(group);
    setFormName(group.name);
    setFormPrivacy(group.privacy);
    setFormCategory(group.category);
    setFormLocation(group.location || '');
    setFormDescription(group.description);
    setFormRules(group.rules.join('\n'));
    setFormCover(group.coverImage);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formName.trim().length < 3) {
      setFormError('Nama Grup minimal 3 karakter.');
      return;
    }
    setSavingForm(true);
    setFormError(null);

    try {
      const res = await fetch('/api/groups', {
        method: editingGroup ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingGroup ? { groupId: editingGroup.id, action: 'update' } : {}),
          name: formName.trim(),
          privacy: formPrivacy,
          category: formCategory,
          location: formLocation.trim(),
          description: formDescription.trim(),
          rules: formRules,
          coverImage: formCover.trim(),
        }),
      });
      const data = (await res.json()) as { group?: GroupItem; error?: string };
      if (!res.ok || !data.group) {
        setFormError(data.error || 'Gagal menyimpan Grup.');
        return;
      }

      const saved = data.group;
      setGroups((prev) =>
        editingGroup
          ? prev.map((g) => (g.id === saved.id ? saved : g))
          : [saved, ...prev]
      );
      setModalOpen(false);
      setSelectedGroupId(saved.id);
      showToast(
        editingGroup
          ? 'Pengaturan grup diperbarui!'
          : `Grup dibuat & disimpan ke MongoDB (${saved.serverName || 'auto'})!`
      );
    } catch {
      setFormError('Kesalahan jaringan saat menyimpan Grup.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleJoin = async (groupId: string) => {
    setBusyGroupId(groupId);
    try {
      const res = await fetch('/api/groups', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupId, action: 'toggle_join' }),
      });
      const data = (await res.json()) as { group?: GroupItem; error?: string };
      if (!res.ok) {
        if (data.error) showToast(data.error);
        return;
      }
      if (data.group) {
        const updated = data.group;
        setGroups((prev) => prev.map((g) => (g.id === groupId ? updated : g)));
        showToast(
          updated.isMember ? `Berhasil bergabung ke ${updated.name}` : `Keluar dari ${updated.name}`
        );
      }
    } finally {
      setBusyGroupId(null);
    }
  };

  const handleDeleteGroup = async (group: GroupItem) => {
    if (!confirm(`Hapus grup "${group.name}" beserta seluruh diskusinya?`)) return;
    setBusyGroupId(group.id);
    try {
      const res = await fetch(
        `/api/groups?groupId=${encodeURIComponent(group.id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        setGroups((prev) => prev.filter((g) => g.id !== group.id));
        if (selectedGroupId === group.id) setSelectedGroupId(null);
        showToast('Grup berhasil dihapus.');
      }
    } finally {
      setBusyGroupId(null);
    }
  };

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  const mergedGroupPosts = useMemo(() => {
    const byId = new Map<string, Post>();
    for (const p of fetchedGroupPosts) {
      if (p.groupId) byId.set(p.id, p);
    }
    for (const p of allPosts) {
      if (p.groupId) byId.set(p.id, p);
    }
    return Array.from(byId.values());
  }, [allPosts, fetchedGroupPosts]);

  const handleCreateGroupPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || (!postText.trim() && !postImage.trim())) return;
    setSubmittingPost(true);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: postText.trim(),
          image: postImage.trim() || undefined,
          groupId: selectedGroup.id,
          groupName: selectedGroup.name,
          audience: selectedGroup.privacy === 'Private' ? 'Friends' : 'Public',
        }),
      });
      const data = (await res.json()) as { post?: Post };
      if (res.ok && data.post) {
        const created = data.post;
        setFetchedGroupPosts((prev) => [created, ...prev]);
        onPostCreated(created);
        setPostText('');
        setPostImage('');
        showToast('Diskusi berhasil diposting ke grup!');
      }
    } finally {
      setSubmittingPost(false);
    }
  };

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter((g) => {
      if (tab === 'joined' && !g.isMember) return false;
      if (tab === 'managed' && !g.isAdmin) return false;
      if (privacyFilter !== 'All' && g.privacy !== privacyFilter) return false;
      if (category !== 'Semua' && g.category !== category) return false;
      if (
        q &&
        !g.name.toLowerCase().includes(q) &&
        !g.category.toLowerCase().includes(q) &&
        !(g.description || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [groups, tab, privacyFilter, category, search]);

  const modalPortal =
    modalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-[90] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[540px] max-h-[90vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-modal-enter">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-[#1d2129]">
                    {editingGroup ? 'Edit Pengaturan Grup' : 'Buat Grup Baru'}
                  </h3>
                  <p className="text-[11.5px] text-[#65676b]">
                    Data grup dan anggota disimpan ke MongoDB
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
                onSubmit={handleSaveGroup}
                className="flex-1 overflow-y-auto p-5 space-y-4"
              >
                {formError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[12px] font-medium">
                    {formError}
                  </div>
                )}

                <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={formCover || GROUP_COVERS[0]}
                    alt="Cover preview"
                    className="w-full h-[130px] object-cover"
                  />
                  <label className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/65 hover:bg-black/80 text-white text-[11.5px] font-semibold cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploadingCover ? 'Mengunggah...' : 'Ubah Foto Sampul'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingCover(true);
                        const url = await uploadMediaImage(file);
                        if (url) setFormCover(url);
                        setUploadingCover(false);
                      }}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  <span className="text-[11px] text-[#65676b] shrink-0">
                    Sampul Cepat:
                  </span>
                  {GROUP_COVERS.map((preset, idx) => (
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

                <div>
                  <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                    Nama Grup *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Contoh: Komunitas React & Next.js Indonesia"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Privasi *
                    </label>
                    <select
                      value={formPrivacy}
                      onChange={(e) =>
                        setFormPrivacy(
                          e.target.value === 'Private' ? 'Private' : 'Public'
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2] bg-white"
                    >
                      <option value="Public">Publik (Semua orang dapat melihat)</option>
                      <option value="Private">Privat (Khusus anggota)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                      Kategori
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2] bg-white"
                    >
                      {GROUP_CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                    Lokasi / Kota
                  </label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="Indonesia / Jakarta / Online"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                    Deskripsi Grup
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Jelaskan tujuan dan topik diskusi grup ini..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] outline-none focus:border-[#1877f2] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#1d2129] mb-1">
                    Aturan Grup (1 aturan per baris)
                  </label>
                  <textarea
                    rows={3}
                    value={formRules}
                    onChange={(e) => setFormRules(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[12.5px] outline-none focus:border-[#1877f2] resize-none"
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
                    disabled={savingForm || uploadingCover}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1877f2] hover:bg-[#166fe5] disabled:opacity-60 text-white text-[13px] font-bold cursor-pointer"
                  >
                    {savingForm && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{editingGroup ? 'Simpan Perubahan' : 'Buat Grup'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )
      : null;

  // Group Detail View
  if (selectedGroup) {
    const postsForGroup = mergedGroupPosts.filter(
      (p) => p.groupId === selectedGroup.id
    );
    const canViewDiscussion =
      selectedGroup.privacy === 'Public' || selectedGroup.isMember;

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
          onClick={() => setSelectedGroupId(null)}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1877f2] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke semua Grup</span>
        </button>

        {/* Hero Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden animate-card-enter">
          <div className="relative h-[190px] sm:h-[220px] bg-slate-200">
            <img
              src={selectedGroup.coverImage}
              alt={selectedGroup.name}
              className="w-full h-full object-cover"
            />
            {selectedGroup.serverName && (
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 text-white text-[10.5px] font-semibold backdrop-blur-xs">
                <Database className="w-3 h-3" />
                MongoDB · {selectedGroup.serverName}
              </span>
            )}
          </div>

          <div className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[20px] font-extrabold text-[#1d2129] leading-tight">
                  {selectedGroup.name}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#65676b] mt-1">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    {selectedGroup.privacy === 'Private' ? (
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                    ) : (
                      <Globe className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    {selectedGroup.privacy === 'Private'
                      ? 'Grup Privat'
                      : 'Grup Publik'}
                  </span>
                  <span>·</span>
                  <span>{selectedGroup.membersCount} anggota</span>
                  <span>·</span>
                  <span>{selectedGroup.category}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedGroup.ownerId !== currentUser.id && (
                  <button
                    type="button"
                    disabled={busyGroupId === selectedGroup.id}
                    onClick={() => handleToggleJoin(selectedGroup.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-bold cursor-pointer transition-all ${
                      selectedGroup.isMember
                        ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                        : 'bg-[#1877f2] hover:bg-[#166fe5] text-white'
                    }`}
                  >
                    {selectedGroup.isMember ? (
                      <>
                        <LogOut className="w-4 h-4" />
                        <span>Keluar Grup</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>Gabung Grup</span>
                      </>
                    )}
                  </button>
                )}

                {selectedGroup.isAdmin && (
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedGroup)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[12.5px] font-bold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Kelola</span>
                  </button>
                )}

                {selectedGroup.ownerId === currentUser.id && (
                  <button
                    type="button"
                    onClick={() => handleDeleteGroup(selectedGroup)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[12.5px] font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Member avatars preview */}
            {selectedGroup.membersPreview.length > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <div className="flex -space-x-2">
                  {selectedGroup.membersPreview.slice(0, 6).map((m) => (
                    <img
                      key={m.userId}
                      src={m.avatar}
                      alt={m.name}
                      title={m.name}
                      className="w-7 h-7 rounded-full border-2 border-white object-cover"
                    />
                  ))}
                </div>
                <span className="text-[11.5px] text-[#65676b]">
                  Admin: <strong>{selectedGroup.ownerName}</strong>
                </span>
              </div>
            )}

            <div className="mt-4 pt-2 border-t border-slate-100 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDetailTab('feed')}
                className={`px-4 py-2 rounded-lg text-[13px] font-bold cursor-pointer transition-colors ${
                  detailTab === 'feed'
                    ? 'bg-[#e7f3ff] text-[#1877f2]'
                    : 'text-[#65676b] hover:bg-slate-100'
                }`}
              >
                Diskusi ({postsForGroup.length})
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('members')}
                className={`px-4 py-2 rounded-lg text-[13px] font-bold cursor-pointer transition-colors ${
                  detailTab === 'members'
                    ? 'bg-[#e7f3ff] text-[#1877f2]'
                    : 'text-[#65676b] hover:bg-slate-100'
                }`}
              >
                Anggota ({selectedGroup.membersCount})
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
                Tentang & Aturan
              </button>
            </div>
          </div>
        </div>

        {detailTab === 'members' ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-2.5 animate-card-enter">
            <h3 className="text-[14.5px] font-bold text-[#1d2129]">
              Anggota Grup
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selectedGroup.membersPreview.map((m) => (
                <div
                  key={m.userId}
                  className="p-3 rounded-xl border border-slate-200/80 flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onAuthorClick(m.userId)}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                  >
                    <img
                      src={m.avatar}
                      alt={m.name}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[#1d2129] truncate hover:text-[#1877f2]">
                        {m.name}
                      </div>
                      <span
                        className={`inline-block text-[10.5px] font-bold px-2 py-0.5 rounded-full ${
                          m.role === 'admin'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.role === 'admin' ? 'Admin Grup' : 'Anggota'}
                      </span>
                    </div>
                  </button>
                  {m.userId !== currentUser.id && (
                    <button
                      type="button"
                      onClick={() => onOpenChat(m.userId)}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
                      title="Kirim pesan"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : detailTab === 'about' ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-4 animate-card-enter">
            <div>
              <h3 className="text-[15px] font-bold text-[#1d2129] mb-1.5">
                Tentang Grup Ini
              </h3>
              <p className="text-[13px] text-[#4b4f56] leading-relaxed whitespace-pre-wrap">
                {selectedGroup.description || 'Belum ada deskripsi grup.'}
              </p>
            </div>
            {selectedGroup.location && (
              <div className="flex items-center gap-2 text-[13px] text-[#4b4f56]">
                <MapPin className="w-4 h-4 text-[#1877f2]" />
                <span>Lokasi: {selectedGroup.location}</span>
              </div>
            )}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#1d2129]">
                <ShieldCheck className="w-4 h-4 text-[#1877f2]" />
                <span>Aturan Grup</span>
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-[13px] text-[#4b4f56]">
                {selectedGroup.rules.map((rule, i) => (
                  <li key={`${i}-${rule}`}>{rule}</li>
                ))}
              </ol>
            </div>
          </div>
        ) : !canViewDiscussion ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-8 text-center space-y-2.5 animate-card-enter">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-[15px] font-bold text-[#1d2129]">
              Grup ini bersifat Privat
            </h3>
            <p className="text-[12.5px] text-[#65676b] max-w-[340px] mx-auto">
              Gabung ke grup ini terlebih dahulu untuk melihat diskusi dan ikut
              berkontribusi bersama anggota lainnya.
            </p>
            <button
              type="button"
              onClick={() => handleToggleJoin(selectedGroup.id)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1877f2] hover:bg-[#166fe5] text-white text-[13px] font-bold cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Gabung Grup Sekarang</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {selectedGroup.isMember && (
              <form
                onSubmit={handleCreateGroupPost}
                className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                  <textarea
                    rows={2}
                    value={postText}
                    onChange={(e) => setPostText(e.target.value)}
                    placeholder={`Tulis sesuatu di grup ${selectedGroup.name}...`}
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
                    <span>{uploadingPostImg ? 'Mengunggah...' : 'Foto Diskusi'}</span>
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
                    <span>Posting ke Grup</span>
                  </button>
                </div>
              </form>
            )}

            {postsForGroup.length === 0 ? (
              <div className="bg-white border border-slate-200/90 rounded-xl p-8 text-center text-[13px] text-[#65676b]">
                Belum ada diskusi di grup ini. Mulai percakapan pertama!
              </div>
            ) : (
              postsForGroup.map((post) => (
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
            <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1877f2] to-[#2563eb] text-white flex items-center justify-center shadow-xs shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-[17px] font-extrabold text-[#1d2129] leading-tight">
                Grup & Komunitas
              </h2>
              <p className="text-[12px] text-[#65676b]">
                Forum diskusi publik dan privat · Tersimpan di MongoDB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877f2] hover:bg-[#166fe5] active:scale-95 text-white text-[12.5px] font-bold shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Grup</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                ['discover', `Temukan (${groups.length})`],
                [
                  'joined',
                  `Diikuti (${groups.filter((g) => g.isMember).length})`,
                ],
                [
                  'managed',
                  `Dikelola (${groups.filter((g) => g.isAdmin).length})`,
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

          <div className="flex items-center gap-2">
            <select
              value={privacyFilter}
              onChange={(e) =>
                setPrivacyFilter(e.target.value as 'All' | 'Public' | 'Private')
              }
              className="px-2.5 py-1.5 rounded-full bg-slate-100 text-[12px] font-semibold text-slate-700 outline-none"
            >
              <option value="All">Semua Privasi</option>
              <option value="Public">Publik</option>
              <option value="Private">Privat</option>
            </select>
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari Grup..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-slate-100 border border-transparent focus:border-[#1877f2] focus:bg-white text-[12.5px] outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {GROUP_CATEGORIES.map((cat) => (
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

      {/* Groups Grid */}
      {loading ? (
        <ContentGridSkeleton columns="two" variant="cover" />
      ) : filteredGroups.length === 0 ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-10 text-center space-y-2.5 animate-card-enter">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1877f2] mx-auto flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div className="text-[14.5px] font-bold text-[#1d2129]">
            Belum ada Grup ditemukan
          </div>
          <p className="text-[12.5px] text-[#65676b] max-w-[340px] mx-auto">
            Bangun komunitas baru untuk hobi, diskusi developer, jual-beli lokal,
            atau organisasi Anda.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1877f2] text-white text-[12.5px] font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Grup Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredGroups.map((g) => (
            <div
              key={g.id}
              className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 animate-card-enter"
            >
              <button
                type="button"
                onClick={() => setSelectedGroupId(g.id)}
                className="relative h-[112px] w-full bg-slate-200 cursor-pointer group overflow-hidden text-left"
              >
                <img
                  src={g.coverImage}
                  alt={g.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10.5px] font-semibold">
                  {g.privacy === 'Private' ? (
                    <Lock className="w-3 h-3" />
                  ) : (
                    <Globe className="w-3 h-3" />
                  )}
                  {g.privacy === 'Private' ? 'Privat' : 'Publik'}
                </span>
                {g.serverName && (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-semibold">
                    {g.serverName}
                  </span>
                )}
              </button>

              <div className="p-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-[#1877f2] text-[10.5px] font-bold mb-1.5">
                    {g.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedGroupId(g.id)}
                    className="block text-left cursor-pointer group"
                  >
                    <h3 className="text-[14.5px] font-extrabold text-[#1d2129] group-hover:text-[#1877f2] transition-colors line-clamp-1">
                      {g.name}
                    </h3>
                  </button>
                  <div className="text-[11.5px] text-[#65676b] mt-0.5">
                    {g.membersCount} anggota · {g.postsPerDay} diskusi
                  </div>
                  {g.description && (
                    <p className="text-[12px] text-[#4b4f56] mt-1.5 line-clamp-2">
                      {g.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-slate-100">
                  {g.ownerId === currentUser.id ? (
                    <button
                      type="button"
                      onClick={() => setSelectedGroupId(g.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#e7f3ff] text-[#1877f2] text-[12px] font-bold cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Kelola Grup</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyGroupId === g.id}
                      onClick={() => handleToggleJoin(g.id)}
                      className={`flex-1 py-1.5 rounded-lg text-[12px] font-bold cursor-pointer transition-colors ${
                        g.isMember
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                          : 'bg-[#1877f2] hover:bg-[#166fe5] text-white'
                      }`}
                    >
                      {g.isMember ? 'Bergabung' : 'Gabung Grup'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedGroupId(g.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[12px] font-bold cursor-pointer"
                  >
                    Buka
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
