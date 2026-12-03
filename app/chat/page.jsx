'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

function formatLastMessage(lastMessage) {
  if (!lastMessage) {
    return 'No messages yet';
  }

  if (lastMessage.type === 'system') {
    return lastMessage.content || 'System update';
  }

  const authorName =
    lastMessage.author && typeof lastMessage.author === 'object'
      ? [lastMessage.author.firstName, lastMessage.author.lastName].filter(Boolean).join(' ') ||
        lastMessage.author.email ||
        null
      : null;

  const previewText =
    lastMessage.type === 'media'
      ? lastMessage.content || 'Sent an attachment'
      : lastMessage.content || '';

  return authorName ? `${authorName}: ${previewText}` : previewText;
}

function formatTimestamp(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ChatPage() {
  const router = useRouter();
  const [chats, setChats] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const loadPage = useCallback(
    async (targetPage, { append = false, isActive = () => true } = {}) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const res = await fetch(`/api/groupchat/list?page=${targetPage}`, {
          cache: 'no-store',
        });

        if (!isActive()) return;

        if (res.status === 401) {
          router.replace('/login');
          return;
        }

        const data = await res.json().catch(() => ({}));
        if (!isActive()) return;

        if (!res.ok) {
          setError(data.error || 'Failed to load conversations.');
          return;
        }

        const incoming = Array.isArray(data.chats) ? data.chats : [];
        setChats((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((c) => String(c._id)));
          const merged = [...prev];
          for (const item of incoming) {
            const id = String(item._id);
            if (!seen.has(id)) {
              seen.add(id);
              merged.push(item);
            }
          }
          return merged;
        });

        setPage(Number(data.page) || targetPage);
        setHasMore(Boolean(data.hasMore));
      } catch {
        if (isActive()) {
          setError('Network error while loading conversations.');
        }
      } finally {
        if (isActive()) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [router]
  );

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        loadPage(1, { append: false, isActive: () => active });
      }
    });
    return () => {
      active = false;
    };
  }, [loadPage]);

  return (
    <main className="chat-overview">
      <div className="chat-overview-header">
        <h1>Chats</h1>
      </div>

      {loading && <p className="chat-status-text">Loading conversations...</p>}

      {!loading && error && (
        <div className="chat-error-box">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => loadPage(1, { append: false })}
            className="chat-btn"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && chats.length === 0 && (
        <div className="chat-empty-box">No conversations yet.</div>
      )}

      {!loading && !error && chats.length > 0 && (
        <>
          <ul className="chat-grid">
            {chats.map((chat) => {
              const timeLabel = formatTimestamp(chat.lastMessage?.createdAt || chat.updatedAt);
              const unread = chat.unreadCount || 0;
              return (
                <li key={chat._id}>
                  <Link href={`/chat/${chat._id}`} className={`chat-card-link ${unread > 0 ? 'chat-card-unread' : ''}`}>
                    <div className="chat-card-top">
                      <strong className="chat-card-title">
                        {chat.title || 'Conversation'}
                      </strong>
                      {unread > 0 && (
                        <span className="chat-unread-count" aria-label={`${unread} unread`}>
                          {unread > 9 ? '9+' : unread}
                        </span>
                      )}
                      {timeLabel && <span className="chat-card-time">{timeLabel}</span>}
                    </div>
                    <p className="chat-card-preview">{formatLastMessage(chat.lastMessage)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>

          {hasMore && (
            <div className="chat-load-more-wrap">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => loadPage(page + 1, { append: true })}
                className="chat-btn"
              >
                {loadingMore ? 'Loading...' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}