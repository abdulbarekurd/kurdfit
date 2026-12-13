import React, { useState } from 'react';
import { Bell, CheckCheck, Wifi, X } from 'lucide-react';
import { NotificationItem } from '../types/zindoofit';
import { useTr } from '../context/DialectContext';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  readIds: string[];
  onMarkRead: (notifId: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  connectionStatus: { ok: boolean; messageKu: string };
}

export const NotificationsDrawer: React.FC<NotificationsDrawerProps> = ({
  open,
  onClose,
  notifications,
  readIds,
  onMarkRead,
  onMarkAllRead,
  connectionStatus,
}) => {
  const { tr } = useTr();
  const [filter, setFilter] = useState<'all' | NotificationItem['category']>('all');

  if (!open) return null;

  const filtered = notifications.filter((n) => filter === 'all' || n.category === filter);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-start">
      <div className="w-full max-w-md bg-[#0B1018] border-l border-white/10 h-full p-5 flex flex-col gap-4 overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <KurdFitLogoBadge size="xs" />
            <Bell className="w-5 h-5 text-lime-400" aria-hidden="true" />
            {tr('ئاگادارکردنەوە هاوبەشەکان', 'ئاگەهدارکرنێن هەڤپشک')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
            aria-label={tr('داخستن', 'گرتن')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Connection Diagnostics */}
        <div className="rounded-xl bg-slate-900 border border-white/10 p-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Wifi className={`w-4 h-4 ${connectionStatus.ok ? 'text-lime-400' : 'text-rose-400'}`} />
            <span className="text-slate-200">{tr(connectionStatus.messageKu)}</span>
          </div>
          <button
            type="button"
            onClick={onMarkAllRead}
            className="text-cyan-300 hover:text-cyan-200 flex items-center gap-1 font-semibold"
          >
            <CheckCheck className="w-3.5 h-3.5" /> {tr('خوێندنەوەی هەمووی', 'خواندنا هەمیێ')}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: tr('هەموو', 'هەمی') },
            { id: 'public', label: tr('گشتی', 'گشتی') },
            { id: 'vip', label: 'VIP' },
            { id: 'admin_alert', label: tr('ئەدمین', 'ئەدمین') },
            { id: 'system', label: tr('سیستەم', 'سیستەم') },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id as typeof filter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                filter === f.id ? 'bg-lime-400 text-slate-950' : 'bg-slate-900 text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="space-y-3 flex-1">
          {filtered.length === 0 ? (
            <div className="rounded-xl bg-slate-900/60 border border-white/10 p-6 text-center text-xs text-slate-400">
              {tr('هیچ ئاگادارکردنەوەیەک لەم بەشەدا نییە.', 'چ ئاگەهدارکرن ل ڤێ پشکێدا نینە.')}
            </div>
          ) : (
            filtered.map((n) => {
              const isRead = readIds.includes(n.id);
              return (
                <div
                  key={n.id}
                  onClick={() => onMarkRead(n.id)}
                  className={`rounded-xl p-4 border cursor-pointer transition-colors space-y-1.5 ${
                    isRead
                      ? 'bg-slate-900/50 border-white/10 opacity-75'
                      : 'bg-slate-900 border-lime-400/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {n.category === 'vip'
                        ? tr('ئاگاداریی VIP', 'ئاگەهدارییا VIP')
                        : n.category === 'admin_alert'
                        ? tr('پەیامی ئەدمین', 'پەیاما ئەدمینی')
                        : n.category === 'system'
                        ? tr('سیستەم', 'سیستەم')
                        : tr('ڕاگەیاندنی گشتی', 'ڕاگەهاندنا گشتی')}
                    </span>
                    <span className={isRead ? 'text-slate-500' : 'text-lime-400 font-bold'}>
                      {isRead ? tr('خوێندراوەتەوە', 'هاتییە خواندن') : tr('نوێ', 'نوو')}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{tr(n.titleKu)}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{tr(n.bodyKu)}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
