import React, { useState, useEffect } from 'react';
import Header from './components/Header.js';
import SystemStats from './components/SystemStats.js';
import ScheduleBoard from './components/ScheduleBoard.js';
import StationBoard from './components/StationBoard.js';
import TripPlanner from './components/TripPlanner.js';
import { TrainData, ServerStatus } from './types.js';
import { Train, LayoutGrid, Compass, Info, Database, AlertCircle, RefreshCw } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'SCHEDULES' | 'TERMINAL_BOARD' | 'TRIP_PLANNER'>('SCHEDULES');
  const [trains, setTrains] = useState<TrainData[]>([]);
  const [status, setStatus] = useState<ServerStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchTimetableData = async () => {
    try {
      const [trainsRes, statusRes] = await Promise.all([
        fetch('/api/trains'),
        fetch('/api/status')
      ]);

      let statusData: ServerStatus | null = null;
      if (statusRes.ok) {
        statusData = await statusRes.json();
        setStatus(statusData);
      }

      if (!trainsRes.ok) {
        let msg = 'Unable to connect to KTMB local server services.';
        try {
          const errJson = await trainsRes.json();
          if (errJson && errJson.error) {
            msg = errJson.error;
          }
        } catch (_) {}
        throw new Error(msg);
      }

      const trainsData = await trainsRes.json();
      setTrains(trainsData);
      setErrorMessage(null);
    } catch (err: any) {
      console.error('Error fetching KTMB data:', err);
      setErrorMessage(err.message || 'Unable to connect to KTMB local server services.');
      setStatus(prev => prev ? { ...prev, status: 'error' } : { status: 'error', lastUpdated: null, totalTrainsCount: 0, activeTodayCount: 0, isFallback: false, error: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetableData();
    const interval = setInterval(fetchTimetableData, 30 * 1000);
    return () => clearInterval(interval);
  }, []);

  const handleManualSync = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/refresh', { method: 'POST' });
      if (!res.ok) throw new Error('Refresh trigger failed');
      
      let attempts = 0;
      const poll = setInterval(async () => {
        attempts++;
        try {
          const statusRes = await fetch('/api/status');
          if (statusRes.ok) {
            const statusData: ServerStatus = await statusRes.json();
            setStatus(statusData);
            if (statusData.status === 'ok' || attempts > 20) {
              clearInterval(poll);
              const trainsRes = await fetch('/api/trains');
              if (trainsRes.ok) {
                const trainsData = await trainsRes.json();
                setTrains(trainsData);
              }
              setIsRefreshing(false);
            }
          }
        } catch (e) {
          console.error('Polling status error:', e);
          clearInterval(poll);
          setIsRefreshing(false);
        }
      }, 1000);
    } catch (err: any) {
      console.error('Error triggering GTFS sync:', err);
      setIsRefreshing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="relative flex items-center justify-center h-10 w-10">
          <div className="animate-ping rounded-full h-4 w-4 bg-zinc-950 opacity-10"></div>
          <div className="absolute rounded-full h-2.5 w-2.5 bg-zinc-950"></div>
        </div>
        <div className="space-y-1">
          <h2 className="text-xs font-bold font-display uppercase tracking-widest text-zinc-900">Loading directory...</h2>
          <p className="text-zinc-400 text-[11px] max-w-xs mx-auto">
            Resolving live Malaysian railways data feeds.
          </p>
        </div>
      </div>
    );
  }

  if (trains.length === 0 && errorMessage) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6 text-center space-y-6">
        <div className="h-14 w-14 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shadow-sm animate-pulse">
          <AlertCircle className="h-7 w-7" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-sm font-extrabold font-sans uppercase tracking-widest text-zinc-900 leading-tight">API Offline or Connection Interrupted</h2>
          <p className="text-zinc-500 text-xs leading-relaxed">
            We are currently unable to establish a secure link with the KTMB live server. The open government GTFS portal may be unresponsive or undergoing maintenance.
          </p>
          <div className="mt-3 p-3 bg-rose-100/30 rounded-2xl border border-rose-200/20 text-rose-800 text-[10px] font-mono break-all max-h-24 overflow-y-auto">
            {errorMessage}
          </div>
        </div>
        <button
          onClick={() => {
            setIsLoading(true);
            setErrorMessage(null);
            fetchTimetableData();
          }}
          className="px-6 py-2.5 bg-m3-primary hover:bg-m3-primary/95 text-white font-bold text-xs rounded-full shadow-sm hover:shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry Connection</span>
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900 antialiased flex flex-col font-sans">
      
      <Header status={status} onRefresh={handleManualSync} isRefreshing={isRefreshing} />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {errorMessage && (
          <div className="bg-rose-50 border border-rose-100 p-3.5 rounded-xl flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-rose-900 uppercase tracking-wider">Feed Sync Interrupted</p>
              <p className="text-[11px] text-rose-600/95 mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}


        <SystemStats trains={trains} />

        <div className="bg-m3-surface-container p-1 rounded-full flex gap-1 max-w-lg border border-m3-outline-variant/30 shadow-[0_1px_2px_rgba(0,0,0,0.01)]">
          <button
            onClick={() => setActiveTab('SCHEDULES')}
            className={`flex-1 py-2 px-3 rounded-full text-xs font-bold font-sans tracking-wide transition-all duration-200 flex items-center justify-center gap-1.5 ${
              activeTab === 'SCHEDULES'
                ? 'bg-m3-primary text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-m3-surface-container-high/60'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Timetables</span>
          </button>
          <button
            onClick={() => setActiveTab('TERMINAL_BOARD')}
            className={`flex-1 py-2 px-3 rounded-full text-xs font-bold font-sans tracking-wide transition-all duration-200 flex items-center justify-center gap-1.5 ${
              activeTab === 'TERMINAL_BOARD'
                ? 'bg-m3-primary text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-m3-surface-container-high/60'
            }`}
          >
            <Train className="h-4 w-4" />
            <span>Station Boards</span>
          </button>
          <button
            onClick={() => setActiveTab('TRIP_PLANNER')}
            className={`flex-1 py-2 px-3 rounded-full text-xs font-bold font-sans tracking-wide transition-all duration-200 flex items-center justify-center gap-1.5 ${
              activeTab === 'TRIP_PLANNER'
                ? 'bg-m3-primary text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900 hover:bg-m3-surface-container-high/60'
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>Trip Planner</span>
          </button>
        </div>

        <div className="transition-all duration-200">
          {activeTab === 'SCHEDULES' && <ScheduleBoard trains={trains} />}
          {activeTab === 'TERMINAL_BOARD' && <StationBoard trains={trains} />}
          {activeTab === 'TRIP_PLANNER' && <TripPlanner trains={trains} />}
        </div>

      </main>

      <footer className="bg-white border-t border-zinc-100 text-zinc-400 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2">
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
            <Database className="h-3.5 w-3.5 text-zinc-400" />
            data.gov.my Open Feed
          </div>
          <p className="text-[10px] max-w-md mx-auto leading-relaxed text-zinc-400 font-medium">
            Computed directly from real-time and static KTMB GTFS datasets published under open public transport databases.
          </p>
        </div>
      </footer>

    </div>
  );
}

