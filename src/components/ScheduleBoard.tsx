import React, { useState } from 'react';
import { 
  Search, Train, ArrowRight, ChevronDown, ChevronUp, MapPin, 
  Clock, Star, Award, Medal, Compass, Gauge, Navigation
} from 'lucide-react';
import { TrainData, StopInfo } from '../types.js';

interface ScheduleBoardProps {
  trains: TrainData[];
}

export default function ScheduleBoard({ trains }: ScheduleBoardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [serviceFilter, setServiceFilter] = useState<'ALL' | 'ETS_PLATINUM_BIZ' | 'ETS_GOLD_SILVER' | 'KOMUTER' | 'INTERCITY_SHUTTLE'>('ALL');
  const [expandedTrain, setExpandedTrain] = useState<string | null>(null);

  const getLiveStatus = (departureStr: string, arrivalStr: string, isActiveToday: boolean) => {
    if (!isActiveToday) {
      return { 
        text: 'offline today', 
        color: 'text-zinc-500 bg-zinc-100 border-transparent font-medium',
        dot: 'bg-zinc-400'
      };
    }

    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    const [depH, depM] = departureStr.split(':').map(Number);
    const [arrH, arrM] = arrivalStr.split(':').map(Number);

    const depMins = depH * 60 + depM;
    let arrMins = arrH * 60 + arrM;
    if (arrMins < depMins) arrMins += 24 * 60;

    const diffToDep = depMins - currentMins;
    const diffToArr = arrMins - currentMins;

    if (diffToArr < 0) {
      return { 
        text: 'arrived', 
        color: 'text-zinc-600 bg-zinc-100 border-transparent font-medium',
        dot: 'bg-zinc-400'
      };
    }
    if (currentMins >= depMins && currentMins <= arrMins) {
      return { 
        text: 'en route', 
        color: 'text-emerald-900 bg-emerald-100 border-transparent font-bold',
        dot: 'bg-emerald-500 animate-pulse'
      };
    }
    if (diffToDep >= -10 && diffToDep <= 0) {
      return { 
        text: 'departing', 
        color: 'text-rose-900 bg-rose-100 border-transparent font-bold',
        dot: 'bg-rose-500 animate-pulse'
      };
    }
    if (diffToDep > 0 && diffToDep <= 30) {
      return { 
        text: 'boarding', 
        color: 'text-amber-900 bg-amber-100 border-transparent font-bold',
        dot: 'bg-amber-500'
      };
    }
    if (diffToDep > 30 && diffToDep <= 90) {
      return { 
        text: 'on time', 
        color: 'text-m3-on-primary-container bg-m3-primary-container border-transparent font-bold',
        dot: 'bg-m3-primary'
      };
    }

    return { 
      text: 'scheduled', 
      color: 'text-zinc-700 bg-m3-surface-container-high border-transparent font-semibold',
      dot: 'bg-zinc-500'
    };
  };

  const getServiceBadge = (service: string) => {
    switch (service) {
      case 'Platinum':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-zinc-900 text-[9px] font-bold font-sans tracking-wider text-white shadow-sm">
            PLATINUM
          </span>
        );
      case 'Gold':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#ffe082]/40 text-[#6d4c41] text-[9px] font-bold font-sans tracking-wider">
            GOLD
          </span>
        );
      case 'Silver':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-zinc-200 text-zinc-700 text-[9px] font-bold font-sans tracking-wider">
            SILVER
          </span>
        );
      case 'Business':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#f3e5f5] text-[#6a1b9a] text-[9px] font-bold font-sans tracking-wider shadow-sm">
            BUSINESS
          </span>
        );
      case 'Komuter':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#e3f2fd] text-[#0d47a1] text-[9px] font-bold font-sans tracking-wider">
            KOMUTER
          </span>
        );
      case 'Intercity':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#e8f5e9] text-[#1b5e20] text-[9px] font-bold font-sans tracking-wider">
            INTERCITY
          </span>
        );
      case 'Shuttle':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#fff3e0] text-[#e65100] text-[9px] font-bold font-sans tracking-wider">
            SHUTTLE
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-m3-surface-container-high text-zinc-700 text-[9px] font-bold font-sans tracking-wider">
            {service.toUpperCase()}
          </span>
        );
    }
  };

  const filteredTrains = trains.filter(t => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      t.trainNo.toLowerCase().includes(query) ||
      t.from.toLowerCase().includes(query) ||
      t.to.toLowerCase().includes(query) ||
      t.service.toLowerCase().includes(query) ||
      t.allStops.some(s => s.station.toLowerCase().includes(query));

    if (!matchesSearch) return false;

    switch (serviceFilter) {
      case 'ETS_PLATINUM_BIZ':
        return t.service === 'Platinum' || t.service === 'Business';
      case 'ETS_GOLD_SILVER':
        return t.service === 'Gold' || t.service === 'Silver' || t.service === 'ETS';
      case 'KOMUTER':
        return t.service === 'Komuter';
      case 'INTERCITY_SHUTTLE':
        return t.service === 'Intercity' || t.service === 'Shuttle';
      case 'ALL':
      default:
        return true;
    }
  });

  const toggleExpand = (trainNo: string) => {
    if (expandedTrain === trainNo) {
      setExpandedTrain(null);
    } else {
      setExpandedTrain(trainNo);
    }
  };

  const getTrackingProgress = (stops: StopInfo[]) => {
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    let currentStopIndex = -1;
    let nextStopIndex = -1;
    let legProgressPercent = 0; // percentage through the active leg

    for (let i = 0; i < stops.length; i++) {
      const stop = stops[i];
      const [depH, depM] = stop.departure.split(':').map(Number);
      const stopMins = depH * 60 + depM;

      if (currentMins >= stopMins) {
        currentStopIndex = i;
      } else if (nextStopIndex === -1) {
        nextStopIndex = i;
      }
    }

    if (currentStopIndex !== -1 && nextStopIndex !== -1) {
      const currentStop = stops[currentStopIndex];
      const nextStop = stops[nextStopIndex];
      
      const [curH, curM] = currentStop.departure.split(':').map(Number);
      const [nxtH, nxtM] = nextStop.arrival.split(':').map(Number);

      const curMins = curH * 60 + curM;
      let nxtMins = nxtH * 60 + nxtM;
      if (nxtMins < curMins) nxtMins += 24 * 60;

      let adjustedCurrent = currentMins;
      if (adjustedCurrent < curMins) adjustedCurrent += 24 * 60;

      const totalLegDuration = nxtMins - curMins;
      const elapsedLegDuration = adjustedCurrent - curMins;

      if (totalLegDuration > 0) {
        legProgressPercent = Math.min(Math.max((elapsedLegDuration / totalLegDuration) * 100, 0), 100);
      }
    }

    return {
      currentStopIndex,
      nextStopIndex,
      legProgressPercent,
      isFullyCompleted: currentStopIndex === stops.length - 1
    };
  };

  return (
    <div className="space-y-4">
      
      <div className="bg-m3-surface-container rounded-3xl p-5 border border-m3-outline-variant/30 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
          <div>
            <h3 className="text-sm font-bold tracking-tight font-sans text-zinc-900 uppercase">Train Directory</h3>
            <p className="text-xs text-zinc-500 font-medium mt-0.5">Filter Malaysian Railways timetables and real-time statuses</p>
          </div>
          
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-zinc-500 h-4 w-4" />
            <input
              type="text"
              placeholder="Filter by train number, station..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-m3-outline/40 rounded-full text-xs font-medium font-sans focus:outline-none focus:ring-1 focus:ring-m3-primary focus:border-m3-primary bg-m3-surface hover:bg-zinc-50/50 transition-colors placeholder-zinc-400 text-zinc-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-3.5 border-t border-m3-outline-variant/20">
          {[
            { id: 'ALL', label: 'All Services' },
            { id: 'ETS_PLATINUM_BIZ', label: 'ETS Premium / Biz' },
            { id: 'ETS_GOLD_SILVER', label: 'ETS Gold / Silver' },
            { id: 'KOMUTER', label: 'KTM Komuter' },
            { id: 'INTERCITY_SHUTTLE', label: 'Intercity & Shuttle' },
          ].map((tab) => {
            const isSelected = serviceFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setServiceFilter(tab.id as any)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold tracking-tight transition-all duration-150 ${
                  isSelected
                    ? 'bg-m3-secondary-container text-m3-on-secondary-container shadow-sm border-transparent'
                    : 'bg-m3-surface hover:bg-m3-surface-container text-zinc-600 border border-m3-outline-variant/40'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3.5">
        {filteredTrains.length === 0 ? (
          <div className="bg-m3-surface rounded-3xl p-12 border border-m3-outline-variant/30 text-center flex flex-col items-center justify-center space-y-4">
            <div className="h-14 w-14 rounded-full bg-m3-surface-container flex items-center justify-center text-zinc-400">
              <Train className="h-7 w-7" />
            </div>
            <div>
              <p className="text-zinc-800 font-bold text-sm">No trains match filters</p>
              <p className="text-zinc-500 text-xs max-w-xs mt-0.5 mx-auto leading-relaxed">
                Try adjusting your search keyword or selecting a different service category.
              </p>
            </div>
            <button 
              onClick={() => { setSearchQuery(''); setServiceFilter('ALL'); }}
              className="px-5 py-2 bg-m3-primary text-white hover:bg-opacity-90 text-xs font-bold rounded-full transition-all shadow-sm"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredTrains.map((train) => {
            const status = getLiveStatus(train.departure, train.arrival, train.isActiveToday);
            const isExpanded = expandedTrain === train.trainNo;
            const progress = progressTracking(train.allStops, train.isActiveToday);

            function progressTracking(stops: StopInfo[], isActive: boolean) {
              if (!isActive) return null;
              return getTrackingProgress(stops);
            }

            return (
              <div 
                key={train.trainNo}
                className={`bg-m3-surface rounded-2xl border transition-all duration-200 overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.01)] ${
                  isExpanded ? 'border-m3-primary ring-1 ring-m3-primary/20' : 'border-m3-outline-variant/40 hover:border-m3-outline-variant hover:bg-m3-surface-container/5'
                }`}
              >
                <div 
                  onClick={() => toggleExpand(train.trainNo)}
                  className="p-4 sm:p-5 cursor-pointer select-none flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between lg:justify-start gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-extrabold font-mono tracking-tight text-zinc-900 min-w-[70px]">
                        {train.trainNo}
                      </span>
                      {getServiceBadge(train.service)}
                    </div>
                    
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold ${status.color}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`}></span>
                      <span className="uppercase tracking-wider font-sans">{status.text}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between lg:justify-center flex-1 gap-4 border-t lg:border-t-0 border-m3-outline-variant/10 pt-3.5 lg:pt-0">
                    <div className="text-left">
                      <span className="block text-[9px] font-extrabold text-zinc-400 uppercase tracking-widest leading-none mb-1.5">Departure</span>
                      <span className="font-mono text-sm font-bold text-zinc-900 block leading-none">{train.departure}</span>
                      <span className="text-xs text-zinc-600 font-semibold truncate max-w-[100px] sm:max-w-[160px] block mt-1.5">
                        {train.from}
                      </span>
                    </div>

                    <div className="flex-1 flex flex-col items-center max-w-[80px] sm:max-w-[120px] px-2">
                      <span className="text-[10px] text-zinc-500 font-semibold mb-1 leading-none">
                        {train.allStops.length} stops
                      </span>
                      <div className="w-full border-t border-m3-outline-variant/60 relative my-1">
                        <ArrowRight className="h-3.5 w-3.5 text-m3-primary absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white px-1" />
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="block text-[9px] font-extrabold text-zinc-400 uppercase tracking-widest leading-none mb-1.5">Arrival</span>
                      <span className="font-mono text-sm font-bold text-zinc-900 block leading-none">{train.arrival}</span>
                      <span className="text-xs text-zinc-600 font-semibold truncate max-w-[100px] sm:max-w-[160px] block mt-1.5">
                        {train.to}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between lg:justify-end gap-4 border-t lg:border-t-0 border-m3-outline-variant/10 pt-3.5 lg:pt-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Plat</span>
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-m3-secondary-container text-m3-on-secondary-container font-extrabold font-mono text-xs shadow-sm">
                        {train.platform}
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4.5 w-4.5 text-zinc-400 hidden sm:block" />
                    ) : (
                      <ChevronDown className="h-4.5 w-4.5 text-zinc-400 hidden sm:block" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="bg-m3-surface-container/30 border-t border-m3-outline-variant/20 p-4 sm:p-5">
                    <h4 className="text-[10px] font-extrabold text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-1.5 font-sans">
                      <MapPin className="h-4 w-4 text-m3-primary" /> TIMELINE & REAL-TIME TRANSIT PATH
                    </h4>
                    
                    <div className="relative pl-5 sm:pl-7 space-y-4">
                      
                      <div className="absolute left-2 top-2 bottom-2 w-[1px] bg-m3-outline-variant/40"></div>
                      
                      {progress && !progress.isFullyCompleted && progress.currentStopIndex !== -1 && (
                        <div 
                          className="absolute left-2 bg-emerald-500"
                          style={{
                            top: `${(progress.currentStopIndex / (train.allStops.length - 1)) * 100}%`,
                            bottom: `${100 - ((progress.currentStopIndex + 1) / (train.allStops.length - 1)) * 100}%`,
                            width: '1px',
                            transition: 'all 0.5s ease-in-out'
                          }}
                        />
                      )}

                      {train.allStops.map((stop, index) => {
                        let isCompleted = false;
                        let isNext = false;
                        let isCurrent = false;

                        if (progress) {
                          if (progress.isFullyCompleted) {
                            isCompleted = true;
                          } else {
                            if (index < progress.currentStopIndex) isCompleted = true;
                            if (index === progress.currentStopIndex) isCurrent = true;
                            if (index === progress.nextStopIndex) isNext = true;
                          }
                        }

                        let dotColor = 'bg-zinc-100 border-m3-outline-variant';
                        let textColor = 'text-zinc-500 font-medium';
                        let timeColor = 'text-zinc-400';

                        if (isCompleted) {
                          dotColor = 'bg-zinc-800 border-zinc-800';
                          textColor = 'text-zinc-800 font-semibold';
                          timeColor = 'text-zinc-600 font-mono';
                        } else if (isCurrent) {
                          dotColor = 'bg-emerald-500 border-emerald-500 animate-pulse scale-110';
                          textColor = 'text-emerald-800 font-bold';
                          timeColor = 'text-emerald-700 font-mono font-bold';
                        } else if (isNext) {
                          dotColor = 'bg-amber-500 border-amber-500 scale-110';
                          textColor = 'text-zinc-900 font-bold';
                          timeColor = 'text-amber-700 font-mono font-bold';
                        }

                        return (
                          <div 
                            key={stop.sequence} 
                            className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                          >
                            <span 
                              className={`absolute -left-[16px] sm:-left-[21.5px] top-1.5 h-3 w-3 rounded-full border-2 z-10 transition-all ${dotColor}`}
                            />

                            <div>
                              <span className={`text-xs ${textColor}`}>
                                {stop.station}
                              </span>
                              {isCurrent && (
                                <span className="inline-block ml-2 px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[8px] font-bold uppercase tracking-wider">
                                  departed
                                </span>
                              )}
                              {isNext && (
                                <span className="inline-block ml-2 px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 text-[8px] font-bold uppercase tracking-wider">
                                  next
                                </span>
                              )}
                            </div>

                            {/* Timings */}
                            <div className="flex items-center gap-1.5">
                              <Clock className={`h-3 w-3 ${timeColor}`} />
                              <span className={`text-[10px] font-mono ${timeColor}`}>
                                {stop.arrival === stop.departure ? (
                                  <span>{stop.arrival}</span>
                                ) : (
                                  <span>{stop.arrival} → {stop.departure}</span>
                                )}
                              </span>
                            </div>
                          </div>
                        );
                      })}

                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}

