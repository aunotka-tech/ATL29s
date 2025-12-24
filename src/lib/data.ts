import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where
} from 'firebase/firestore';
import { db } from './firebase'; 
import type { User, Trip, Message } from './types';

const convertDoc = <T>(docSnap: any): T => {
  return { id: docSnap.id, ...docSnap.data() } as T;
};

// --- ПОЛЬЗОВАТЕЛИ ---

export const getUsers = async (): Promise<User[]> => {
  const querySnapshot = await getDocs(collection(db, 'users'));
  const users = querySnapshot.docs.map(doc => convertDoc<User>(doc));
  return users.map(u => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = u;
    return userWithoutPassword as User;
  });
};

export const getUserById = async (id: string): Promise<User | undefined> => {
  const docRef = doc(db, 'users', id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) return convertDoc<User>(docSnap);
  return undefined;
};

export const getDrivers = async (): Promise<User[]> => {
  const allUsers = await getUsers();
  return allUsers.filter(u => u.role === 'водитель');
};

export const addUser = async (user: Omit<User, 'id' | 'avatarUrl'>): Promise<User> => {
  const userRef = await addDoc(collection(db, 'users'), { ...user, avatarUrl: '' });
  return { ...user, id: userRef.id, avatarUrl: '' };
};

export const deleteUser = async (userId: string): Promise<void> => {
  await deleteDoc(doc(db, 'users', userId));
};

export const updateUserRole = async (userId: string, role: User['role']): Promise<User> => {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, { role });
  const updatedSnap = await getDoc(userRef);
  return convertDoc<User>(updatedSnap);
};

export const updateUserPassword = async (userId: string, newPassword: string): Promise<User> => {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, { password: newPassword });
  const updatedSnap = await getDoc(userRef);
  return convertDoc<User>(updatedSnap);
};

export const updateUserAvatar = async (userId: string, avatarUrl: string): Promise<User> => {
  const userRef = doc(db, 'users', userId);
  await updateDoc(userRef, { avatarUrl });
  const updatedSnap = await getDoc(userRef);
  return convertDoc<User>(updatedSnap);
};

// --- РЕЙСЫ ---

export const getTrips = async (): Promise<Trip[]> => {
  const querySnapshot = await getDocs(collection(db, 'trips'));
  return querySnapshot.docs.map(doc => convertDoc<Trip>(doc));
};

export const addTrip = async (trip: Omit<Trip, 'id' | 'driverName' | 'photoUrls'>): Promise<Trip> => {
  const driver = await getUserById(trip.driverId);
  if (!driver) throw new Error('Driver not found');
  const newTripData = { ...trip, driverName: driver.name, photoUrls: [] };
  const tripRef = await addDoc(collection(db, 'trips'), newTripData);
  return { ...newTripData, id: tripRef.id };
};

export const updateTripStatus = async (tripId: string, status: Trip['status']): Promise<Trip> => {
  const tripRef = doc(db, 'trips', tripId);
  await updateDoc(tripRef, { status });
  const updatedSnap = await getDoc(tripRef);
  return convertDoc<Trip>(updatedSnap);
};

export const addPhotoToTrip = async (tripId: string, newPhotoUrls: string[]): Promise<Trip> => {
  const tripRef = doc(db, 'trips', tripId);
  const tripSnap = await getDoc(tripRef);
  if (!tripSnap.exists()) throw new Error('Trip not found');
  const currentPhotos = tripSnap.data().photoUrls || [];
  const updatedPhotos = [...currentPhotos, ...newPhotoUrls];
  await updateDoc(tripRef, { photoUrls: updatedPhotos });
  return { ...convertDoc<Trip>(tripSnap), photoUrls: updatedPhotos };
};

// --- СООБЩЕНИЯ (ИСПРАВЛЕНО) ---

export const getMessagesForUser = async(currentUserId: string): Promise<Message[]> => {
  const querySnapshot = await getDocs(collection(db, 'messages'));
  const allMessages = querySnapshot.docs.map(doc => convertDoc<Message>(doc));
  
  const user = await getUserById(currentUserId);
  if (!user) return [];

  return allMessages.filter(msg => 
    user.role === 'администратор' || // Админ видит всё
    msg.senderId === 'system' ||
    msg.recipientId === currentUserId ||
    msg.senderId === currentUserId ||
    msg.recipientId === user.role
  ).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
};

export const addMessage = async (message: Omit<Message, 'id' | 'timestamp' | 'isRead' | 'senderName' | 'readBy'>): Promise<Message> => {
  let senderName = 'Система';
  if (message.senderId !== 'system') {
    const sender = await getUserById(message.senderId);
    if (sender) senderName = sender.name;
  }

  const newMessageData = {
    ...message,
    timestamp: new Date().toISOString(),
    isRead: false,
    senderName,
    readBy: [],
    content: message.content,
  };

  const msgRef = await addDoc(collection(db, 'messages'), newMessageData);
  return { ...newMessageData, id: msgRef.id };
};

export const markMessagesAsRead = async (chatId: string, currentUserId: string): Promise<void> => {
  const user = await getUserById(currentUserId);
  if (!user) return;

  const querySnapshot = await getDocs(collection(db, 'messages'));
  const allMessages = querySnapshot.docs.map(doc => convertDoc<Message>(doc));

  const updates = allMessages.map(async (msg) => {
    const isBroadcast = msg.recipientId === 'водитель' || msg.recipientId === 'оператор';
    let needsUpdate = false;
    let updateData: any = {};

    if (!isBroadcast && msg.senderId === chatId && msg.recipientId === currentUserId && !msg.isRead) {
       needsUpdate = true;
       updateData.isRead = true;
    }

    if (isBroadcast && msg.recipientId === user.role && msg.readBy && !msg.readBy.includes(currentUserId)) {
       needsUpdate = true;
       updateData.readBy = [...(msg.readBy || []), currentUserId];
    }

    if (needsUpdate) {
        await updateDoc(doc(db, 'messages', msg.id), updateData);
    }
  });

  await Promise.all(updates);
};