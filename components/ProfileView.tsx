'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Pencil,
  UserCheck,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react';
import {
  FriendConnectionItem,
  FriendsOverviewPayload,
  Post,
  ReactionType,
  RelationshipStatusValue,
  User,
} from '@/lib/types';
import PostCard from './PostCard';

interface ProfileViewProps {
  profileUser: User;
  currentUser: User;
  allUsers: User[];
  posts: Post[];
  friendsOverview?: FriendsOverviewPayload | null;
  friendActionBusyId?: string | null;
  onAddFriend?: (targetUserId: string) => void;
  onConfirmFriend?: (friendshipIdOrTargetId: string, isTargetId?: boolean) => void;
  onRemoveFriend?: (friendshipIdOrTargetId: string, isTargetId?: boolean) => void;
  onOpenFriendsHub?: () => void;
  onUpdateBio: (bio: string) => void;
  onUserUpdated: (user: User) => void;
  onReact: (postId: string, reaction: ReactionType) => void;
  onComment: (postId: string, text: string) => void;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onShare: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onAuthorClick: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onOpenCreatePost: () => void;
}

const RELATIONSHIP_LABELS: Record<RelationshipStatusValue, string> = {
  single: 'Single',
  in_a_relationship: 'In a relationship',
  engaged: 'Engaged',
  married: 'Married',
  complicated: "It's complicated",
  separated: 'Separated',
  divorced: 'Divorced',
  widowed: 'Widowed',
};

interface UploadApiResponse {
  url?: string;
  user?: User;
  error?: string;
}

export default function ProfileView({
  profileUser,
  currentUser,
  allUsers,
  posts,
  friendsOverview,
  friendActionBusyId,
  onAddFriend,
  onConfirmFriend,
  onRemoveFriend,
  onOpenFriendsHub,
  onUpdateBio,
  onUserUpdated,
  onReact,
  onComment,
  onToggleCommentLike,
  onShare,
  onToggleSave,
  onDeletePost,
  onAuthorClick,
  onOpenChat,
  onOpenCreatePost,
}: ProfileViewProps) {
  const [tab, setTab] = useState<'timeline' | 'about' | 'friends' | 'photos'>('timeline');
  const [friendsSubTab, setFriendsSubTab] = useState<'all' | 'mutual' | 'requests'>('all');
  const [profileFriendsRemote, setProfileFriendsRemote] = useState<{
    profileId: string;
    friends: FriendConnectionItem[];
    mutualFriends: FriendConnectionItem[];
  } | null>(null);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(profileUser.bio);
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState(profileUser.username || '');
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setStatusMessage(null);
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const [isEditOpen, setIsEditOpen] = useState(false);

  useEffect(() => {
    if (!isEditOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsEditOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isEditOpen]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalUploadingAvatar, setModalUploadingAvatar] = useState(false);
  const [modalUploadingBanner, setModalUploadingBanner] = useState(false);

  // Edit modal form states matching database columns
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDay, setBirthDay] = useState('1999-01-01');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [bio, setBio] = useState('');
  const [workplace, setWorkplace] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [education, setEducation] = useState('');
  const [currentCity, setCurrentCity] = useState('');
  const [hometown, setHometown] = useState('');
  const [website, setWebsite] = useState('');
  const [relationshipStatus, setRelationshipStatus] = useState<string>('');
  const [avatarUrlDraft, setAvatarUrlDraft] = useState('');
  const [bannerUrlDraft, setBannerUrlDraft] = useState('');

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const modalAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const modalBannerInputRef = useRef<HTMLInputElement | null>(null);

  const isMe = profileUser.id === currentUser.id;
  const userPosts = posts.filter((p) => p.authorId === profileUser.id);
  const photoPosts = userPosts.filter((p) => p.image);

  useEffect(() => {
    if (isMe) return;
    let active = true;
    fetch(`/api/friends?profileId=${encodeURIComponent(profileUser.id)}`, {
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            profileFriendsData?: {
              profileId: string;
              friends: FriendConnectionItem[];
              mutualFriends: FriendConnectionItem[];
            } | null;
          } | null
        ) => {
          if (active && data?.profileFriendsData) {
            setProfileFriendsRemote(data.profileFriendsData);
          }
        }
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isMe, profileUser.id, friendsOverview]);

  const acceptedFriendRecord = !isMe
    ? friendsOverview?.friends.find((f) => f.user.id === profileUser.id)
    : undefined;
  const incomingReqRecord = !isMe
    ? friendsOverview?.incomingRequests.find((f) => f.user.id === profileUser.id)
    : undefined;
  const sentReqRecord = !isMe
    ? friendsOverview?.sentRequests.find((f) => f.user.id === profileUser.id)
    : undefined;

  const activeProfileFriends: FriendConnectionItem[] = isMe
    ? friendsOverview?.friends || []
    : profileFriendsRemote?.profileId === profileUser.id
      ? profileFriendsRemote.friends
      : [];
  const activeMutualFriends: FriendConnectionItem[] = isMe
    ? (friendsOverview?.friends || []).filter((f) => f.mutualCount > 0)
    : profileFriendsRemote?.profileId === profileUser.id
      ? profileFriendsRemote.mutualFriends
      : [];
  const friendsList =
    activeProfileFriends.length > 0
      ? activeProfileFriends.map((f) => f.user)
      : allUsers.filter((u) => u.id !== profileUser.id);

  const openEditModal = () => {
    setModalError(null);
    setFirstName(profileUser.firstName);
    setLastName(profileUser.lastName);
    setUsername(profileUser.username || '');
    setEmail(profileUser.email);
    setPhone(profileUser.phone || '');
    setBirthDay(profileUser.birthDateIso || '1999-01-01');
    setGender(profileUser.gender === 'Female' ? 'female' : 'male');
    setBio(profileUser.rawBio ?? '');
    setWorkplace(profileUser.workplace ?? '');
    setJobTitle(profileUser.jobTitle ?? '');
    setEducation(profileUser.rawEducation ?? '');
    setCurrentCity(profileUser.rawLocation ?? '');
    setHometown(profileUser.rawHometown ?? '');
    setWebsite(profileUser.website ?? '');
    setRelationshipStatus(profileUser.relationshipStatus ?? '');
    setAvatarUrlDraft(profileUser.avatar.startsWith('http') ? profileUser.avatar : '');
    setBannerUrlDraft(
      profileUser.coverPhoto.startsWith('http') ? profileUser.coverPhoto : ''
    );
    setIsEditOpen(true);
  };

  const uploadProfileImage = async (
    file: File,
    kind: 'avatar' | 'banner',
    saveImmediately: boolean
  ): Promise<UploadApiResponse> => {
    const form = new FormData();
    form.append('file', file);
    form.append('kind', kind);
    form.append('save', saveImmediately ? 'true' : 'false');

    const res = await fetch('/api/profile/upload-image', {
      method: 'POST',
      body: form,
    });
    const data = (await res.json()) as UploadApiResponse;
    if (!res.ok) {
      throw new Error(data.error || 'Gagal mengunggah gambar.');
    }
    return data;
  };

  const handleQuickImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'avatar' | 'banner'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStatusMessage(null);
    if (kind === 'avatar') setUploadingAvatar(true);
    else setUploadingCover(true);

    try {
      const data = await uploadProfileImage(file, kind, true);
      if (data.user) {
        onUserUpdated(data.user);
      }
      showToast('success', 'Berhasil');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal mengunggah gambar.'
      );
    } finally {
      if (kind === 'avatar') setUploadingAvatar(false);
      else setUploadingCover(false);
    }
  };

  const handleModalImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'avatar' | 'banner'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setModalError(null);
    if (kind === 'avatar') setModalUploadingAvatar(true);
    else setModalUploadingBanner(true);

    try {
      const data = await uploadProfileImage(file, kind, false);
      if (data.url) {
        if (kind === 'avatar') {
          setAvatarUrlDraft(data.url);
        } else {
          setBannerUrlDraft(data.url);
        }
      }
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar.'
      );
    } finally {
      if (kind === 'avatar') setModalUploadingAvatar(false);
      else setModalUploadingBanner(false);
    }
  };

  const handleSaveFullProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setSavingProfile(true);
    try {
      const payload: Record<string, unknown> = {
        first_name: firstName,
        last_name: lastName,
        username,
        email,
        phone,
        birth_day: birthDay,
        gender,
        bio,
        workplace,
        job_title: jobTitle,
        education,
        current_city: currentCity,
        hometown,
        website,
        relationship_status: relationshipStatus || null,
      };
      if (avatarUrlDraft) payload.profile_picture = avatarUrlDraft;
      if (bannerUrlDraft) payload.banner_picture = bannerUrlDraft;

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setModalError(data.error || 'Gagal menyimpan perubahan profil.');
        return;
      }

      onUserUpdated(data.user);
      setIsEditOpen(false);
      showToast('success', 'Berhasil');
    } catch {
      setModalError('Terjadi kesalahan jaringan saat menyimpan profil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveInlineUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsernameError(null);
    setSavingUsername(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameDraft.trim().toLowerCase() }),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setUsernameError(data.error || 'Gagal memperbarui username.');
        return;
      }
      onUserUpdated(data.user);
      setEditingUsername(false);
      showToast('success', 'Berhasil');
    } catch {
      setUsernameError('Terjadi kesalahan jaringan.');
    } finally {
      setSavingUsername(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Hidden Quick File Inputs */}
      {isMe && (
        <>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => handleQuickImageUpload(e, 'banner')}
          />
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={(e) => handleQuickImageUpload(e, 'avatar')}
          />
        </>
      )}

      {/* Floating Toast Notification */}
      {statusMessage && (
        <div
          style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 60 }}
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg shadow-lg border text-[13px] font-medium flex items-center gap-2.5 ${
            statusMessage.type === 'success'
              ? 'bg-slate-900 text-white border-slate-800'
              : 'bg-rose-600 text-white border-rose-700'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-white shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Classic Facebook Cover + Overlapping Avatar Card */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden">
        <div className="relative h-[200px] sm:h-[235px] bg-[#243b6b]">
          <img
            src={profileUser.coverPhoto}
            alt={`${profileUser.name} cover`}
            className="w-full h-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />

          {/* Quick Banner Upload Button (Top-Right of Cover) */}
          {isMe && (
            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => coverInputRef.current?.click()}
              style={{ top: 12, right: 12 }}
              className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-black/65 hover:bg-black/80 text-white text-[12px] font-semibold border border-white/30 shadow-sm cursor-pointer disabled:opacity-60 transition-colors"
            >
              {uploadingCover ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
              <span>{uploadingCover ? 'Mengunggah...' : 'Ubah Banner'}</span>
            </button>
          )}

          {/* Overlapping Profile Picture */}
          <div
            style={{ bottom: -40, left: 16 }}
            className="absolute -bottom-10 left-4 z-20 shrink-0"
          >
            <div className="relative">
              <img
                src={profileUser.avatar}
                alt={profileUser.name}
                className="w-[112px] h-[112px] sm:w-[128px] sm:h-[128px] rounded-full border-4 border-white shadow-md object-cover bg-white"
              />
              {isMe && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  title="Ubah Foto Profil"
                  style={{ bottom: 4, right: 4 }}
                  className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-white hover:bg-[#f0f2f5] text-[#1d2129] border border-[#ccd0d5] shadow flex items-center justify-center cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#4267b2]" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Name, Username & Primary Action Row */}
        <div className="bg-white pl-[140px] sm:pl-[160px] pr-4 py-3 flex flex-wrap items-center justify-between gap-2 min-h-[64px]">
          <div className="min-w-0">
            <h1 className="text-[20px] sm:text-[22px] font-bold text-[#1d2129] leading-tight truncate">
              {profileUser.name}
            </h1>
            <p className="text-[12px] text-[#606770] mt-0.5">
              {profileUser.username ? `@${profileUser.username} · ` : ''}
              {isMe
                ? `${friendsOverview?.friends.length ?? profileUser.friendsCount} friends`
                : `${activeProfileFriends.length || profileUser.friendsCount} friends`}
              {!isMe && activeMutualFriends.length > 0
                ? ` · ${activeMutualFriends.length} teman yang sama`
                : ''}
            </p>
          </div>

          <div className="shrink-0 flex flex-wrap items-center gap-2">
            {isMe ? (
              <button
                type="button"
                onClick={openEditModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-[#e4e6eb] hover:bg-[#d8dadf] text-[#1d2129] text-[12px] font-bold border border-[#ccd0d5] cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <>
                {acceptedFriendRecord && (
                  <>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] bg-emerald-50 text-emerald-700 border border-emerald-200 text-[12px] font-bold">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Teman</span>
                    </span>
                    <button
                      type="button"
                      disabled={friendActionBusyId === acceptedFriendRecord.friendshipId}
                      onClick={() => onRemoveFriend?.(acceptedFriendRecord.friendshipId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-[12px] font-bold border border-slate-200 cursor-pointer disabled:opacity-60 transition-colors"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      <span>Hapus Teman</span>
                    </button>
                  </>
                )}
                {incomingReqRecord && (
                  <>
                    <button
                      type="button"
                      disabled={friendActionBusyId === incomingReqRecord.friendshipId}
                      onClick={() => onConfirmFriend?.(incomingReqRecord.friendshipId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[3px] bg-[#1877f2] hover:bg-[#166fe5] text-white text-[12px] font-bold cursor-pointer disabled:opacity-60"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Konfirmasi</span>
                    </button>
                    <button
                      type="button"
                      disabled={friendActionBusyId === incomingReqRecord.friendshipId}
                      onClick={() => onRemoveFriend?.(incomingReqRecord.friendshipId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[3px] bg-[#e4e6eb] hover:bg-[#d8dadf] text-[#1d2129] text-[12px] font-bold cursor-pointer disabled:opacity-60"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </>
                )}
                {sentReqRecord && (
                  <button
                    type="button"
                    disabled={friendActionBusyId === sentReqRecord.friendshipId}
                    onClick={() => onRemoveFriend?.(sentReqRecord.friendshipId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[3px] bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-[12px] font-bold border border-slate-200 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Batalkan Permintaan</span>
                  </button>
                )}
                {!acceptedFriendRecord && !incomingReqRecord && !sentReqRecord && (
                  <button
                    type="button"
                    disabled={friendActionBusyId === profileUser.id}
                    onClick={() => onAddFriend?.(profileUser.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-[#1877f2] hover:bg-[#166fe5] text-white text-[12px] font-bold cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>
                      {friendActionBusyId === profileUser.id
                        ? 'Mengirim...'
                        : 'Tambah Teman'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenChat(profileUser.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] bg-[#e4e6eb] hover:bg-[#d8dadf] text-[#1d2129] text-[12px] font-bold border border-[#ccd0d5] cursor-pointer transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Message</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Profile Tabs Bar */}
        <div className="px-3 h-[42px] bg-white border-t border-[#ebedf0] flex items-center gap-1 overflow-x-auto">
          {(
            [
              ['timeline', 'Timeline'],
              ['about', 'About'],
              ['friends', `Friends (${friendsList.length})`],
              ['photos', 'Photos'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 h-full text-[13px] font-bold border-r border-slate-100 cursor-pointer shrink-0 transition-colors duration-150 ${
                tab === key
                  ? 'text-[#1877f2] border-b-2 border-b-[#1877f2]'
                  : 'text-[#65676b] hover:bg-slate-50 hover:text-[#1d2129]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Contents */}
      {tab === 'timeline' && (
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-3 items-start">
          {/* Intro Card */}
          <div className="space-y-3">
            <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-3.5 text-[12px] space-y-2.5 animate-card-enter">
              <div className="flex items-center justify-between">
                <div className="text-[15px] font-bold text-[#1d2129] flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-[#4267b2] text-white flex items-center justify-center text-[11px]">
                    🌐
                  </span>
                  <span>Intro</span>
                </div>
                {isMe && (
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="text-[11px] font-semibold text-[#365899] hover:underline cursor-pointer"
                  >
                    Edit Detail
                  </button>
                )}
              </div>

              {editingBio ? (
                <div className="space-y-1.5">
                  <textarea
                    rows={2}
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    className="w-full p-1.5 border border-[#ccd0d5] rounded-[2px] text-[12px]"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingBio(false)}
                      className="px-2 py-0.5 border border-[#ccd0d5] rounded-[2px] bg-[#f5f6f7] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateBio(bioDraft);
                        setEditingBio(false);
                      }}
                      className="px-2 py-0.5 rounded-[2px] bg-[#4267b2] text-white font-bold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-[#1d2129]">{profileUser.bio}</p>
                  {isMe && (
                    <button
                      type="button"
                      onClick={() => {
                        setBioDraft(profileUser.bio);
                        setEditingBio(true);
                      }}
                      className="mt-1 text-[#365899] hover:underline text-[11px] cursor-pointer"
                    >
                      Edit Bio
                    </button>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-[#ebedf0] space-y-1.5 text-[#4b4f56]">
                <div>💼 Works at <strong>{profileUser.work}</strong></div>
                <div>🎓 Studied <strong>{profileUser.education}</strong></div>
                <div>🏠 Lives in <strong>{profileUser.location}</strong></div>
                <div>📍 From <strong>{profileUser.hometown}</strong></div>
                {profileUser.relationshipStatus && (
                  <div>
                    ❤️{' '}
                    <strong>
                      {RELATIONSHIP_LABELS[profileUser.relationshipStatus]}
                    </strong>
                  </div>
                )}
                {profileUser.website && (
                  <div className="truncate">
                    🔗{' '}
                    <a
                      href={
                        profileUser.website.startsWith('http')
                          ? profileUser.website
                          : `https://${profileUser.website}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#365899] hover:underline font-semibold"
                    >
                      {profileUser.website}
                    </a>
                  </div>
                )}
                <div>🎂 Birthday: <strong>{profileUser.birthday}</strong></div>
              </div>
            </div>

            {/* Mini Friends Grid */}
            <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-3.5 animate-card-enter">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-[14px]">Friends</span>
                <button
                  type="button"
                  onClick={() => setTab('friends')}
                  className="text-[12px] text-[#365899] hover:underline cursor-pointer"
                >
                  See All
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {friendsList.slice(0, 6).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onAuthorClick(f.id)}
                    className="text-left cursor-pointer group"
                  >
                    <img
                      src={f.avatar}
                      alt={f.name}
                      className="w-full h-[72px] object-cover rounded-[2px] border border-[#dddfe2]"
                    />
                    <div className="mt-0.5 text-[11px] font-semibold text-[#365899] group-hover:underline truncate">
                      {f.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Timeline Posts */}
          <div className="space-y-3">
            {isMe && (
              <div className="bg-white border border-[#dddfe2] rounded-[3px] p-3 flex items-center gap-2.5">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-9 h-9 rounded-full object-cover"
                />
                <button
                  type="button"
                  onClick={onOpenCreatePost}
                  className="flex-1 text-left px-3 py-2 rounded-full bg-[#f5f6f7] hover:bg-[#ebedf0] text-[13px] text-[#606770] cursor-pointer"
                >
                  Post something on your timeline, {currentUser.firstName}...
                </button>
              </div>
            )}

            {userPosts.length === 0 ? (
              <div className="bg-white border border-[#dddfe2] rounded-[3px] p-6 text-center text-[13px] text-[#606770]">
                No posts on {profileUser.firstName}&apos;s timeline yet.
              </div>
            ) : (
              userPosts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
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
        </div>
      )}

      {tab === 'about' && (
            <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 space-y-3 text-[13px] animate-card-enter">
          <div className="flex items-center justify-between border-b border-[#ebedf0] pb-2">
            <h2 className="text-[16px] font-bold">About {profileUser.name}</h2>
            {isMe && (
              <button
                type="button"
                onClick={openEditModal}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] bg-[#4267b2] hover:bg-[#365899] text-white text-[12px] font-bold cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#606770] text-[11px] font-bold uppercase">
                  Username
                </span>
                {isMe && !editingUsername && (
                  <button
                    type="button"
                    onClick={() => {
                      setUsernameError(null);
                      setUsernameDraft(profileUser.username || '');
                      setEditingUsername(true);
                    }}
                    className="text-[11px] font-semibold text-[#365899] hover:underline cursor-pointer"
                  >
                    Ubah Username
                  </button>
                )}
              </div>
              {editingUsername ? (
                <form onSubmit={handleSaveInlineUsername} className="mt-1 space-y-1.5">
                  <div className="flex items-center border border-[#ccd0d5] rounded-[2px] overflow-hidden focus-within:border-[#4267b2]">
                    <span className="px-2 py-1 bg-[#f5f6f7] text-[#606770] text-[12px] border-r border-[#ccd0d5]">
                      @
                    </span>
                    <input
                      required
                      value={usernameDraft}
                      onChange={(e) => setUsernameDraft(e.target.value)}
                      placeholder="username"
                      className="w-full px-2 py-1 text-[12px] outline-none"
                    />
                  </div>
                  {usernameError && (
                    <div className="text-[11px] text-[#b91c1c]">{usernameError}</div>
                  )}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="submit"
                      disabled={savingUsername}
                      className="px-2.5 py-1 rounded-[2px] bg-[#4267b2] text-white text-[11px] font-bold cursor-pointer disabled:opacity-60"
                    >
                      {savingUsername ? 'Menyimpan...' : 'Simpan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUsername(false);
                        setUsernameError(null);
                      }}
                      className="px-2.5 py-1 rounded-[2px] border border-[#ccd0d5] bg-[#f5f6f7] text-[11px] cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-0.5 font-medium">@{profileUser.username || '-'}</div>
              )}
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Email</div>
              <div className="mt-0.5">{profileUser.email}</div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Phone</div>
              <div className="mt-0.5">{profileUser.phone || '-'}</div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Work</div>
              <div className="mt-0.5">{profileUser.work}</div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Education</div>
              <div className="mt-0.5">{profileUser.education}</div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Current City</div>
              <div className="mt-0.5">{profileUser.location}</div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Hometown</div>
              <div className="mt-0.5">{profileUser.hometown}</div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Website</div>
              <div className="mt-0.5">{profileUser.website || '-'}</div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Relationship</div>
              <div className="mt-0.5">
                {profileUser.relationshipStatus
                  ? RELATIONSHIP_LABELS[profileUser.relationshipStatus]
                  : '-'}
              </div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Birthday</div>
              <div className="mt-0.5">{profileUser.birthday}</div>
            </div>
            <div>
              <div className="text-[#606770] text-[11px] font-bold uppercase">Gender</div>
              <div className="mt-0.5">{profileUser.gender}</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'friends' && (
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 space-y-3 animate-card-enter">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <h2 className="text-[16px] font-bold text-[#1d2129]">
              Friends ({activeProfileFriends.length})
            </h2>
            {isMe && onOpenFriendsHub && (
              <button
                type="button"
                onClick={onOpenFriendsHub}
                className="text-[12px] font-semibold text-[#1877f2] hover:underline cursor-pointer"
              >
                Kelola Semua di Halaman Friends →
              </button>
            )}
          </div>

          {/* Sub-tabs: All Friends, Mutual Friends, Add/Requests */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFriendsSubTab('all')}
              className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors ${
                friendsSubTab === 'all'
                  ? 'bg-[#e7f3ff] text-[#1877f2]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Semua Teman ({activeProfileFriends.length})
            </button>
            <button
              type="button"
              onClick={() => setFriendsSubTab('mutual')}
              className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors ${
                friendsSubTab === 'mutual'
                  ? 'bg-[#e7f3ff] text-[#1877f2]'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Teman yang Sama ({activeMutualFriends.length})
            </button>
            {isMe && (
              <button
                type="button"
                onClick={() => setFriendsSubTab('requests')}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors ${
                  friendsSubTab === 'requests'
                    ? 'bg-[#e7f3ff] text-[#1877f2]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Tambah &amp; Permintaan (
                {(friendsOverview?.incomingRequests.length || 0) +
                  (friendsOverview?.suggestions.length || 0)}
                )
              </button>
            )}
          </div>

          {friendsSubTab === 'all' && (
            activeProfileFriends.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[#65676b]">
                Belum ada teman yang terhubung.{' '}
                {isMe && (
                  <button
                    type="button"
                    onClick={() => setFriendsSubTab('requests')}
                    className="text-[#1877f2] font-semibold hover:underline cursor-pointer"
                  >
                    Tambah teman sekarang
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeProfileFriends.map((item) => (
                  <div
                    key={item.friendshipId}
                    className="flex items-center justify-between p-2.5 border border-slate-200/90 rounded-xl transition-all duration-150 hover:shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onAuthorClick(item.user.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      <img
                        src={item.user.avatar}
                        alt={item.user.name}
                        className="w-12 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-[13px] text-[#365899] hover:underline truncate">
                          {item.user.name}
                        </div>
                        <div className="text-[11px] text-[#606770]">
                          {item.mutualCount} teman yang sama
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenChat(item.user.id)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-[#f5f6f7] hover:bg-[#ebedf0] border border-[#ccd0d5] rounded-md cursor-pointer"
                      >
                        Message
                      </button>
                      {isMe && onRemoveFriend && (
                        <button
                          type="button"
                          onClick={() => onRemoveFriend(item.friendshipId)}
                          className="px-2 py-1 text-[11px] font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-md cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {friendsSubTab === 'mutual' && (
            activeMutualFriends.length === 0 ? (
              <div className="py-6 text-center text-[13px] text-[#65676b]">
                Belum ada teman yang sama untuk ditampilkan.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeMutualFriends.map((item) => (
                  <div
                    key={item.user.id}
                    className="flex items-center justify-between p-2.5 border border-slate-200/90 rounded-xl"
                  >
                    <button
                      type="button"
                      onClick={() => onAuthorClick(item.user.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      <img
                        src={item.user.avatar}
                        alt={item.user.name}
                        className="w-12 h-12 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-[13px] text-[#365899] hover:underline truncate">
                          {item.user.name}
                        </div>
                        <div className="text-[11px] text-[#1877f2]">
                          {item.mutualCount} teman yang sama
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAuthorClick(item.user.id)}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                    >
                      Lihat
                    </button>
                  </div>
                ))}
              </div>
            )
          )}

          {friendsSubTab === 'requests' && isMe && (
            <div className="space-y-3">
              {(friendsOverview?.incomingRequests.length || 0) > 0 && (
                <div className="space-y-2">
                  <div className="text-[12px] font-bold text-[#65676b] uppercase">
                    Permintaan Masuk
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {friendsOverview?.incomingRequests.map((req) => (
                      <div
                        key={req.friendshipId}
                        className="p-2.5 border border-slate-200 rounded-xl flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => onAuthorClick(req.user.id)}
                          className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                        >
                          <img
                            src={req.user.avatar}
                            alt={req.user.name}
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-bold truncate">
                              {req.user.name}
                            </div>
                            <div className="text-[11px] text-[#65676b]">
                              {req.mutualCount} teman yang sama
                            </div>
                          </div>
                        </button>
                        <div className="flex gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onConfirmFriend?.(req.friendshipId)}
                            className="px-2.5 py-1 rounded-md bg-[#1877f2] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Konfirmasi
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveFriend?.(req.friendshipId)}
                            className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 text-[11px] cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[12px] font-bold text-[#65676b] uppercase">
                  Tambah Teman Baru
                </div>
                {(friendsOverview?.suggestions.length || 0) === 0 ? (
                  <div className="text-[12.5px] text-[#65676b]">
                    Tidak ada saran teman baru saat ini.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {friendsOverview?.suggestions.map((s) => (
                      <div
                        key={s.user.id}
                        className="p-2.5 border border-slate-200 rounded-xl flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => onAuthorClick(s.user.id)}
                          className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                        >
                          <img
                            src={s.user.avatar}
                            alt={s.user.name}
                            className="w-10 h-10 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-bold truncate">
                              {s.user.name}
                            </div>
                            <div className="text-[11px] text-[#65676b]">
                              {s.mutualCount} teman yang sama
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          disabled={friendActionBusyId === s.user.id}
                          onClick={() => onAddFriend?.(s.user.id)}
                          className="px-2.5 py-1 rounded-md bg-[#e7f3ff] hover:bg-[#1877f2] text-[#1877f2] hover:text-white text-[11px] font-bold cursor-pointer shrink-0 transition-colors"
                        >
                          + Tambah
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'photos' && (
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs p-4 animate-card-enter">
          <h2 className="text-[16px] font-bold mb-3">Photos</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <img
              src={profileUser.avatar}
              alt="Profile"
              className="w-full h-36 object-cover rounded-lg border border-slate-200"
            />
            <img
              src={profileUser.coverPhoto}
              alt="Cover"
              className="w-full h-36 object-cover rounded-lg border border-slate-200"
            />
            {photoPosts.map((p) => (
              <img
                key={p.id}
                src={p.image}
                alt="Uploaded"
                className="w-full h-36 object-cover rounded-lg border border-slate-200"
              />
            ))}
          </div>
        </div>
      )}

      {/* Full Edit Profile Modal */}
      {isEditOpen &&
        isMe &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsEditOpen(false);
            }}
            className="fixed inset-0 z-[100] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 animate-backdrop-enter"
          >
            <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal-enter">
            <div className="px-4 py-3 bg-[#4267b2] text-white flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold">Edit Profile</h2>
                <p className="text-[11px] text-white/85">
                  Perbarui data akun dan detail profil Anda
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="w-7 h-7 rounded-full hover:bg-white/20 flex items-center justify-center text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSaveFullProfile}
              className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 text-[13px]"
            >
              {modalError && (
                <div className="p-2.5 rounded-[3px] bg-[#fff0f0] border border-[#f5c2c7] text-[#b91c1c] text-[12px]">
                  {modalError}
                </div>
              )}

              {/* Account Fields (User table) placed at top so Username is immediately visible */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Username
                  </label>
                  <div className="flex items-center border border-[#ccd0d5] rounded-[2px] overflow-hidden focus-within:border-[#4267b2]">
                    <span className="px-2.5 py-1.5 bg-[#f5f6f7] text-[#606770] border-r border-[#ccd0d5]">
                      @
                    </span>
                    <input
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="username"
                      className="w-full px-2.5 py-1.5 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Nama Depan
                  </label>
                  <input
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Nama Belakang
                  </label>
                  <input
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    No. Telepon
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Tanggal Lahir
                  </label>
                  <input
                    type="date"
                    value={birthDay}
                    onChange={(e) => setBirthDay(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) =>
                      setGender(e.target.value as 'male' | 'female')
                    }
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] bg-white outline-none focus:border-[#4267b2]"
                  >
                    <option value="male">Laki-laki (Male)</option>
                    <option value="female">Perempuan (Female)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Status Hubungan
                  </label>
                  <select
                    value={relationshipStatus}
                    onChange={(e) => setRelationshipStatus(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] bg-white outline-none focus:border-[#4267b2]"
                  >
                    <option value="">-- Tidak diatur --</option>
                    {Object.entries(RELATIONSHIP_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Media Upload Preview Section */}
              <div className="border border-[#dddfe2] rounded-[3px] p-3 bg-[#f5f6f7] space-y-3">
                <div className="text-[12px] font-bold text-[#1d2129]">
                  Foto Profil &amp; Sampul
                </div>

                {/* Hidden Modal Inputs */}
                <input
                  ref={modalBannerInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleModalImageUpload(e, 'banner')}
                />
                <input
                  ref={modalAvatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => handleModalImageUpload(e, 'avatar')}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Profile Picture Picker */}
                  <div className="bg-white border border-[#dddfe2] rounded-[3px] p-2.5 space-y-2">
                    <div className="text-[12px] font-semibold">
                      Foto Profil
                    </div>
                    <div className="flex items-center gap-3">
                      <img
                        src={avatarUrlDraft || profileUser.avatar}
                        alt="Preview Avatar"
                        className="w-16 h-16 rounded-full object-cover border border-[#ccd0d5] shrink-0"
                      />
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <button
                          type="button"
                          disabled={modalUploadingAvatar}
                          onClick={() => modalAvatarInputRef.current?.click()}
                          className="w-full px-2.5 py-1.5 rounded-[2px] bg-[#4267b2] hover:bg-[#365899] text-white text-[12px] font-bold cursor-pointer disabled:opacity-60"
                        >
                          {modalUploadingAvatar
                            ? 'Mengunggah...'
                            : 'Upload Foto Profil'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Banner Picture Picker */}
                  <div className="bg-white border border-[#dddfe2] rounded-[3px] p-2.5 space-y-2">
                    <div className="text-[12px] font-semibold">
                      Banner / Sampul
                    </div>
                    <div className="space-y-1.5">
                      <img
                        src={bannerUrlDraft || profileUser.coverPhoto}
                        alt="Preview Banner"
                        className="w-full h-16 rounded-[2px] object-cover border border-[#ccd0d5]"
                      />
                      <button
                        type="button"
                        disabled={modalUploadingBanner}
                        onClick={() => modalBannerInputRef.current?.click()}
                        className="w-full px-2.5 py-1.5 rounded-[2px] bg-[#42b72a] hover:bg-[#36a420] text-white text-[12px] font-bold cursor-pointer disabled:opacity-60"
                      >
                        {modalUploadingBanner
                          ? 'Mengunggah Banner...'
                          : 'Upload Banner'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                  Bio
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tulis bio singkat tentang diri Anda..."
                  className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                />
              </div>

              {/* Detail Profile Fields (UserProfile table) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Tempat Kerja (Workplace)
                  </label>
                  <input
                    value={workplace}
                    onChange={(e) => setWorkplace(e.target.value)}
                    placeholder="cth. PT Teknologi Nusantara"
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Jabatan (Job Title)
                  </label>
                  <input
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="cth. Software Engineer"
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Pendidikan (Education)
                  </label>
                  <input
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    placeholder="cth. Universitas Indonesia"
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Kota Sekarang (Current City)
                  </label>
                  <input
                    value={currentCity}
                    onChange={(e) => setCurrentCity(e.target.value)}
                    placeholder="cth. Jakarta, Indonesia"
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Kota Asal (Hometown)
                  </label>
                  <input
                    value={hometown}
                    onChange={(e) => setHometown(e.target.value)}
                    placeholder="cth. Bandung, Indonesia"
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#606770] uppercase mb-1">
                    Website
                  </label>
                  <input
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full px-2.5 py-1.5 border border-[#ccd0d5] rounded-[2px] outline-none focus:border-[#4267b2]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#ebedf0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-3 py-1.5 rounded-[2px] border border-[#ccd0d5] bg-[#f5f6f7] hover:bg-[#ebedf0] text-[#1d2129] font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    savingProfile || modalUploadingAvatar || modalUploadingBanner
                  }
                  className="px-4 py-1.5 rounded-[2px] bg-[#4267b2] hover:bg-[#365899] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}
