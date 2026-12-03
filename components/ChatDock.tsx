'use client';

import React, { useState } from 'react';
import { MessageCircle, Send, Users, X } from 'lucide-react';
import { ChatThread, User } from '@/lib/types';

interface ChatDockProps {
  currentUser: User;
  threads: ChatThread[];
  openChatIds: string[];
  pusherConnected?: boolean;
  onOpenChat: (userId: string) => void;
  onCloseChat: (userId: string) => void;
  onSendMessage: (userId: string, text: string) => void;
  onAcceptChatRequest?: (conversationId: string) => void;
  onDeclineChatRequest?: (conversationId: string) => void;
}

export default function ChatDock({
  currentUser,
  threads,
  openChatIds,
  pusherConnected = false,
  onOpenChat,
  onCloseChat,
  onSendMessage,
  onAcceptChatRequest,
  onDeclineChatRequest,
}: ChatDockProps) {
  const [contactsOpen, setContactsOpen] = useState(false);
  const [searchFriend, setSearchFriend] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const contactPool = Array.from(
    new Map(
      threads
        .map((thread) => thread.peer)
        .filter((peer): peer is User => Boolean(peer) && peer!.id !== currentUser.id)
        .map((peer) => [peer.id, peer])
    ).values()
  );
  const friendIds = new Set(
    threads
      .filter((thread) => thread.isFriend)
      .map((thread) => thread.userId)
  );

  const filteredContacts = contactPool
    .filter((u) => u.id !== currentUser.id)
    .filter((f) =>
      f.name.toLowerCase().includes(searchFriend.trim().toLowerCase())
    );

  const incomingRequestCount = threads.filter(
    (t) => t.status === 'request' && t.initiatorId !== currentUser.id
  ).length;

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
        const thread = threads.find((t) => t.userId === peerId);
        const peer =
          thread?.peer ||
          contactPool.find((f) => f.id === peerId);
        if (!peer) return null;
        const messages = thread?.messages || [];
        const isPeerFriend = friendIds.has(peer.id) || Boolean(thread?.isFriend);
        const isIncomingRequest =
          thread?.status === 'request' &&
          thread.initiatorId !== currentUser.id;
        const isOutgoingRequest =
          (thread?.status === 'request' &&
            thread.initiatorId === currentUser.id) ||
          (!isPeerFriend && !thread);

        return (
          <div
            key={peerId}
            className="pointer-events-auto w-[280px] bg-white border border-slate-200 border-b-0 rounded-t-xl shadow-2xl flex flex-col overflow-hidden animate-modal-enter"
          >
            {/* Header */}
            <div className="bg-[#1877f2] text-white px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative shrink-0">
                  <img
                    src={peer.avatar}
                    alt={peer.name}
                    className="w-6 h-6 rounded-full object-cover border border-white/50"
                  />
                  {peer.isOnline && (
                    <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-[#42b72a] border border-white" />
                  )}
                </div>
                <span className="text-[12.5px] font-bold truncate">
                  {peer.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onCloseChat(peerId)}
                className="text-white/80 hover:text-white p-0.5 rounded cursor-pointer"
                aria-label="Tutup chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIncomingRequest && thread?.conversationId && (
              <div className="px-2.5 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 space-y-1.5">
                <div>Permintaan pesan dari non-teman</div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onAcceptChatRequest?.(thread.conversationId!)
                    }
                    className="flex-1 py-1 rounded bg-[#1877f2] text-white font-bold cursor-pointer"
                  >
                    Terima
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onDeclineChatRequest?.(thread.conversationId!)
                    }
                    className="flex-1 py-1 rounded bg-white border border-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    Tolak
                  </button>
                </div>
              </div>
            )}

            {isOutgoingRequest && !isIncomingRequest && (
              <div className="px-2.5 py-1.5 bg-slate-100 border-b border-slate-200 text-[10.5px] text-slate-600">
                Masuk ke Permintaan Pesan ({peer.firstName} belum berteman)
              </div>
            )}

            {/* Messages */}
            <div className="h-[225px] overflow-y-auto p-2.5 space-y-2 bg-slate-50">
              {messages.length === 0 ? (
                <div className="text-center text-[11.5px] text-slate-400 pt-10">
                  Sapa {peer.firstName} sekarang!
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
                        className={`max-w-[82%] px-3 py-1.5 rounded-2xl text-[12px] leading-[16px] ${
                          isMe
                            ? 'bg-[#0084ff] text-white'
                            : 'bg-white border border-slate-200 text-[#1d2129]'
                        }`}
                      >
                        {m.text}
                      </div>
                      <span className="text-[9px] text-slate-400 mt-0.5 px-1">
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
              className="border-t border-slate-200 bg-white p-2 flex items-center gap-1.5"
            >
              <input
                type="text"
                placeholder="Tulis pesan..."
                value={drafts[peerId] || ''}
                onChange={(e) =>
                  setDrafts((prev) => ({ ...prev, [peerId]: e.target.value }))
                }
                className="flex-1 px-2.5 py-1 text-[12px] text-[#1d2129] bg-slate-100 rounded-full focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="p-1.5 text-[#0084ff] hover:bg-blue-50 rounded-full cursor-pointer"
                aria-label="Kirim"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        );
      })}

      {/* Docked Chat Bar / Contacts List */}
      <div className="pointer-events-auto w-[220px] bg-white border border-slate-200 border-b-0 rounded-t-xl shadow-xl overflow-hidden">
        {contactsOpen && (
          <div className="border-b border-slate-200">
            <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 flex items-center justify-between">
              <span>Percakapan ({filteredContacts.length})</span>
              {incomingRequestCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                  {incomingRequestCount} req
                </span>
              )}
            </div>
            <div className="max-h-[250px] overflow-y-auto divide-y divide-slate-100">
              {filteredContacts.length === 0 ? (
                <div className="p-4 text-center text-[11px] text-slate-500">
                  Belum ada percakapan realtime.
                </div>
              ) : filteredContacts.map((f) => {
                const isFriend = friendIds.has(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onOpenChat(f.id)}
                    className="w-full px-3 py-2 flex items-center justify-between hover:bg-slate-50 text-left cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <img
                        src={f.avatar}
                        alt={f.name}
                        className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-200"
                      />
                      <span className="min-w-0">
                        <span className="text-[12px] text-[#1d2129] font-medium truncate block">
                          {f.name}
                        </span>
                        {!isFriend && (
                          <span className="text-[9.5px] text-amber-700 block">
                            Non-teman
                          </span>
                        )}
                      </span>
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        f.isOnline ? 'bg-[#42b72a]' : 'bg-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <div className="p-2 border-t border-slate-100 bg-white">
              <input
                type="text"
                placeholder="Cari kontak..."
                value={searchFriend}
                onChange={(e) => setSearchFriend(e.target.value)}
                className="w-full px-2.5 py-1 text-[11.5px] bg-slate-100 rounded-lg focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#1877f2]"
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setContactsOpen((p) => !p)}
          className="w-full h-[34px] px-3 bg-white hover:bg-slate-50 flex items-center justify-between text-[12px] text-[#1d2129] cursor-pointer transition-colors"
        >
          <span className="flex items-center gap-2 font-bold">
            <span
              className={`w-2 h-2 rounded-full ${
                pusherConnected ? 'bg-[#42b72a]' : 'bg-amber-400'
              }`}
            />
                <span>Live Chat ({filteredContacts.length})</span>
          </span>
          <span className="flex items-center gap-1.5 text-slate-500">
            <MessageCircle className="w-3.5 h-3.5" />
            <Users className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
}
