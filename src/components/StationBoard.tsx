import React, { useState, useMemo } from 'react';
import { Train, Clock, ArrowRight, ArrowDownRight, ArrowUpRight, Search } from 'lucide-react';
import { TrainData, StopInfo } from '../types.js';

interface StationBoardProps {
  trains: TrainData[];
}

export default function StationBoard({ trains }: StationBoardProps) {
  const [selectedStation, setSelectedStation] = useState<string>('KL Sentral');
  const [boardType, setBoardType] = useState<'DEPARTURES' | 'ARRIVALS'>('DEPARTURES');
  const [stationQuery, setStationQuery] = useState('');

  const allStations = useMemo(() => {
    const set = new Set<string>();
    trains.forEach(t => {
      t.allStops.forEach(s => {
        set.add(s.station);
      });
    });
    return Array.from(set).sort();
  }, [trains]);

  useMemo(() => {
    if (allStations.length > 0 && !allStations.includes(selectedStation)) {
      setSelectedStation(allStations[0]);
    }
  }, [allStations, selectedStation]);

  const filteredStationOptions = useMemo(() => {
    if (!stationQuery) return allStations;
    return allStations.filter(s => s.toLowerCase().includes(stationQuery.toLowerCase()));
  }, [allStations, stationQuery]);

  const departures = useMemo(() => {
    const list: Array<{
      trainNo: string;
      service: string;
      platform: string;
      time: string;
      destination: string;
      isActiveToday: boolean;
    }> = [];

    trains.forEach(train => {
      const stopIndex = train.allStops.findIndex(s => s.station === selectedStation);
      if (stopIndex !== -1 && stopIndex < train.allStops.length - 1) {
        list.push({
          trainNo: train.trainNo,
          service: train.service,
          platform: train.platform,
          time: train.allStops[stopIndex].departure,
          destination: train.to,
          isActiveToday: train.isActiveToday
        });
      }
    });

    return list.sort((a, b) => a.time.localeCompare(b.time));
  }, [trains, selectedStation]);

  const arrivals = useMemo(() => {
    const list: Array<{
      trainNo: string;
      service: string;
      platform: string;
      time: string;
      origin: string;
      isActiveToday: boolean;
    }> = [];

    trains.forEach(train => {
      const stopIndex = train.allStops.findIndex(s => s.station === selectedStation);
      if (stopIndex !== -1 && stopIndex > 0) {
        list.push({
          trainNo: train.trainNo,
          service: train.service,
          platform: train.platform,
          time: train.allStops[stopIndex].arrival,
          origin: train.from,
          isActiveToday: train.isActiveToday
        });
      }
    });

    return list.sort((a, b) => a.time.localeCompare(b.time));
  }, [trains, selectedStation]);

  const getBadgeStyle = (service: string) => {
    switch (service) {
      case 'Platinum':
        return 'bg-zinc-900 text-white shadow-sm';
      case 'Gold':
        return 'bg-[#ffe082]/40 text-[#6d4c41]';
      case 'Silver':
        return 'bg-zinc-200 text-zinc-700';
      case 'Business':
        return 'bg-[#f3e5f5] text-[#6a1b9a] shadow-sm';
      case 'Komuter':
        return 'bg-[#e3f2fd] text-[#0d47a1]';
      case 'Intercity':
        return 'bg-[#e8f5e9] text-[#1b5e20]';
      case 'Shuttle':
        return 'bg-[#fff3e0] text-[#e65100]';
      default:
        return 'bg-m3-surface-container-high text-zinc-700';
    }
  };

  return (
    <div className="bg-m3-surface rounded-3xl p-5 sm:p-6 border border-m3-outline-variant/30 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
      
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-m3-outline-variant/20">
        <div>
          <h3 className="text-sm font-bold tracking-tight font-sans text-zinc-900 uppercase flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Station Electronic FIDS Board
          </h3>
          <p className="text-xs text-zinc-500 font-medium mt-0.5">Terminal real-time departure & arrival logs by hub</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-zinc-500 h-4 w-4" />
            <input
              type="text"
              placeholder="Search station..."
              value={stationQuery}
              onChange={(e) => setStationQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs bg-m3-surface-container border border-m3-outline-variant/50 rounded-full focus:outline-none focus:ring-1 focus:ring-m3-primary text-zinc-900 placeholder-zinc-400 font-medium transition-colors"
            />
            {stationQuery && (
              <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white border border-m3-outline-variant/40 rounded-2xl shadow-xl z-20 divide-y divide-zinc-100">
                {filteredStationOptions.length === 0 ? (
                  <div className="p-3.5 text-xs text-zinc-400 font-medium">No stations found</div>
                ) : (
                  filteredStationOptions.map(station => (
                    <button
                      key={station}
                      onClick={() => {
                        setSelectedStation(station);
                        setStationQuery('');
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs text-zinc-600 hover:bg-m3-surface-container hover:text-zinc-950 transition-colors font-semibold"
                    >
                      {station}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <select
            value={selectedStation}
            onChange={(e) => setSelectedStation(e.target.value)}
            className="px-4 py-2 bg-m3-surface border border-m3-outline rounded-full text-zinc-800 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-m3-primary cursor-pointer hover:bg-zinc-50 transition-colors shadow-sm"
          >
            {allStations.map(station => (
              <option key={station} value={station}>{station}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-m3-surface-container p-1 rounded-full flex gap-1 border border-m3-outline-variant/25 max-w-md mx-auto">
        <button
          onClick={() => setBoardType('DEPARTURES')}
          className={`flex-1 py-2 px-4 rounded-full text-xs font-extrabold tracking-tight flex items-center justify-center gap-2 transition-all duration-200 ${
            boardType === 'DEPARTURES'
              ? 'bg-m3-secondary-container text-m3-on-secondary-container shadow-sm'
              : 'text-zinc-600 hover:text-zinc-950 bg-transparent'
          }`}
        >
          <ArrowUpRight className="h-4 w-4" />
          Departures
        </button>
        <button
          onClick={() => setBoardType('ARRIVALS')}
          className={`flex-1 py-2 px-4 rounded-full text-xs font-extrabold tracking-tight flex items-center justify-center gap-2 transition-all duration-200 ${
            boardType === 'ARRIVALS'
              ? 'bg-m3-secondary-container text-m3-on-secondary-container shadow-sm'
              : 'text-zinc-600 hover:text-zinc-950 bg-transparent'
          }`}
        >
          <ArrowDownRight className="h-4 w-4" />
          Arrivals
        </button>
      </div>

      <div className="bg-m3-surface rounded-2xl border border-m3-outline-variant/40 overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.01)]">
        
        <div className="hidden sm:grid grid-cols-12 gap-2 bg-m3-surface-container px-4 py-3 border-b border-m3-outline-variant/30 text-[9px] text-zinc-500 font-extrabold uppercase tracking-widest font-sans">
          <div className="col-span-2">Scheduled Time</div>
          <div className="col-span-3">Train Run / Type</div>
          <div className="col-span-4">
            {boardType === 'DEPARTURES' ? 'Final Destination' : 'Origin Station'}
          </div>
          <div className="col-span-3 text-right">Gate / Platform</div>
        </div>

        <div className="divide-y divide-m3-outline-variant/25 max-h-[350px] overflow-y-auto">
          {boardType === 'DEPARTURES' ? (
            departures.length === 0 ? (
              <div className="p-12 text-center text-xs text-zinc-400 font-mono uppercase tracking-widest leading-relaxed">
                No scheduled departures from {selectedStation} today
              </div>
            ) : (
              departures.map((dep, i) => (
                <div 
                  key={i} 
                  className="flex flex-col sm:grid sm:grid-cols-12 gap-2 px-4 py-3.5 items-stretch sm:items-center text-xs hover:bg-m3-surface-container/20 transition-colors"
                >
                  <div className="flex items-center justify-between sm:col-span-5">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-extrabold text-zinc-950 tracking-wider">
                        {dep.time}
                      </span>
                      <span className="font-mono font-bold text-m3-primary">{dep.trainNo}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold font-sans uppercase tracking-wider sm:hidden ${getBadgeStyle(dep.service)}`}>
                      {dep.service}
                    </span>
                  </div>

                  <div className="hidden sm:block sm:col-span-3">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[8px] font-bold font-sans uppercase tracking-wider ${getBadgeStyle(dep.service)}`}>
                      {dep.service}
                    </span>
                  </div>

                  <div className="flex-1 sm:col-span-4 flex items-center gap-1.5">
                    <span className="text-[9px] text-zinc-400 sm:hidden uppercase font-bold">To:</span>
                    <span className="text-zinc-800 font-semibold tracking-tight truncate">{dep.destination}</span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end sm:col-span-3 border-t sm:border-t-0 border-m3-outline-variant/10 pt-2 sm:pt-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] text-zinc-400 font-bold uppercase sm:hidden">Platform</span>
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-m3-secondary-container text-m3-on-secondary-container font-extrabold font-mono text-[11px] shadow-sm">
                        {dep.platform}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] text-zinc-400 font-bold uppercase sm:hidden">Run Status</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${dep.isActiveToday ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-100 text-zinc-500'}`}>
                        <span className={`h-1 w-1 rounded-full ${dep.isActiveToday ? 'bg-emerald-500' : 'bg-zinc-400'}`}></span>
                        {dep.isActiveToday ? 'ACTIVE' : 'OFFLINE'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : (
            arrivals.length === 0 ? (
              <div className="p-12 text-center text-xs text-zinc-400 font-mono uppercase tracking-widest leading-relaxed">
                No scheduled arrivals at {selectedStation} today
              </div>
            ) : (
              arrivals.map((arr, i) => (
                <div 
                  key={i} 
                  className="flex flex-col sm:grid sm:grid-cols-12 gap-2 px-4 py-3.5 items-stretch sm:items-center text-xs hover:bg-m3-surface-container/20 transition-colors"
                >
                  <div className="flex items-center justify-between sm:col-span-5">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-extrabold text-zinc-950 tracking-wider">
                        {arr.time}
                      </span>
                      <span className="font-mono font-bold text-m3-primary">{arr.trainNo}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold font-sans uppercase tracking-wider sm:hidden ${getBadgeStyle(arr.service)}`}>
                      {arr.service}
                    </span>
                  </div>

                  <div className="hidden sm:block sm:col-span-3">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[8px] font-bold font-sans uppercase tracking-wider ${getBadgeStyle(arr.service)}`}>
                      {arr.service}
                    </span>
                  </div>

                  <div className="flex-1 sm:col-span-4 flex items-center gap-1.5">
                    <span className="text-[9px] text-zinc-400 sm:hidden uppercase font-bold">From:</span>
                    <span className="text-zinc-800 font-semibold tracking-tight truncate">{arr.origin}</span>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end sm:col-span-3 border-t sm:border-t-0 border-m3-outline-variant/10 pt-2 sm:pt-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] text-zinc-400 font-bold uppercase sm:hidden">Platform</span>
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-m3-secondary-container text-m3-on-secondary-container font-extrabold font-mono text-[11px] shadow-sm">
                        {arr.platform}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] text-zinc-400 font-bold uppercase sm:hidden">Run Status</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${arr.isActiveToday ? 'bg-emerald-100 text-emerald-800' : 'bg-zinc-100 text-zinc-500'}`}>
                        <span className={`h-1 w-1 rounded-full ${arr.isActiveToday ? 'bg-emerald-500' : 'bg-zinc-400'}`}></span>
                        {arr.isActiveToday ? 'ACTIVE' : 'OFFLINE'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )
          )}
        </div>

      </div>

    </div>
  );
}

