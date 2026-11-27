import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import AdmZip from 'adm-zip';
import dotenv from 'dotenv';
import { TrainData, ServerStatus, StopInfo } from './src/types.js';

dotenv.config();

const app = express();
const PORT = 3000;

let trainsCache: TrainData[] = [];
let cacheStatus: ServerStatus = {
  status: 'warming_up',
  lastUpdated: null,
  totalTrainsCount: 0,
  activeTodayCount: 0,
  isFallback: false
};
let isFetching = false;

function parseCSV(content: string): Record<string, string>[] {
  const lines = content.split(/\r?\n/);
  if (lines.length === 0 || !lines[0]) return [];
  
  const headers = parseCSVLine(lines[0]);
  const result: Record<string, string>[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const values = parseCSVLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    result.push(row);
  }
  return result;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result.map(v => v.replace(/^"|"$/g, '').trim());
}

function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function cleanTime(t: string): string {
  if (!t) return '--:--';
  const parts = t.split(':');
  if (parts.length >= 2) {
    const h = parseInt(parts[0], 10) % 24;
    return `${h.toString().padStart(2, '0')}:${parts[1]}`;
  }
  return t;
}

function getServiceClass(route: string, trainNo: string): string {
  const r = route.toUpperCase();
  const t = trainNo.toUpperCase();
  if (r.includes('KOMUTER') || t.startsWith('KM')) {
    return 'Komuter';
  }
  if (r.includes('INTERCITY') || r.includes('TIMURAN') || r.includes('SELATAN') || t.startsWith('ERT')) {
    return 'Intercity';
  }
  if (t.startsWith('ES') && t.length <= 6) {
    const numPart = t.slice(2);
    if (!isNaN(Number(numPart)) && numPart.trim() !== '') {
      return 'Silver';
    }
  }
  if (r.includes('SHUTTLE') || r.includes('TEBRAU')) {
    return 'Shuttle';
  }
  if (r.includes('PLATINUM') || t.startsWith('EP')) {
    return 'Platinum';
  }
  if (r.includes('GOLD') || t.startsWith('EG')) {
    return 'Gold';
  }
  if (r.includes('SILVER') || t.startsWith('ES')) {
    return 'Silver';
  }
  if (r.includes('BUSINESS') || t.startsWith('EB')) {
    return 'Business';
  }
  if (r.includes('ETS') || r.includes('ELECTRIC')) {
    return 'ETS';
  }
  return 'KTMB Train';
}

async function fetchAndProcessGTFS() {
  if (isFetching) return;
  isFetching = true;
  console.log('Fetching live GTFS feed from KTMB...');
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000); // 12 seconds timeout

    const resp = await fetch('https://api.data.gov.my/gtfs-static/ktmb', {
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);

    if (!resp.ok) {
      throw new Error(`Government data portal returned HTTP ${resp.status}`);
    }

    const arrayBuf = await resp.arrayBuffer();
    const zip = new AdmZip(Buffer.from(arrayBuf));
    const zipEntries = zip.getEntries();
    
    const fileContents: Record<string, string> = {};
    for (const entry of zipEntries) {
      if (!entry.isDirectory && entry.entryName.endsWith('.txt')) {
        fileContents[entry.entryName] = entry.getData().toString('utf8');
      }
    }

    const stopsRaw = fileContents['stops.txt'];
    const routesRaw = fileContents['routes.txt'];
    const tripsRaw = fileContents['trips.txt'];
    const stopTimesRaw = fileContents['stop_times.txt'];
    const calendarRaw = fileContents['calendar.txt'];
    const calendarDatesRaw = fileContents['calendar_dates.txt'];

    if (!stopsRaw || !routesRaw || !tripsRaw || !stopTimesRaw || !calendarRaw) {
      throw new Error('GTFS zip file is missing required files');
    }

    const stops = parseCSV(stopsRaw);
    const routes = parseCSV(routesRaw);
    const trips = parseCSV(tripsRaw);
    const stopTimes = parseCSV(stopTimesRaw);
    const calendar = parseCSV(calendarRaw);
    const calendarDates = calendarDatesRaw ? parseCSV(calendarDatesRaw) : [];

    const stopMap: Record<string, string> = {};
    for (const s of stops) {
      stopMap[s.stop_id] = s.stop_name;
    }

    const routeMap: Record<string, string> = {};
    for (const r of routes) {
      routeMap[r.route_id] = r.route_short_name || r.route_long_name || '';
    }

    const now = new Date();
    const todayDateStr = now.getFullYear().toString() + 
      (now.getMonth() + 1).toString().padStart(2, '0') + 
      now.getDate().toString().padStart(2, '0');
    
    const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const weekday = weekdays[now.getDay()];

    const activeServices: Record<string, boolean> = {};
    for (const c of calendar) {
      if (todayDateStr >= c.start_date && todayDateStr <= c.end_date) {
        if (c[weekday] === '1') {
          activeServices[c.service_id] = true;
        }
      }
    }

    for (const cd of calendarDates) {
      if (cd.date === todayDateStr) {
        if (cd.exception_type === '1') {
          activeServices[cd.service_id] = true;
        } else if (cd.exception_type === '2') {
          activeServices[cd.service_id] = false;
        }
      }
    }

    interface BestTrip {
      tripId: string;
      isActive: boolean;
      service: string;
    }
    const trainNoToBestTrip: Record<string, BestTrip> = {};
    for (const t of trips) {
      let trainNo = (t.trip_short_name || '').trim();
      if (!trainNo) {
        trainNo = t.trip_id;
      }
      const isActive = !!activeServices[t.service_id];
      const routeName = routeMap[t.route_id] || '';
      const serviceType = getServiceClass(routeName, trainNo);

      const existing = trainNoToBestTrip[trainNo];
      if (!existing || (!existing.isActive && isActive)) {
        trainNoToBestTrip[trainNo] = {
          tripId: t.trip_id,
          isActive,
          service: serviceType
        };
      }
    }

    const targetTrips: Record<string, TrainData> = {};
    for (const [trainNo, info] of Object.entries(trainNoToBestTrip)) {
      targetTrips[info.tripId] = {
        trainNo,
        service: info.service,
        isActiveToday: info.isActive,
        from: '',
        to: '',
        departure: '',
        arrival: '',
        platform: '-',
        allStops: []
      };
    }

    for (const st of stopTimes) {
      const trip = targetTrips[st.trip_id];
      if (trip) {
        const seq = parseInt(st.stop_sequence, 10);
        const stopName = stopMap[st.stop_id] || st.stop_id;
        trip.allStops.push({
          sequence: seq,
          station: toTitleCase(stopName),
          arrival: cleanTime(st.arrival_time),
          departure: cleanTime(st.departure_time)
        });
      }
    }

    const parsedTrains: TrainData[] = [];
    const reETS = /^(EP|EG|ES|EB)(\d+)$/i;

    for (const trip of Object.values(targetTrips)) {
      if (trip.allStops.length < 2) continue;

      trip.allStops.sort((a, b) => a.sequence - b.sequence);

      trip.from = trip.allStops[0].station;
      trip.to = trip.allStops[trip.allStops.length - 1].station;
      trip.departure = trip.allStops[0].departure;
      trip.arrival = trip.allStops[trip.allStops.length - 1].arrival;

      const platforms = ['1', '2', '3', '4'];
      const trainNoNum = parseInt(trip.trainNo.replace(/\D/g, ''), 10) || 0;
      trip.platform = platforms[trainNoNum % platforms.length];

      if (reETS.test(trip.trainNo)) {
        trip.trainNo = trip.trainNo.toUpperCase().replace(reETS, '$1 $2');
      }

      parsedTrains.push(trip);
    }

    parsedTrains.sort((a, b) => a.trainNo.localeCompare(b.trainNo, undefined, { numeric: true }));

    if (parsedTrains.length > 0) {
      trainsCache = parsedTrains;
      cacheStatus = {
        status: 'ok',
        lastUpdated: new Date().toISOString(),
        totalTrainsCount: parsedTrains.length,
        activeTodayCount: parsedTrains.filter(t => t.isActiveToday).length,
        isFallback: false
      };
      console.log(`Live GTFS parsing succeeded. Loaded ${parsedTrains.length} trains.`);
    } else {
      throw new Error('GTFS data processed but resulted in 0 valid trains.');
    }
  } catch (err: any) {
    console.error('Error loading GTFS live data from government API:', err.message);
    trainsCache = [];
    cacheStatus = {
      status: 'error',
      lastUpdated: null,
      totalTrainsCount: 0,
      activeTodayCount: 0,
      isFallback: false,
      error: err.message || 'Unable to connect to government GTFS API'
    };
  } finally {
    isFetching = false;
  }
}

fetchAndProcessGTFS();

setInterval(fetchAndProcessGTFS, 30 * 60 * 1000);

app.use(express.json());

app.get('/api/trains', (req, res) => {
  if (cacheStatus.status === 'error') {
    res.status(503).json({ error: cacheStatus.error || 'API Offline' });
    return;
  }
  if (cacheStatus.status === 'warming_up' && trainsCache.length === 0) {
    res.status(503).json({ error: 'API is warming up, please retry in a moment.' });
    return;
  }
  res.json(trainsCache);
});

app.get('/api/status', (req, res) => {
  res.json(cacheStatus);
});

app.post('/api/refresh', async (req, res) => {
  if (isFetching) {
    res.json({ message: 'Refresh already in progress', status: cacheStatus });
    return;
  }
  fetchAndProcessGTFS().catch(err => console.error('Manual refresh fail', err));
  res.json({ message: 'Refresh triggered', status: { ...cacheStatus, status: 'warming_up' } });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express custom server listening on port ${PORT}`);
  });
}

startServer();
