import fs from 'fs/promises';
import path from 'path';
import type { User, Trip, Message } from './types';
import { format, subDays, addMonths } from 'date-fns';

// Path to the JSON file that acts as the database.
const dbPath = path.join(process.cwd(), 'src', 'lib', 'database.json');

// Type for the entire database structure.
type Database = {
  users: User[];
  trips: Trip[];
  messages: Message[];
};

// --- DATABASE HELPER FUNCTIONS ---

// Reads the entire database from the JSON file.
async function readDB(): Promise<Database> {
  try {
    const data = await fs.readFile(dbPath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // If the file doesn't exist, return a default structure.
    console.error("Could not read database file:", error);
    // This is a fallback and should ideally not happen if the file is checked in.
    return { users: [], trips: [], messages: [] };
  }
}

// Writes the entire database to the JSON file.
async function writeDB(db: Database): Promise<void> {
  await fs.writeFile(dbPath, JSON.stringify(db, null, 2), 'utf-8');
}


// --- DATA INTERACTION FUNCTIONS ---

export const getUsers = async (): Promise<User[]> => {
  const db = await readDB();
  // Never return passwords to the client
  return db.users.map(u => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = u;
    return userWithoutPassword;
  });
};

export const getUserById = async (id: string): Promise<User | undefined> => {
  const db = await readDB();
  return db.users.find(u => u.id === id);
}

export const getTrips = async (): Promise<Trip[]> => {
  const db = await readDB();
  return db.trips;
};

export const getDrivers = async (): Promise<User[]> => {
  const db = await readDB();
  const drivers = db.users.filter(u => u.role === 'водитель');
   // Never return passwords to the client
  return drivers.map(u => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = u;
    return userWithoutPassword;
  });
};

export const addUser = async (user: Omit<User, 'id' | 'avatarUrl'>): Promise<User> => {
  const db = await readDB();
  const newUser: User = { ...user, id: `user-${Date.now()}`, avatarUrl: '' };
  db.users.push(newUser);
  await writeDB(db);
  return newUser;
};

export const addTrip = async (trip: Omit<Trip, 'id' | 'driverName' | 'photoUrls'>): Promise<Trip> => {
  const db = await readDB();
  const driver = db.users.find(u => u.id === trip.driverId);
  if (!driver) {
    throw new Error('Driver not found');
  }
  const newTrip: Trip = { ...trip, id: `trip-${Date.now()}`, driverName: driver.name, photoUrls: [] };
  db.trips.push(newTrip);
  await writeDB(db);
  return newTrip;
};

export const deleteUser = async (userId: string): Promise<void> => {
    const db = await readDB();
    const userIndex = db.users.findIndex(u => u.id === userId);
    if (userIndex === -1) {
        throw new Error('User not found');
    }
    
    const deletedUser = db.users[userIndex];
    if (deletedUser.role === 'водитель') {
        db.trips = db.trips.filter(t => t.driverId !== userId);
    }
    
    db.users.splice(userIndex, 1);
    await writeDB(db);
}

export const updateUserRole = async (userId: string, role: User['role']): Promise<User> => {
    const db = await readDB();
    const user = db.users.find(u => u.id === userId);
    if (!user) {
        throw new Error('User not found');
    }
    user.role = role;
    await writeDB(db);
    return user;
}

export const updateUserPassword = async (userId: string, newPassword: string): Promise<User> => {
    const db = await readDB();
    const user = db.users.find(u => u.id === userId);
    if (!user) {
        throw new Error('User not found');
    }
    user.password = newPassword;
    await writeDB(db);
    return user;
}

export const updateUserAvatar = async (userId: string, avatarUrl: string): Promise<User> => {
    const db = await readDB();
    const user = db.users.find(u => u.id === userId);
    if (!user) {
        throw new Error('User not found');
    }
    user.avatarUrl = avatarUrl;
    await writeDB(db);
    return user;
}

export const updateTripStatus = async (tripId: string, status: Trip['status']): Promise<Trip> => {
    const db = await readDB();
    const trip = db.trips.find(t => t.id === tripId);
    if (!trip) {
        throw new Error('Trip not found');
    }
    trip.status = status;
    await writeDB(db);
    return trip;
}

export const addPhotoToTrip = async (tripId: string, newPhotoUrls: string[]): Promise<Trip> => {
    const db = await readDB();
    const trip = db.trips.find(t => t.id === tripId);
    if (!trip) {
        throw new Error('Trip not found');
    }
    if (!trip.photoUrls) {
        trip.photoUrls = [];
    }
    trip.photoUrls.push(...newPhotoUrls);
    await writeDB(db);
    return trip;
}

export const getMessagesForUser = async(currentUserId: string): Promise<Message[]> => {
    const db = await readDB();
    const user = db.users.find(u => u.id === currentUserId);
    if (!user) return [];

    return db.messages.filter(msg => 
        msg.senderId === 'system' ||
        msg.recipientId === currentUserId ||
        msg.senderId === currentUserId ||
        msg.recipientId === user.role
    ).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

export const addMessage = async (message: Omit<Message, 'id' | 'timestamp' | 'isRead' | 'senderName' | 'readBy'>): Promise<Message> => {
    const db = await readDB();
    const sender = db.users.find(u => u.id === message.senderId);
    
    if (!sender && message.senderId !== 'system') throw new Error("Sender not found");

    const newMessage: Message = {
        ...message,
        id: `msg-${Date.now()}`,
        timestamp: new Date().toISOString(),
        isRead: false,
        senderName: message.senderId === 'system' ? 'Система' : sender!.name,
        readBy: [],
        content: message.content,
    };
    db.messages.push(newMessage);
    await writeDB(db);
    return newMessage;
};

export const markMessagesAsRead = async (chatId: string, currentUserId: string): Promise<void> => {
    const db = await readDB();
    const user = db.users.find(u => u.id === currentUserId);
    if (!user) return;

    db.messages.forEach(msg => {
        const isBroadcast = msg.recipientId === 'водитель' || msg.recipientId === 'оператор';
        
        if (!isBroadcast && msg.senderId === chatId && msg.recipientId === currentUserId && !msg.isRead) {
            msg.isRead = true;
        }

        if (isBroadcast && msg.recipientId === user.role && msg.readBy && !msg.readBy.includes(currentUserId)) {
             msg.readBy.push(currentUserId);
        }
    });

    await writeDB(db);
};
