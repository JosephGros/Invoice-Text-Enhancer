export interface Settings {
  language: 'sv' | 'en';
  style: 'short' | 'standard' | 'polished';
  format: 'paragraph' | 'bullets' | 'json';
  alts: number;
  estimateTime: boolean;
  totalHours: number | null;
}

export interface TimeItem {
  task: string;
  minutes: number;
}

export interface InvoiceResponse {
  output: string;
  format: 'json' | 'text';
  timeItems: TimeItem[];
  duration: number;
}

export interface Note {
  id: number;
  user_id: number;
  date: string;
  time: string;
  description: string;
  created_at: string;
}

export interface AuthUser {
  email: string;
  token: string;
}
