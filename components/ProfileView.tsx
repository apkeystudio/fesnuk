'use client';

import React, { useState } from 'react';
import { Post, ReactionType, User } from '@/lib/types';
import PostCard from './PostCard';

interface ProfileViewProps {
  profileUser: User;
  currentUser: User;
  allUsers: User[];
  posts: Post[];
  onUpdateBio: (bio: string) => void;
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

export default function ProfileView({
  profileUser,
  currentUser,
  allUsers,
  posts,
  onUpdateBio,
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
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState(profileUser.bio);

  const isMe = profileUser.id === currentUser.id;
  const userPosts = posts.filter((p) => p.authorId === profileUser.id);
  const photoPosts = userPosts.filter((p) => p.image);
  const friendsList = allUsers.filter((u) => u.id !== profileUser.id);

  return (
    <div className="space-y-3">
      {/* Classic Facebook Cover + Overlapping Avatar Card */}
      <div className="bg-white border border-[#dddfe2] rounded-[3px] overflow-hidden">
        <div className="relative h-[220px] sm:h-[265px] bg-[#243b6b]">
          <img
            src={profileUser.coverPhoto}
            alt={`${profileUser.name} cover`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

          {/* Profile Picture + Name */}
          <div className="absolute left-4 bottom-3 flex items-end gap-4">
            <img
              src={profileUser.avatar}
              alt={profileUser.name}
              className="w-[120px] h-[120px] sm:w-[144px] sm:h-[144px] rounded-full border-4 border-white shadow-lg object-cover bg-white translate-y-6"
            />
            <div className="pb-1 text-white drop-shadow">
              <h1 className="text-[22px] sm:text-[26px] font-bold leading-tight">
                {profileUser.name}
              </h1>
              <p className="text-[12px] text-white/90">
                {profileUser.friendsCount} friends
              </p>
            </div>
          </div>

          {!isMe && (
            <div className="absolute right-4 bottom-3 flex gap-2">
              <button
                type="button"
                onClick={() => onOpenChat(profileUser.id)}
                className="px-3 py-1.5 rounded-[2px] bg-[#f5f6f7] hover:bg-[#ebedf0] text-[#1d2129] text-[12px] font-bold border border-[#ccd0d5] cursor-pointer"
              >
                💬 Message
              </button>
            </div>
          )}
        </div>

        {/* Profile Tabs Bar */}
        <div className="pl-[148px] sm:pl-[176px] pr-3 h-[43px] bg-white border-t border-[#dddfe2] flex items-center gap-1 overflow-x-auto">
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
              className={`px-3 h-full text-[13px] font-bold border-r border-[#ebedf0] cursor-pointer ${
                tab === key
                  ? 'text-[#1d2129] border-b-2 border-b-[#4267b2]'
                  : 'text-[#365899] hover:bg-[#f5f6f7]'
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
            <div className="bg-white border border-[#dddfe2] rounded-[3px] p-3 text-[12px] space-y-2.5">
              <div className="text-[15px] font-bold text-[#1d2129] flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#4267b2] text-white flex items-center justify-center text-[11px]">
                  🌐
                </span>
                <span>Intro</span>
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
                <div>🎂 Birthday: <strong>{profileUser.birthday}</strong></div>
              </div>
            </div>

            {/* Mini Friends Grid */}
            <div className="bg-white border border-[#dddfe2] rounded-[3px] p-3">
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
        <div className="bg-white border border-[#dddfe2] rounded-[3px] p-4 space-y-3 text-[13px]">
          <h2 className="text-[16px] font-bold border-b border-[#ebedf0] pb-2">
            About {profileUser.name}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
        <div className="bg-white border border-[#dddfe2] rounded-[3px] p-4">
          <h2 className="text-[16px] font-bold mb-3">
            Friends ({friendsList.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {friendsList.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between p-2 border border-[#dddfe2] rounded-[3px]"
              >
                <button
                  type="button"
                  onClick={() => onAuthorClick(f.id)}
                  className="flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <img
                    src={f.avatar}
                    alt={f.name}
                    className="w-14 h-14 rounded-[3px] object-cover"
                  />
                  <div>
                    <div className="font-bold text-[13px] text-[#365899] hover:underline">
                      {f.name}
                    </div>
                    <div className="text-[11px] text-[#606770]">{f.location}</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChat(f.id)}
                  className="px-2.5 py-1 text-[11px] font-bold bg-[#f5f6f7] hover:bg-[#ebedf0] border border-[#ccd0d5] rounded-[2px] cursor-pointer"
                >
                  Message
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'photos' && (
        <div className="bg-white border border-[#dddfe2] rounded-[3px] p-4">
          <h2 className="text-[16px] font-bold mb-3">Photos</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <img
              src={profileUser.avatar}
              alt="Profile"
              className="w-full h-36 object-cover rounded-[3px] border border-[#dddfe2]"
            />
            <img
              src={profileUser.coverPhoto}
              alt="Cover"
              className="w-full h-36 object-cover rounded-[3px] border border-[#dddfe2]"
            />
            {photoPosts.map((p) => (
              <img
                key={p.id}
                src={p.image}
                alt="Uploaded"
                className="w-full h-36 object-cover rounded-[3px] border border-[#dddfe2]"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
