'use client';

import React, { useState } from 'react';
import { Post, ReactionType, User } from '@/lib/types';
import { REACTION_LIST, ReactionBadge } from './Icons';

interface PostCardProps {
  post: Post;
  currentUser: User;
  onReact: (postId: string, reaction: ReactionType) => void;
  onComment: (postId: string, text: string) => void;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onShare: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onAuthorClick: (userId: string) => void;
  onGroupClick?: (groupName: string) => void;
}

export default function PostCard({
  post,
  currentUser,
  onReact,
  onComment,
  onToggleCommentLike,
  onShare,
  onToggleSave,
  onDeletePost,
  onAuthorClick,
  onGroupClick,
}: PostCardProps) {
  const [showReactionTray, setShowReactionTray] = useState(false);
  const [showComments, setShowComments] = useState(post.comments.length > 0);
  const [commentText, setCommentText] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [sharedToast, setSharedToast] = useState(false);

  const totalReactions = Object.values(post.reactions).reduce((a, b) => a + b, 0);
  const activeReactions = (Object.entries(post.reactions) as [ReactionType, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const myReactionObj = post.myReaction
    ? REACTION_LIST.find((r) => r.type === post.myReaction)
    : null;

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onComment(post.id, commentText.trim());
    setCommentText('');
    setShowComments(true);
  };

  const handleShareClick = () => {
    onShare(post.id);
    setSharedToast(true);
    setTimeout(() => setSharedToast(false), 2200);
  };

  return (
    <article className="bg-white border border-slate-200/90 rounded-xl shadow-xs transition-shadow duration-200 hover:shadow-sm animate-card-enter">
      {/* Post Header */}
      <div className="p-3 pb-2 flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onAuthorClick(post.authorId)}
            className="shrink-0 cursor-pointer"
          >
            <img
              src={post.authorAvatar}
              alt={post.authorName}
              className="w-10 h-10 rounded-full object-cover border border-[#dddfe2]"
            />
          </button>

          <div className="min-w-0">
            <div className="text-[13px] leading-[17px] text-[#1d2129] flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => onAuthorClick(post.authorId)}
                className="font-bold text-[#365899] hover:underline cursor-pointer"
              >
                {post.authorName}
              </button>

              {post.groupName && (
                <>
                  <span className="text-[#606770] text-[10px]">▶</span>
                  <button
                    type="button"
                    onClick={() => onGroupClick?.(post.groupName!)}
                    className="font-bold text-[#365899] hover:underline cursor-pointer"
                  >
                    {post.groupName}
                  </button>
                  {post.groupBangla && (
                    <span className="text-[#365899] font-normal">
                      : {post.groupBangla}
                    </span>
                  )}
                </>
              )}

              {post.feeling && (
                <span className="text-[#606770] font-normal">is {post.feeling}</span>
              )}

              {post.taggedFriends && post.taggedFriends.length > 0 && (
                <span className="text-[#606770] font-normal">
                  with <strong className="text-[#365899]">{post.taggedFriends.join(', ')}</strong>
                </span>
              )}
            </div>

            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#616770]">
              <span>{post.createdAtLabel}</span>
              <span>·</span>
              <span title={`Audience: ${post.audience}`}>
                {post.audience === 'Public'
                  ? '🌎'
                  : post.audience === 'Friends'
                  ? '👥'
                  : '🔒'}
              </span>
              {post.isSaved && (
                <span className="ml-1 px-1.5 py-0.2 rounded-[2px] bg-[#edf2fa] text-[#365899] font-semibold">
                  Saved
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ... Post Options */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowMenu((p) => !p)}
            className="w-7 h-7 rounded-full hover:bg-[#f2f3f5] text-[#606770] font-bold flex items-center justify-center cursor-pointer"
            aria-label="Post options"
          >
            •••
          </button>

          {showMenu && (
            <div className="absolute right-0 top-7 w-[170px] bg-white border border-[#dddfe2] rounded-[3px] shadow-lg py-1 z-20 text-[12px]">
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false);
                  onToggleSave(post.id);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[#f5f6f7] cursor-pointer"
              >
                {post.isSaved ? 'Remove from Saved' : 'Save Post'}
              </button>
              {post.authorId === currentUser.id && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMenu(false);
                    onDeletePost(post.id);
                  }}
                  className="w-full px-3 py-1.5 text-left text-[#dc2626] hover:bg-[#fef2f2] cursor-pointer"
                >
                  Delete Post
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post Body */}
      {post.text && (
        <div className="px-3 pb-2.5 text-[14px] leading-[19px] text-[#1d2129] whitespace-pre-line">
          {post.text}
        </div>
      )}

      {/* Post Image */}
      {post.image && (
        <div className="border-y border-[#ebedf0] bg-[#f5f6f7]">
          <img
            src={post.image}
            alt="Post media"
            className="w-full max-h-[420px] object-cover"
          />
        </div>
      )}

      {/* Embedded Shared Post */}
      {post.sharedFrom && (
        <div className="mx-3 mb-2.5 border border-[#dddfe2] rounded-[3px] overflow-hidden bg-[#f5f6f7]">
          {post.sharedFrom.image && (
            <img
              src={post.sharedFrom.image}
              alt="Shared media"
              className="w-full max-h-[240px] object-cover"
            />
          )}
          <div className="p-2.5 bg-white">
            <div className="text-[12px] font-bold text-[#365899]">
              {post.sharedFrom.authorName}
            </div>
            <div className="text-[13px] text-[#1d2129] mt-0.5">
              {post.sharedFrom.text}
            </div>
          </div>
        </div>
      )}

      {/* Reaction & Comment Counts Bar */}
      {(totalReactions > 0 || post.comments.length > 0 || post.shares > 0) && (
        <div className="mx-3 py-2 border-b border-[#ebedf0] flex items-center justify-between text-[12px] text-[#606770]">
          <div className="flex items-center gap-1.5">
            {activeReactions.length > 0 && (
              <span className="inline-flex -space-x-1">
                {activeReactions.map(([type]) => (
                  <ReactionBadge key={type} type={type} size={17} />
                ))}
              </span>
            )}
            {totalReactions > 0 && <span>{totalReactions}</span>}
          </div>

          <div className="flex items-center gap-3">
            {post.comments.length > 0 && (
              <button
                type="button"
                onClick={() => setShowComments((p) => !p)}
                className="hover:underline cursor-pointer"
              >
                {post.comments.length}{' '}
                {post.comments.length === 1 ? 'Comment' : 'Comments'}
              </button>
            )}
            {post.shares > 0 && (
              <span>
                {post.shares} {post.shares === 1 ? 'Share' : 'Shares'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Action Row: Like / Comment / Share */}
      <div className="mx-3 py-1 grid grid-cols-3 gap-1 text-[13px] font-semibold text-[#606770]">
        {/* Like + Hover Reaction Picker */}
        <div
          className="relative"
          onMouseEnter={() => setShowReactionTray(true)}
          onMouseLeave={() => setShowReactionTray(false)}
        >
          {showReactionTray && (
            <div className="absolute bottom-full left-0 pb-1.5 z-30">
              <div className="bg-white border border-[#dddfe2] rounded-full shadow-lg px-2 py-1 flex items-center gap-1.5">
                {REACTION_LIST.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => {
                      onReact(post.id, item.type);
                      setShowReactionTray(false);
                    }}
                    className="w-8 h-8 rounded-full hover:scale-125 transition-transform flex items-center justify-center text-[20px] cursor-pointer"
                    title={item.label}
                  >
                    {item.emoji}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onReact(post.id, post.myReaction || 'like')}
            className="w-full py-1.5 rounded-[2px] hover:bg-[#f2f3f5] flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ color: myReactionObj ? myReactionObj.color : '#606770' }}
          >
            <span>{myReactionObj ? myReactionObj.emoji : '👍'}</span>
            <span>{myReactionObj ? myReactionObj.label : 'Like'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowComments(true)}
          className="w-full py-1.5 rounded-[2px] hover:bg-[#f2f3f5] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>💬</span>
          <span>Comment</span>
        </button>

        <button
          type="button"
          onClick={handleShareClick}
          className="w-full py-1.5 rounded-[2px] hover:bg-[#f2f3f5] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>↗️</span>
          <span>Share</span>
        </button>
      </div>

      {sharedToast && (
        <div className="mx-3 mb-2 px-2.5 py-1 rounded-[2px] bg-[#edf2fa] text-[#365899] text-[11px] font-semibold">
          ✓ Shared to your News Feed!
        </div>
      )}

      {/* Comments Section */}
      {showComments && (
        <div className="px-3 pb-3 pt-2 border-t border-[#ebedf0] space-y-2">
          {post.comments.map((c) => (
            <div key={c.id} className="flex items-start gap-2">
              <button
                type="button"
                onClick={() => onAuthorClick(c.authorId)}
                className="shrink-0 cursor-pointer"
              >
                <img
                  src={c.authorAvatar}
                  alt={c.authorName}
                  className="w-8 h-8 rounded-full object-cover"
                />
              </button>
              <div className="flex-1 min-w-0">
                <div className="inline-block max-w-full rounded-[16px] bg-[#f2f3f5] px-3 py-1.5 text-[12.5px] leading-[17px]">
                  <button
                    type="button"
                    onClick={() => onAuthorClick(c.authorId)}
                    className="font-bold text-[#365899] hover:underline mr-1.5 cursor-pointer"
                  >
                    {c.authorName}
                  </button>
                  <span className="text-[#1d2129]">{c.text}</span>
                </div>
                <div className="mt-0.5 pl-2 flex items-center gap-2.5 text-[11px] text-[#606770]">
                  <button
                    type="button"
                    onClick={() => onToggleCommentLike(post.id, c.id)}
                    className={`hover:underline cursor-pointer ${
                      c.likedByMe ? 'font-bold text-[#1877f2]' : ''
                    }`}
                  >
                    Like {c.likes > 0 ? `(${c.likes})` : ''}
                  </button>
                  <span>·</span>
                  <span>{c.createdAtLabel}</span>
                </div>
              </div>
            </div>
          ))}

          {/* Write a Comment */}
          <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-1">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-8 h-8 rounded-full object-cover shrink-0"
            />
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 px-3 py-1.5 rounded-full bg-[#f2f3f5] border border-[#ccd0d5] text-[12.5px] text-[#1d2129] placeholder-[#8d949e] focus:outline-none focus:bg-white focus:border-[#4267b2]"
            />
          </form>
        </div>
      )}
    </article>
  );
}
