export interface Message {
  id: string;
  role: 'user' | 'client' | 'system';
  content: string;
  timestamp: number;
}

export interface Session {
  id: string;
  name: string;
  messages: Message[];
  date: number;
}
