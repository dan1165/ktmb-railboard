export interface StopInfo {
  station: string;
  arrival: string;
  departure: string;
  sequence: number;
}

export interface TrainData {
  trainNo: string;
  service: string;
  isActiveToday: boolean;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  platform: string;
  allStops: StopInfo[];
}

export interface ServerStatus {
  status: 'ok' | 'error' | 'warming_up';
  lastUpdated: string | null;
  totalTrainsCount: number;
  activeTodayCount: number;
  isFallback: boolean;
  error?: string;
}

export interface RouteSearchParams {
  origin: string;
  destination: string;
  date?: string;
}

export interface RouteSearchResult {
  trainNo: string;
  service: string;
  departure: string;
  arrival: string;
  durationMins: number;
  originSeq: number;
  destSeq: number;
  stopsCount: number;
  isActiveToday: boolean;
  stops: StopInfo[];
}
