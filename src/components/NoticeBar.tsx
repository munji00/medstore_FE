import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export const NoticeBar: React.FC = () => {
  const [notices, setNotices] = useState<any[]>([]);

  useEffect(() => {
    loadNotices();
  }, []);

  const loadNotices = async () => {
    try {
      const res = await api.getNotices();
      if (res.success && Array.isArray(res.data)) {
        setNotices(res.data);
      }
    } catch {
      setNotices([]);
    }
  };

  if (!notices || notices.length === 0) {
    return null;
  }

  // Duplicate items for continuous seamless loop
  const displayItems = notices.length === 1
    ? [...notices, ...notices, ...notices, ...notices]
    : [...notices, ...notices];

  return (
    <div className="bg-[#174E37] text-white py-1.5 px-3 overflow-hidden select-none border-b border-emerald-900/40 text-[11px] md:text-xs font-semibold relative z-50">
      <div className="animate-marquee items-center gap-8 md:gap-14">
        {displayItems.map((notice, idx) => {
          const content = (
            <span className="flex items-center gap-2 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 inline-block" />
              <span>{notice.text}</span>
            </span>
          );

          if (notice.linkUrl) {
            const isExternal = notice.linkUrl.startsWith('http://') || notice.linkUrl.startsWith('https://');
            if (isExternal) {
              return (
                <a
                  key={`${notice.id}-${idx}`}
                  href={notice.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline hover:text-emerald-200 transition-colors inline-flex items-center"
                >
                  {content}
                </a>
              );
            }
            return (
              <Link
                key={`${notice.id}-${idx}`}
                to={notice.linkUrl}
                className="hover:underline hover:text-emerald-200 transition-colors inline-flex items-center"
              >
                {content}
              </Link>
            );
          }

          return (
            <div key={`${notice.id}-${idx}`} className="inline-flex items-center">
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
};
