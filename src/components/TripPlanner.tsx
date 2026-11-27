import React, { useState, useMemo } from 'react';
import { Compass, ArrowRight, Clock, Map, ChevronDown, ChevronUp, RefreshCw, Info } from 'lucide-react';
import { TrainData, StopInfo, RouteSearchResult } from '../types.js';

interface TripPlannerProps {
  trains: TrainData[];
}

export default function TripPlanner({ trains }: TripPlannerProps) {
  const [origin, setOrigin] = useState<string>('');
  const [destination, setDestination] = useState<string>('');
  const [expandedResult, setExpandedResult] = useState<string | null>(null);

  const uniqueStations = useMemo(() => {
    const set = new Set<string>();
    trains.forEach(t => {
      t.allStops.forEach(s => {
        set.add(s.station);
      });
    });
    return Array.from(set).sort();
  }, [trains]);

  useMemo(() => {
    if (uniqueStations.length > 1) {
      if (!origin) setOrigin(uniqueStations[0]);
      if (!destination) setDestination(uniqueStations[uniqueStations.length - 1]);
    }
  }, [uniqueStations]);

  const searchResults: RouteSearchResult[] = useMemo(() => {
    if (!origin || !destination || origin === destination) return [];

    const results: RouteSearchResult[] = [];

    trains.forEach(train => {
      const originIndex = train.allStops.findIndex(s => s.station === origin);
      const destIndex = train.allStops.findIndex(s => s.station === destination);

      if (originIndex !== -1 && destIndex !== -1 && originIndex < destIndex) {
        const originStop = train.allStops[originIndex];
        const destStop = train.allStops[destIndex];

        const [depH, depM] = originStop.departure.split(':').map(Number);
        const [arrH, arrM] = destStop.arrival.split(':').map(Number);

        const depMins = depH * 60 + depM;
        let arrMins = arrH * 60 + arrM;

        if (arrMins < depMins) {
          arrMins += 24 * 60;
        }

        const durationMins = arrMins - depMins;

        const legStops = train.allStops.slice(originIndex, destIndex + 1);

        results.push({
          trainNo: train.trainNo,
          service: train.service,
          departure: originStop.departure,
          arrival: destStop.arrival,
          durationMins,
          originSeq: originStop.sequence,
          destSeq: destStop.sequence,
          stopsCount: legStops.length - 2,
          isActiveToday: train.isActiveToday,
          stops: legStops
        });
      }
    });

    return results.sort((a, b) => a.departure.localeCompare(b.departure));
  }, [trains, origin, destination]);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  };

  const swapStations = () => {
    const temp = origin;
    setOrigin(destination);
    setDestination(temp);
    setExpandedResult(null);
  };

  return (
    <div className="bg-m3-surface rounded-3xl p-5 sm:p-6 border border-m3-outline-variant/30 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-6">
      
      <div className="flex items-center gap-3.5 pb-4 border-b border-m3-outline-variant/20">
        <div className="h-10 w-10 rounded-full bg-m3-secondary-container flex items-center justify-center text-m3-on-secondary-container shadow-sm">
          <Compass className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold tracking-tight font-sans text-zinc-900 uppercase">Trip Planner</h3>
          <p className="text-xs text-zinc-500 font-medium mt-0.5">Find direct train links connecting selected hubs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        
        <div className="md:col-span-5 space-y-1.5">
          <label className="block text-[9px] font-extrabold text-zinc-400 uppercase tracking-widest pl-2">
            Departure Station
          </label>
          <select
            value={origin}
            onChange={(e) => { setOrigin(e.target.value); setExpandedResult(null); }}
            className="w-full px-4 py-2 bg-m3-surface hover:bg-zinc-50/50 border border-m3-outline rounded-full text-xs font-bold text-zinc-800 focus:outline-none focus:ring-1 focus:ring-m3-primary transition-all cursor-pointer shadow-sm"
          >
            {uniqueStations.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 flex justify-center pt-2 md:pt-4">
          <button
            onClick={swapStations}
            className="p-2.5 bg-m3-surface hover:bg-m3-surface-container active:scale-95 text-m3-primary rounded-full transition-all border border-m3-outline shadow-sm hover:shadow-md"
            title="Swap locations"
          >
            <RefreshCw className="h-4 w-4 rotate-90" />
          </button>
        </div>

        <div className="md:col-span-5 space-y-1.5">
          <label className="block text-[9px] font-extrabold text-zinc-400 uppercase tracking-widest pl-2">
            Destination Station
          </label>
          <select
            value={destination}
            onChange={(e) => { setDestination(e.target.value); setExpandedResult(null); }}
            className="w-full px-4 py-2 bg-m3-surface hover:bg-zinc-50/50 border border-m3-outline rounded-full text-xs font-bold text-zinc-800 focus:outline-none focus:ring-1 focus:ring-m3-primary transition-all cursor-pointer shadow-sm"
          >
            {uniqueStations.map(s => (
              <option key={s} value={s} disabled={s === origin}>{s}</option>
            ))}
          </select>
        </div>

      </div>

      <div className="pt-5 border-t border-m3-outline-variant/20 space-y-4">
        {origin === destination ? (
          <div className="text-center p-4 text-xs text-rose-900 bg-rose-100/50 rounded-2xl border border-rose-200/40 flex items-center justify-center gap-2 font-semibold">
            <Info className="h-4.5 w-4.5 text-rose-600" />
            Origin and destination stations cannot be identical.
          </div>
        ) : searchResults.length === 0 ? (
          <div className="text-center p-10 bg-m3-surface-container/30 rounded-3xl border border-dashed border-m3-outline-variant/50">
            <Map className="h-8 w-8 text-zinc-400 mx-auto mb-2" />
            <p className="text-zinc-800 font-bold text-sm">No Direct Connections Today</p>
            <p className="text-zinc-500 text-xs mt-0.5 max-w-xs mx-auto leading-relaxed">
              We couldn't find any direct runs connecting {origin} and {destination} today. Consider a multi-leg itinerary.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <h4 className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-widest pl-1">
              DIRECT SOLUTIONS FOUND ({searchResults.length})
            </h4>

            {searchResults.map((result) => {
              const isExpanded = expandedResult === result.trainNo;
              return (
                <div 
                  key={result.trainNo}
                  className={`border rounded-2xl overflow-hidden transition-all duration-200 shadow-[0_1px_2px_rgba(0,0,0,0.01)] ${
                    isExpanded ? 'border-m3-primary ring-1 ring-m3-primary/20' : 'border-m3-outline-variant/40 hover:border-m3-outline-variant'
                  }`}
                >
                  <div 
                    onClick={() => setExpandedResult(isExpanded ? null : result.trainNo)}
                    className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 cursor-pointer select-none bg-m3-surface hover:bg-m3-surface-container/5"
                  >
                    <div className="flex items-center justify-between sm:justify-start gap-3">
                      <div>
                        <span className="font-mono font-extrabold text-zinc-900 text-sm block leading-none">{result.trainNo}</span>
                        <span className="block text-[8px] font-bold text-m3-primary uppercase tracking-wider mt-1.5 leading-none">{result.service} Class</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-left">
                        <span className="text-[9px] font-extrabold text-zinc-400 uppercase block mb-1">Departure</span>
                        <span className="font-mono font-extrabold text-zinc-950 text-sm leading-none block">{result.departure}</span>
                      </div>

                      <ArrowRight className="h-4 w-4 text-m3-primary" />

                      <div className="text-right">
                        <span className="text-[9px] font-extrabold text-zinc-400 uppercase block mb-1">Arrival</span>
                        <span className="font-mono font-extrabold text-zinc-950 text-sm leading-none block">{result.arrival}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 border-m3-outline-variant/10 pt-3 sm:pt-0">
                      <div className="flex items-center gap-1.5 text-zinc-600 font-mono text-xs">
                        <Clock className="h-4 w-4 text-zinc-400" />
                        <span className="font-bold">{formatDuration(result.durationMins)}</span>
                      </div>
                      <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                        {result.stopsCount === 0 ? 'non-stop' : `${result.stopsCount} stops`}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4.5 w-4.5 text-zinc-400" />
                      ) : (
                        <ChevronDown className="h-4.5 w-4.5 text-zinc-400" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="bg-m3-surface-container/30 p-4 sm:p-5 border-t border-m3-outline-variant/20">
                      <p className="text-[9px] font-extrabold text-zinc-500 uppercase tracking-widest mb-4">
                        DETAILED INTERMEDIATE STOPS
                      </p>
                      
                      <div className="relative pl-5 space-y-4">
                        <div className="absolute left-2.5 top-1.5 bottom-1.5 w-[1px] bg-m3-outline-variant/40"></div>
                        {result.stops.map((stop, sIdx) => {
                          const isStart = sIdx === 0;
                          const isEnd = sIdx === result.stops.length - 1;

                          return (
                            <div key={stop.sequence} className="relative flex items-center justify-between text-xs">
                              <span 
                                className={`absolute -left-[16px] h-3 w-3 rounded-full border-2 z-10 transition-all ${
                                  isStart || isEnd 
                                    ? 'bg-zinc-800 border-zinc-800 scale-105' 
                                    : 'bg-white border-m3-outline-variant'
                                }`}
                              />
                              <span className={`${isStart || isEnd ? 'font-bold text-zinc-900' : 'text-zinc-600 font-medium'}`}>
                                {stop.station}
                              </span>
                              <span className="font-mono text-zinc-500 text-[10px] font-semibold">
                                {isStart ? stop.departure : isEnd ? stop.arrival : stop.departure}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}

