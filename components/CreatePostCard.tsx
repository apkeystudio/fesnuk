'use client';

import React, { useState } from 'react';
import { AudienceType, User } from '@/lib/types';
import { makeIllustration } from '@/lib/avatar';

interface CreatePostCardProps {
  currentUser: User;
  friends: User[];
  isModalOpen: boolean;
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
    url: makeIllustration('Golden Hour', 'Evening walk around Dhaka', '#ea580c', '#4c1d95'),
  },
  {
    label: 'Gaming Setup',
    url: makeIllustration('Night Setup', 'Dual monitor · Mechanical RGB', '#0f172a', '#2563eb'),
  },
  {
    label: 'Coffee & Code',
    url: makeIllustration('Coffee & Code', 'Building Fesnuk in Next.js', '#422006', '#0f766e'),
  },
];

export default function CreatePostCard({
  currentUser,
  friends,
  isModalOpen,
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

  return (
    <>
      {/* Classic Create Post Card */}
      <div className="bg-white border border-[#dddfe2] rounded-[3px] overflow-hidden">
        <div className="bg-[#f5f6f7] border-b border-[#dddfe2] px-3 py-1.5 text-[12px] font-bold text-[#4b4f56]">
          Create Post
        </div>

        <div className="p-3 flex items-center gap-2.5 border-b border-[#ebedf0]">
          <img
            src={currentUser.avatar}
            alt={currentUser.name}
            className="w-10 h-10 rounded-full object-cover shrink-0"
          />
          <button
            type="button"
            onClick={onOpenModal}
            className="flex-1 text-left text-[14px] text-[#8d949e] hover:text-[#606770] py-2 cursor-text"
          >
            What&apos;s on your mind, {currentUser.firstName}?
          </button>
        </div>

        <div className="px-2.5 py-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setShowPhotoTools(true);
              onOpenModal();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f6f7] hover:bg-[#ebedf0] text-[12px] font-semibold text-[#4b4f56] cursor-pointer"
          >
            <span className="text-[#45bd62] text-[14px]">🖼️</span>
            <span>Photo/Video</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowTagTools(true);
              onOpenModal();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f6f7] hover:bg-[#ebedf0] text-[12px] font-semibold text-[#4b4f56] cursor-pointer"
          >
            <span className="text-[#1877f2] text-[14px]">🏷️</span>
            <span>Tag Friends</span>
          </button>

          <button
            type="button"
            onClick={onOpenModal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f6f7] hover:bg-[#ebedf0] text-[12px] font-semibold text-[#4b4f56] cursor-pointer"
          >
            <span className="text-[#f7b125] text-[14px]">😊</span>
            <span>Feeling/Activity</span>
          </button>

          <button
            type="button"
            onClick={onOpenModal}
            className="inline-flex items-center justify-center w-8 h-7 rounded-full bg-[#f5f6f7] hover:bg-[#ebedf0] text-[12px] font-bold text-[#606770] cursor-pointer"
            title="More options"
          >
            •••
          </button>
        </div>
      </div>

      {/* Rich Create Post Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-[500px] bg-white rounded-[4px] border border-[#dddfe2] shadow-2xl overflow-hidden"
          >
            <div className="bg-[#f5f6f7] border-b border-[#dddfe2] px-4 py-2.5 flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#1d2129]">Create Post</h3>
              <button
                type="button"
                onClick={onCloseModal}
                className="w-7 h-7 rounded-full hover:bg-[#e4e6eb] flex items-center justify-center text-[#606770] font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto">
              {/* Author + Audience */}
              <div className="flex items-center gap-2.5">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <div className="text-[13px] font-bold text-[#1d2129]">
                    {currentUser.name}
                    {feeling && (
                      <span className="font-normal text-[#606770]"> — is {feeling}</span>
                    )}
                    {taggedFriends.length > 0 && (
                      <span className="font-normal text-[#606770]">
                        {' '}
                        with <strong>{taggedFriends.join(', ')}</strong>
                      </span>
                    )}
                  </div>
                  <select
                    value={audience}
                    onChange={(e) => setAudience(e.target.value as AudienceType)}
                    className="mt-0.5 text-[11px] font-semibold bg-[#f5f6f7] border border-[#ccd0d5] rounded-[2px] px-1.5 py-0.5 text-[#4b4f56]"
                  >
                    <option value="Public">🌎 Public</option>
                    <option value="Friends">👥 Friends</option>
                    <option value="Only Me">🔒 Only Me</option>
                  </select>
                </div>
              </div>

              {/* Text Area */}
              <textarea
                rows={4}
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`What's on your mind, ${currentUser.firstName}?`}
                className="w-full text-[15px] text-[#1d2129] placeholder-[#8d949e] resize-none focus:outline-none"
              />

              {/* Image Preview */}
              {image && (
                <div className="relative rounded-[3px] overflow-hidden border border-[#dddfe2]">
                  <img
                    src={image}
                    alt="Post attachment"
                    className="w-full max-h-[260px] object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImage('')}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/65 text-white text-[12px] font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Photo Picker Tools */}
              {showPhotoTools && (
                <div className="p-2.5 rounded-[3px] border border-[#dddfe2] bg-[#f5f6f7] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[#4b4f56]">
                      Add Photo
                    </span>
                    <label className="px-2.5 py-1 text-[11px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] rounded-[2px] cursor-pointer">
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
                        className="px-2 py-1 text-[11px] bg-white border border-[#ccd0d5] hover:bg-[#ebedf0] rounded-[2px] cursor-pointer"
                      >
                        + {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Feeling Picker */}
              <div className="flex items-center gap-2 text-[12px]">
                <span className="font-semibold text-[#606770]">Feeling/Activity:</span>
                <select
                  value={feeling}
                  onChange={(e) => setFeeling(e.target.value)}
                  className="flex-1 px-2 py-1 border border-[#ccd0d5] rounded-[2px] bg-white text-[12px]"
                >
                  <option value="">None</option>
                  {FEELING_OPTIONS.filter(Boolean).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tag Friends */}
              {showTagTools && (
                <div className="p-2.5 rounded-[3px] border border-[#dddfe2] bg-[#f5f6f7]">
                  <div className="text-[12px] font-bold text-[#4b4f56] mb-1.5">
                    Tag Friends
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {friends.map((f) => {
                      const active = taggedFriends.includes(f.name);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => toggleTagFriend(f.name)}
                          className={`px-2 py-1 text-[11px] rounded-[2px] border cursor-pointer ${
                            active
                              ? 'bg-[#4267b2] text-white border-[#29487d]'
                              : 'bg-white text-[#1d2129] border-[#ccd0d5]'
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
              <div className="flex items-center justify-between px-3 py-2 border border-[#dddfe2] rounded-[3px]">
                <span className="text-[12px] font-bold text-[#4b4f56]">
                  Add to your post
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPhotoTools((p) => !p)}
                    className="px-2 py-1 rounded-[2px] hover:bg-[#f5f6f7] text-[13px] cursor-pointer"
                    title="Photo/Video"
                  >
                    🖼️ Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTagTools((p) => !p)}
                    className="px-2 py-1 rounded-[2px] hover:bg-[#f5f6f7] text-[13px] cursor-pointer"
                    title="Tag Friends"
                  >
                    🏷️ Tag
                  </button>
                </div>
              </div>
            </div>

            <div className="px-4 py-2.5 bg-[#f5f6f7] border-t border-[#dddfe2] flex justify-end gap-2">
              <button
                type="button"
                onClick={onCloseModal}
                className="px-3 py-1.5 text-[12px] font-bold text-[#4b4f56] bg-white border border-[#ccd0d5] rounded-[2px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!text.trim() && !image}
                className="px-5 py-1.5 text-[12px] font-bold text-white bg-[#4267b2] hover:bg-[#365899] disabled:opacity-50 rounded-[2px] cursor-pointer"
              >
                Post
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
