import React from 'react';
import { Train, Radio, Navigation, CheckCircle2 } from 'lucide-react';
import { TrainData } from '../types.js';

interface SystemStatsProps {
  trains: TrainData[];
}

export default function SystemStats({ trains }: SystemStatsProps) {
  const activeTrains = trains.filter(t => t.isActiveToday);
  
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTotalMinutes = currentHour * 60 + currentMinute;

  let enRouteCount = 0;
  let boardingCount = 0;
  let arrivedCount = 0;
  let scheduledCount = 0;

  activeTrains.forEach(train => {
    const [depH, depM] = train.departure.split(':').map(Number);
    const [arrH, arrM] = train.arrival.split(':').map(Number);
    
    const depMins = depH * 60 + depM;
    let arrMins = arrH * 60 + arrM;
    
    if (arrMins < depMins) {
      arrMins += 24 * 60;
    }

    let adjustedCurrent = currentTotalMinutes;
    if (adjustedCurrent < depMins && depMins > 20 * 60 && arrMins >= 24 * 60) {
      adjustedCurrent += 24 * 60;
    }

    const diffToDep = depMins - currentTotalMinutes;

    if (adjustedCurrent >= depMins && adjustedCurrent <= arrMins) {
      enRouteCount++;
    } else if (diffToDep > 0 && diffToDep <= 30) {
      boardingCount++;
    } else if (adjustedCurrent > arrMins) {
      arrivedCount++;
    } else {
      scheduledCount++;
    }
  });

  const uniqueStationsCount = Array.from(
    new Set(trains.flatMap(t => t.allStops.map(s => s.station)))
  ).length;

  const stats = [
    {
      label: 'Active Departures',
      value: activeTrains.length,
      subtext: `${trains.length} registered on route`,
      icon: Train,
      color: 'bg-m3-primary-container text-m3-primary',
    },
    {
      label: 'Currently En Route',
      value: enRouteCount,
      subtext: boardingCount > 0 ? `${boardingCount} boarding now` : 'Real-time telemetry',
      icon: Radio,
      color: 'bg-emerald-100 text-emerald-800',
    },
    {
      label: 'Hubs Connected',
      value: uniqueStationsCount,
      subtext: 'Across Malaysia & SG',
      icon: Navigation,
      color: 'bg-purple-100 text-purple-800',
    },
    {
      label: 'Runs Finished',
      value: arrivedCount,
      subtext: `${scheduledCount} remaining scheduled`,
      icon: CheckCircle2,
      color: 'bg-amber-100 text-amber-800',
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <div 
          key={i} 
          className="bg-m3-surface-container hover:bg-m3-surface-container-high/80 rounded-2xl p-4 border border-m3-outline-variant/30 flex items-start justify-between transition-all duration-200"
        >
          <div className="space-y-2 flex-1 min-w-0 pr-2">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest block font-sans truncate">
              {stat.label}
            </span>
            <span className="text-3xl font-extrabold font-mono tracking-tight text-zinc-900 block leading-none">
              {stat.value.toString().padStart(2, '0')}
            </span>
            <span className="text-[11px] text-zinc-500 font-medium block truncate pt-1 leading-normal">
              {stat.subtext}
            </span>
          </div>
          <div className={`h-10 w-10 rounded-xl ${stat.color} flex items-center justify-center shrink-0 shadow-sm`}>
            <stat.icon className="h-5 w-5" />
          </div>
        </div>
      ))}
    </div>
  );
}

