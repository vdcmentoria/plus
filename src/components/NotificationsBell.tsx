import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, Download, FolderDown, ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface AppNotificationItem {
  id: string;
  type: 'download_all' | 'download_single' | 'purchase' | string;
  collectionId: string;
  collectionTitle: string;
  clientName: string;
  clientEmail?: string;
  photoCount?: number;
  amount?: number;
  orderCode?: string;
  message: string;
  read: boolean;
  createdAt: string;
}

interface NotificationsBellProps {
  user: any | null;
  userProfile?: any;
  onOpenCollection?: (collectionId: string) => void;
}

function formatRelativeTimePt(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'agora';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `há ${days} d`;
  return new Date(ts).toLocaleDateString('pt-BR');
}

export const NotificationsBell: React.FC<NotificationsBellProps> = ({
  user,
  userProfile,
  onOpenCollection,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<AppNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const uid = String(user?.uid || user?.id || userProfile?.id || '').trim();
  const email = String(user?.email || userProfile?.email || '').trim().toLowerCase();

  const fetchNotifications = useCallback(
    async (silent = true) => {
      if (!uid && !email) return;
      if (!silent) setLoading(true);
      try {
        const res = await fetch('/api/notifications?limit=40', {
          headers: {
            ...(uid ? { 'X-User-Id': uid } : {}),
            ...(email ? { 'X-User-Email': email } : {}),
          },
        });
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data?.items) ? data.items : [];
        setItems(list);
        setUnreadCount(
          typeof data?.unreadCount === 'number'
            ? data.unreadCount
            : list.filter((n: AppNotificationItem) => !n.read).length
        );
      } catch {
        // ignore transient network failures
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [uid, email]
  );

  useEffect(() => {
    if (!uid && !email) return;
    fetchNotifications(true);
    const interval = window.setInterval(() => fetchNotifications(true), 30000);
    const onFocus = () => fetchNotifications(true);
    const onLocalTrigger = () => fetchNotifications(true);
    window.addEventListener('focus', onFocus);
    window.addEventListener('frameplus:notification-created', onLocalTrigger);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('frameplus:notification-created', onLocalTrigger);
    };
  }, [uid, email, fetchNotifications]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!user) return null;

  const markRead = async (id: string) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, read: true } : it)));
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(uid ? { 'X-User-Id': uid } : {}),
          ...(email ? { 'X-User-Email': email } : {}),
        },
      });
    } catch {}
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((it) => ({ ...it, read: true })));
    setUnreadCount(0);
    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(uid ? { 'X-User-Id': uid } : {}),
          ...(email ? { 'X-User-Email': email } : {}),
        },
      });
    } catch {}
  };

  const renderIcon = (type: string) => {
    if (type === 'purchase') {
      return (
        <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <ShoppingBag className="w-4 h-4" />
        </div>
      );
    }
    if (type === 'download_all') {
      return (
        <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 flex items-center justify-center shrink-0">
          <FolderDown className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-8 h-8 rounded-full bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400 flex items-center justify-center shrink-0">
        <Download className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="relative z-[9995]" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) fetchNotifications(false);
        }}
        className="relative p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        title="Notificações"
        aria-label="Notificações"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D05634] text-white text-[10px] font-bold flex items-center justify-center leading-none shadow-xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-zinc-800 overflow-hidden z-[10000]"
          >
            <div className="px-4 py-3 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-gray-900 dark:text-white">
                  Notificações
                </span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FFF0EB] dark:bg-[#D05634]/20 text-[#D05634] text-[10px] font-bold">
                    {unreadCount} {unreadCount === 1 ? 'nova' : 'novas'}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 hover:text-[#D05634] dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Marcar lidas</span>
                </button>
              )}
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-gray-100 dark:divide-zinc-800/80">
              {loading && items.length === 0 ? (
                <div className="py-10 text-center text-xs text-gray-400">
                  Carregando notificações...
                </div>
              ) : items.length === 0 ? (
                <div className="py-10 px-6 text-center">
                  <Bell className="w-7 h-7 mx-auto mb-2 text-gray-300 dark:text-zinc-700" />
                  <p className="text-xs font-medium text-gray-500 dark:text-zinc-400">
                    Nenhuma atividade recente ainda.
                  </p>
                  <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-0.5">
                    Downloads e compras dos clientes aparecerão aqui.
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (!item.read) markRead(item.id);
                      if (item.collectionId && onOpenCollection) {
                        setIsOpen(false);
                        onOpenCollection(item.collectionId);
                      }
                    }}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                      item.read
                        ? 'hover:bg-gray-50 dark:hover:bg-zinc-800/50'
                        : 'bg-[#FFF7F4] hover:bg-[#FFF0EB] dark:bg-[#D05634]/10 dark:hover:bg-[#D05634]/15'
                    }`}
                  >
                    {renderIcon(item.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-800 dark:text-zinc-100 leading-relaxed font-medium">
                        {item.message}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-gray-400 dark:text-zinc-500">
                        <span>{formatRelativeTimePt(item.createdAt)}</span>
                        {item.collectionTitle && (
                          <>
                            <span>·</span>
                            <span className="truncate">{item.collectionTitle}</span>
                          </>
                        )}
                      </div>
                    </div>
                    {!item.read && (
                      <span className="w-2 h-2 rounded-full bg-[#D05634] mt-1.5 shrink-0" />
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
