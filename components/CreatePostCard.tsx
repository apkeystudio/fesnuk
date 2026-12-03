'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Image as ImageIcon, Smile, Tag, Users, X } from 'lucide-react';
import { AudienceType, User } from '@/lib/types';
import { makeIllustration } from '@/lib/avatar';

interface CreatePostCardProps {
  currentUser: User;
  friends: User[];
  isModalOpen: boolean;
  hideInlineCard?: boolean;
  onOpenModal: () => void;
  onCloseModal: () => void;
  onCreatePost: (payload: {
    text: string;
    image?: string;
    feeling?: string;
    taggedFriends?: string[];
    audience: AudienceType;
  }) => void;
}

const FEELING_OPTIONS = [
  '',
  'feeling happy 😊',
  'feeling excited 🎮',
  'feeling blessed ✨',
  'drinking coffee ☕',
  'listening to music 🎧',
  'playing Valorant 🔥',
];

const SAMPLE_PHOTOS = [
  {
    label: 'Sunset Campus',
    url: makeIllustration(
      'Golden Hour',
      'Evening walk around Dhaka',
      '#ea580c',
      '#4c1d95'
    ),
  },
  {
    label: 'Gaming Setup',
    url: makeIllustration(
      'Night Setup',
      'Dual monitor · Mechanical RGB',
      '#0f172a',
      '#2563eb'
    ),
  },
  {
    label: 'Coffee & Code',
    url: makeIllustration(
      'Coffee & Code',
      'Building Fesnuk in Next.js',
      '#422006',
      '#0f766e'
    ),
  },
];

export default function CreatePostCard({
  currentUser,
  friends,
  isModalOpen,
  hideInlineCard = false,
  onOpenModal,
  onCloseModal,
  onCreatePost,
}: CreatePostCardProps) {
  const [text, setText] = useState('');
  const [image, setImage] = useState<string>('');
  const [feeling, setFeeling] = useState('');
  const [taggedFriends, setTaggedFriends] = useState<string[]>([]);
  const [audience, setAudience] = useState<AudienceType>('Public');
  const [showPhotoTools, setShowPhotoTools] = useState(false);
  const [showTagTools, setShowTagTools] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!isModalOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isModalOpen, onCloseModal]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleTagFriend = (name: string) => {
    setTaggedFriends((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !image) return;
    onCreatePost({
      text: text.trim(),
      image: image || undefined,
      feeling: feeling || undefined,
      taggedFriends: taggedFriends.length > 0 ? taggedFriends : undefined,
      audience,
    });
    setText('');
    setImage('');
    setFeeling('');
    setTaggedFriends([]);
    setShowPhotoTools(false);
    setShowTagTools(false);
    onCloseModal();
  };

  const modalMarkup =
    isModalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) onCloseModal();
            }}
            className="fixed inset-0 z-[100] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 animate-backdrop-enter"
          >
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-[520px] max-h-[90vh] flex flex-col bg-white rounded-2xl border border-slate-200/90 shadow-2xl overflow-hidden animate-modal-enter"
            >
              <div className="bg-white border-b border-slate-100 px-5 py-3.5 flex items-center justify-between shrink-0">
                <h3 className="text-[16px] font-bold text-[#1d2129]">
                  Buat Postingan
                </h3>
                <button
                  type="button"
                  onClick={onCloseModal}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer transition-colors"
                  aria-label="Tutup modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-3.5 flex-1 min-h-0 overflow-y-auto">
                {/* Author + Audience */}
                <div className="flex items-center gap-3">
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                  <div>
                    <div className="text-[13.5px] font-bold text-[#1d2129]">
                      {currentUser.name}
                      {feeling && (
                        <span className="font-normal text-[#65676b]">
                          {' '}
                          — {feeling}
                        </span>
                      )}
                      {taggedFriends.length > 0 && (
                        <span className="font-normal text-[#65676b]">
                          {' '}
                          bersama <strong>{taggedFriends.join(', ')}</strong>
                        </span>
                      )}
                    </div>
                    <select
                      value={audience}
                      onChange={(e) => setAudience(e.target.value as AudienceType)}
                      className="mt-1 text-[11.5px] font-semibold bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5 text-slate-700 outline-none focus:border-[#1877f2]"
                    >
                      <option value="Public">🌎 Public</option>
                      <option value="Friends">👥 Friends</option>
                      <option value="Only Me">🔒 Only Me</option>
                    </select>
                  </div>
                </div>

                {/* Text Area */}
                <textarea
                  ref={textareaRef}
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={`Apa yang sedang Anda pikirkan, ${currentUser.firstName}?`}
                  className="w-full text-[15px] leading-relaxed text-[#1d2129] placeholder:text-slate-400 resize-none focus:outline-none"
                />

                {/* Image Preview */}
                {image && (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200">
                    <img
                      src={image}
                      alt="Post attachment"
                      className="w-full max-h-[260px] object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setImage('')}
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/65 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Photo Picker Tools */}
                {showPhotoTools && (
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-slate-700">
                        Tambahkan Foto
                      </span>
                      <label className="px-3 py-1 text-[11.5px] font-semibold text-white bg-[#1877f2] hover:bg-[#166fe5] rounded-lg cursor-pointer transition-colors">
                        Upload File
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SAMPLE_PHOTOS.map((s) => (
                        <button
                          key={s.label}
                          type="button"
                          onClick={() => setImage(s.url)}
                          className="px-2.5 py-1 text-[11.5px] bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors"
                        >
                          + {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Feeling Picker */}
                <div className="flex items-center gap-2 text-[12px]">
                  <span className="font-semibold text-slate-600 shrink-0">
                    Perasaan / Aktivitas:
                  </span>
                  <select
                    value={feeling}
                    onChange={(e) => setFeeling(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-[12px] outline-none focus:bg-white focus:border-[#1877f2]"
                  >
                    <option value="">Tidak ada</option>
                    {FEELING_OPTIONS.filter(Boolean).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tag Friends */}
                {showTagTools && (
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="text-[12px] font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#1877f2]" />
                      <span>Tandai Teman</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {friends.map((f) => {
                        const active = taggedFriends.includes(f.name);
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => toggleTagFriend(f.name)}
                            className={`px-2.5 py-1 text-[11.5px] font-medium rounded-lg border cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#1877f2] text-white border-[#1877f2]'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {f.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Add to Your Post Bar */}
                <div className="flex items-center justify-between px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white">
                  <span className="text-[12.5px] font-semibold text-slate-700">
                    Tambahkan ke postingan
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowPhotoTools((p) => !p)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors ${
                        showPhotoTools
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <ImageIcon className="w-4 h-4 text-[#45bd62]" />
                      <span>Foto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTagTools((p) => !p)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors ${
                        showTagTools
                          ? 'bg-blue-50 text-[#1877f2]'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Tag className="w-4 h-4 text-[#1877f2]" />
                      <span>Tag</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onCloseModal}
                  className="px-4 py-2 text-[12.5px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!text.trim() && !image}
                  className="px-5 py-2 text-[12.5px] font-bold text-white bg-[#1877f2] hover:bg-[#166fe5] active:scale-95 disabled:opacity-50 disabled:active:scale-100 rounded-xl cursor-pointer transition-all shadow-xs"
                >
                  Posting
                </button>
              </div>
            </form>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {!hideInlineCard && (
        /* Create Post Card */
        <div className="bg-white border border-slate-200/90 rounded-xl shadow-xs overflow-hidden transition-shadow duration-200 hover:shadow-sm">
          <div className="p-3.5 flex items-center gap-3 border-b border-slate-100">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <button
              type="button"
              onClick={onOpenModal}
              className="flex-1 text-left text-[14px] text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200/75 px-4 py-2.5 rounded-full cursor-pointer transition-colors"
            >
              Apa yang sedang Anda pikirkan, {currentUser.firstName}?
            </button>
          </div>

          <div className="px-3 py-2 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowPhotoTools(true);
                onOpenModal();
              }}
              className="inline-flex items-center justify-center gap-2 py-2 rounded-xl hover:bg-slate-100 text-[12.5px] font-semibold text-slate-600 cursor-pointer transition-colors"
            >
              <ImageIcon className="w-4 h-4 text-[#45bd62]" />
              <span>Foto/Video</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowTagTools(true);
                onOpenModal();
              }}
              className="inline-flex items-center justify-center gap-2 py-2 rounded-xl hover:bg-slate-100 text-[12.5px] font-semibold text-slate-600 cursor-pointer transition-colors"
            >
              <Tag className="w-4 h-4 text-[#1877f2]" />
              <span>Tandai Teman</span>
            </button>

            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center justify-center gap-2 py-2 rounded-xl hover:bg-slate-100 text-[12.5px] font-semibold text-slate-600 cursor-pointer transition-colors"
            >
              <Smile className="w-4 h-4 text-[#f7b125]" />
              <span>Perasaan</span>
            </button>
          </div>
        </div>
      )}

      {modalMarkup}
    </>
  );
}
