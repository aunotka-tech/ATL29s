export type User = {
  id: string;
  name: string;
  username: string;
  password?: string; // This is only used for in-memory data, never sent to client
  role: 'администратор' | 'оператор' | 'водитель';
  avatarUrl?: string;
};

export type Trip = {
  id: string;
  driverId: string;
  driverName: string;
  date: string; // ISO 8601 format: YYYY-MM-DD
  loadingLocation: string;
  unloadingLocation: string;
  status: 'Запланирован' | 'В работе' | 'Выполнен' | 'Отменен';
  earnings: number;
  photoUrls?: string[];
};

export type Message = {
  id: string;
  senderId: string;
  senderName: string;
  recipientId: string; // User ID or role ('водитель', 'оператор')
  content: string;
  timestamp: string; // ISO string
  isRead: boolean;
  readBy: string[]; // Array of user IDs who have read a broadcast message
  type: 'text' | 'audio';
};

export type Chat = {
  id: string; // Can be other user's ID or a broadcast channel ID
  name: string;
  lastMessage: Message | null;
  unreadCount: number;
  isBroadcast: boolean;
  avatarUrl?: string;
};
