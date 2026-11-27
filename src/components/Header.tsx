import React, { useState, useEffect } from 'react';
import { Train, RefreshCw, Clock, AlertTriangle, Database, CheckCircle2 } from 'lucide-react';
import { ServerStatus } from '../types.js';

interface HeaderProps {
  status: ServerStatus | null;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export default function Header({ status, onRefresh, isRefreshing }: HeaderProps) {
  const [time, setTime] = useState<string>('--:--:--');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('en-MY', { hour12: false }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="bg-m3-surface-container text-m3-on-surface sticky top-0 z-50 border-b border-m3-outline-variant/50 backdrop-blur-md bg-opacity-90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-m3-primary-container flex items-center justify-center text-m3-primary shadow-sm">
              <Train className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight font-display text-zinc-900 leading-tight">KTMB RailBoard</h1>
              </div>
              <p className="text-[11px] text-zinc-500 font-medium font-sans">Malaysian Railways Directory</p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto border-t sm:border-t-0 border-m3-outline-variant/20 pt-2.5 sm:pt-0">
            
            <div className="flex items-center gap-1.5 text-zinc-600 font-mono">
              <Clock className="h-4 w-4 text-m3-primary" />
              <span className="text-xs font-semibold tracking-wide text-zinc-800">
                {time}
              </span>
            </div>

            <div className="h-4 w-[1px] bg-m3-outline-variant/60 hidden sm:block"></div>

            <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
              (!status || status.status === 'error' || status.isFallback)
                ? 'bg-rose-50 border-rose-200/60 text-rose-800' 
                : 'bg-emerald-50 border-emerald-200/60 text-emerald-800'
            }`}>
              <span className={`inline-flex items-center h-1.5 w-1.5 rounded-full ${(!status || status.status === 'error' || status.isFallback) ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />
              <span className="font-sans font-medium uppercase tracking-wider">
                {(!status || status.status === 'error' || status.isFallback) ? 'API Offline' : 'API Online'}
              </span>
            </div>

            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold font-sans transition-all shadow-sm ${
                isRefreshing
                  ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed border-none'
                  : 'bg-m3-primary hover:bg-opacity-90 active:scale-95 text-white border-none hover:shadow'
              }`}
            >
              <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Syncing...' : 'Sync Data'}
            </button>

          </div>

        </div>
      </div>
    </header>
  );
}

