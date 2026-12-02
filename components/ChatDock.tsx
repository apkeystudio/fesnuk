'use client';

import React, { useState } from 'react';
import { ChatThread, User } from '@/lib/types';

interface ChatDockProps {
  currentUser: User;
  friends: User[];
  threads: ChatThread[];
  openChatIds: string[];
  onOpenChat: (userId: string) => void;
  onCloseChat: (userId: string) => void;
  onSendMessage: (userId: string, text: string) => void;
}

export default function ChatDock({
  currentUser,
  friends,
  threads,
  openChatIds,
  onOpenChat,
  onCloseChat,
  onSendMessage,
}: ChatDockProps) {
  const [contactsOpen, setContactsOpen] = useState(false);
  const [searchFriend, setSearchFriend] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const filteredFriends = friends.filter((f) =>
    f.name.toLowerCase().includes(searchFriend.toLowerCase())
  );

  const handleSend = (userId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = (drafts[userId] || '').trim();
    if (!text) return;
    onSendMessage(userId, text);
    setDrafts((prev) => ({ ...prev, [userId]: '' }));
  };

  return (
    <div className="fixed bottom-0 right-3 z-40 flex items-end gap-2.5 pointer-events-none">
      {/* Mini Floating Chat Windows */}
      {openChatIds.slice(-2).map((peerId) => {
        const peer = friends.find((f) => f.id === peerId);
        if (!peer) return null;
        const thread = threads.find((t) => t.userId === peerId);
        const messages = thread?.messages || [];

        return (
          <div
            key={peerId}
            className="pointer-events-auto w-[268px] bg-white border border-[#dddfe2] border-b-0 rounded-t-[4px] shadow-xl flex flex-col overflow-hidden"
          >
            {/* Classic Blue Chat Header */}
            <div className="bg-[#4267b2] text-white px-2.5 py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative shrink-0">
                  <img
                    src={peer.avatar}
                    alt={peer.name}
                    className="w-6 h-6 rounded-full object-cover"
                  />
                  {peer.isOnline && (
                    <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-[#42b72a] border border-white" />
                  )}
                </div>
                <span className="text-[12px] font-bold truncate">{peer.name}</span>
              </div>
              <button
                type="button"
                onClick={() => onCloseChat(peerId)}
                className="text-white/80 hover:text-white text-[13px] font-bold px-1 cursor-pointer"
                aria-label="Close chat"
              >
                ✕
              </button>
            </div>

            {/* Messages */}
            <div className="h-[225px] overflow-y-auto p-2.5 space-y-2 bg-[#f5f6f7]">
              {messages.length === 0 ? (
                <div className="text-center text-[11px] text-[#8d949e] pt-10">
                  Say hi to {peer.firstName}! 👋
                </div>
              ) : (
                messages.map((m) => {
                  const isMe = m.senderId === currentUser.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${
                        isMe ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[82%] px-2.5 py-1.5 rounded-[14px] text-[12px] leading-[16px] ${
                          isMe
                            ? 'bg-[#0084ff] text-white'
                            : 'bg-[#e4e6eb] text-[#1d2129]'
                        }`}
                      >
                        {m.text}
                      </div>
                      <span className="text-[9px] text-[#8d949e] mt-0.5 px-1">
                        {m.timeLabel}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => handleSend(peerId, e)}
              className="border-t border-[#dddfe2] bg-white p-1.5 flex items-center gap-1"
            >
              <input
                type="text"
                placeholder="Type a message..."
                value={drafts[peerId] || ''}
                onChange={(e) =>
                  setDrafts((prev) => ({ ...prev, [peerId]: e.target.value }))
                }
                className="flex-1 px-2 py-1 text-[12px] text-[#1d2129] focus:outline-none"
              />
              <button
                type="submit"
                className="px-2 py-1 text-[11px] font-bold text-[#0084ff] hover:bg-[#f2f3f5] rounded-[2px] cursor-pointer"
              >
                Send
              </button>
            </form>
          </div>
        );
      })}

      {/* Docked Chat (45) Bar / Contacts List */}
      <div className="pointer-events-auto w-[210px] bg-white border border-[#dddfe2] border-b-0 rounded-t-[3px] shadow-lg overflow-hidden">
        {contactsOpen && (
          <div className="border-b border-[#dddfe2]">
            <div className="px-2.5 py-1.5 bg-[#f5f6f7] border-b border-[#ebedf0] text-[11px] font-bold text-[#4b4f56]">
              Online Contacts
            </div>
            <div className="max-h-[250px] overflow-y-auto divide-y divide-[#f5f6f7]">
              {filteredFriends.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onOpenChat(f.id)}
                  className="w-full px-2.5 py-1.5 flex items-center justify-between hover:bg-[#f2f3f5] text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <img
                      src={f.avatar}
                      alt={f.name}
                      className="w-6 h-6 rounded-full object-cover shrink-0"
                    />
                    <span className="text-[12px] text-[#1d2129] truncate">
                      {f.name}
                    </span>
                  </span>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      f.isOnline ? 'bg-[#42b72a]' : 'bg-[#bec3c9]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="p-1.5 border-t border-[#ebedf0] bg-white">
              <input
                type="text"
                placeholder="Search contacts..."
                value={searchFriend}
                onChange={(e) => setSearchFriend(e.target.value)}
                className="w-full px-2 py-1 text-[11px] bg-[#f5f6f7] border border-[#dddfe2] rounded-[2px] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Chat (45) Bar matching Image 1 */}
        <button
          type="button"
          onClick={() => setContactsOpen((p) => !p)}
          className="w-full h-[29px] px-2.5 bg-[#f6f7f9] hover:bg-[#ebedf0] flex items-center justify-between text-[12px] text-[#333] cursor-pointer"
        >
          <span className="flex items-center gap-1.5 font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#42b72a]" />
            <span>Chat (45)</span>
          </span>
          <span className="flex items-center gap-1.5 text-[#606770] text-[12px]">
            <span title="New message">📝</span>
            <span title="Options">👥</span>
            <span title="Settings">⚙️</span>
          </span>
        </button>
      </div>
    </div>
  );
}
