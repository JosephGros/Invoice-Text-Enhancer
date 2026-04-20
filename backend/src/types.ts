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

export interface User {
  id: number;
  email: string;
  passwordHash: string;
  apiKey: string | null;
  createdAt: string;
}

export interface Note {
  id: number;
  userId: number;
  date: string;
  time: string;
  description: string;
  createdAt: string;
}

export interface AuthPayload {
  userId: number;
  email: string;
}
