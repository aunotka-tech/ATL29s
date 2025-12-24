// 'use server'; <--- УДАЛЕНО

// import { revalidatePath } from 'next/cache'; <--- УДАЛЕНО, в APK это не работает
import { z } from 'zod';
import { 
    getUsers as getUsersData, 
    addUser, 
    addTrip, 
    getTrips as getTripsData, 
    deleteUser, 
    updateUserRole,
    updateUserPassword,
    getUserById, 
    getDrivers as getDriversData, 
    updateTripStatus, 
    addPhotoToTrip,
    getMessagesForUser as getMessagesData,
    addMessage as addMessageData,
    markMessagesAsRead as markMessagesAsReadData,
    updateUserAvatar,
} from './data';
import type { Trip, User, Message, Chat } from './types';
// import { subDays } from 'date-fns'; // Если не используется, можно убрать

// USER & DRIVER ACTIONS
// ===================================

export const getDrivers = async (): Promise<User[]> => {
  return await getDriversData();
}

export const getUsers = async (): Promise<User[]> => {
  return await getUsersData();
};

const loginSchema = z.object({
  username: z.string().min(1, 'Имя пользователя обязательно'),
  password: z.string().min(1, 'Пароль обязателен'),
});

export async function loginAction(values: z.infer<typeof loginSchema>) {
  const validatedFields = loginSchema.safeParse(values);

  if (!validatedFields.success) {
    return { success: false, message: 'Неверные данные' };
  }
  
  const { username, password } = validatedFields.data;
  const users = await getUsersData();
  const userRecord = users.find(u => u.username === username);

  if (!userRecord) {
      return { success: false, message: 'Неверные имя пользователя или пароль' };
  }

  const fullUser = await getUserById(userRecord.id);


  if (fullUser && fullUser.password === password) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _, ...userWithoutPassword } = fullUser;
    return { success: true, user: userWithoutPassword };
  }


  return { success: false, message: 'Неверные имя пользователя или пароль' };
}


const driverSchema = z.object({
  name: z.string().min(2, { message: "ФИО обязательно." }).default(''),
  username: z.string().min(10, { message: "Номер телефона обязателен." }).default(''),
});

export async function createDriverAction(values: z.infer<typeof driverSchema>) {
    const validatedFields = driverSchema.safeParse(values);
    if (!validatedFields.success) {
        return { success: false, message: 'Неверные данные' };
    }

    try {
        const password = Math.random().toString(36).slice(-8);
        await addUser({ ...validatedFields.data, role: 'водитель', password });
        // revalidatePath('/admin/drivers');
        // revalidatePath('/admin/dashboard');
        // revalidatePath('/messenger');
        return { success: true, password: password };
    } catch (error) {
        return { success: false, message: 'Не удалось создать пользователя' };
    }
}

export async function deleteUserAction(userId: string, currentUserId: string) {
    const currentUser = await getUserById(currentUserId);
    if (currentUser?.role !== 'администратор') {
        return { success: false, message: 'Недостаточно прав для выполнения этого действия.' };
    }

    if (userId === currentUserId) {
        return { success: false, message: 'Вы не можете удалить свою собственную учетную запись.' };
    }

    try {
        await deleteUser(userId);
        // revalidatePath('/admin/drivers');
        // revalidatePath('/admin/dashboard');
        // revalidatePath('/messenger');
        return { success: true, message: 'Пользователь удален.' };
    } catch (error) {
        return { success: false, message: 'Не удалось удалить пользователя.' };
    }
}

export async function updateUserRoleAction(userId: string, role: User['role'], currentUserId: string) {
    const currentUser = await getUserById(currentUserId);
    if (currentUser?.role !== 'администратор') {
        return { success: false, message: 'Недостаточно прав для выполнения этого действия.' };
    }

    try {
        await updateUserRole(userId, role);
        // revalidatePath('/admin/drivers');
        return { success: true, message: 'Роль пользователя обновлена.' };
    } catch (error) {
        return { success: false, message: 'Не удалось обновить роль.' };
    }
}

export async function resetPasswordAction(userId: string, currentUserId: string) {
    const currentUser = await getUserById(currentUserId);
    if (currentUser?.role !== 'администратор') {
        return { success: false, message: 'Недостаточно прав для выполнения этого действия.' };
    }

    try {
        const newPassword = Math.random().toString(36).slice(-8);
        await updateUserPassword(userId, newPassword);
        return { success: true, password: newPassword, message: 'Пароль успешно сброшен.' };
    } catch (error) {
        return { success: false, message: 'Не удалось сбросить пароль.' };
    }
}

export async function updateUserAvatarAction(userId: string, avatarUrl: string) {
    try {
        const updatedUser = await updateUserAvatar(userId, avatarUrl);
        // revalidatePath('/'); // Revalidate all paths
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { password, ...userWithoutPassword } = updatedUser;
        return { success: true, user: userWithoutPassword, message: 'Аватар обновлен.' };
    } catch (error) {
        return { success: false, message: 'Не удалось обновить аватар.' };
    }
}


// TRIP ACTIONS
// ===================================
export const getTrips = async (): Promise<Trip[]> => {
    const tripsData = await getTripsData();
    const users = await getUsersData();
    const userMap = new Map(users.map(u => [u.id, u.name]));
    return tripsData.map(trip => ({
         ...trip, 
         driverName: userMap.get(trip.driverId) || 'Неизвестный водитель' 
    }));
}

const tripSchema = z.object({
    driverId: z.string().min(1, "Необходимо выбрать водителя"),
    date: z.date({ required_error: "Необходимо выбрать дату" }),
    loadingLocation: z.string().min(3, "Место погрузки должно быть не менее 3 символов"),
    unloadingLocation: z.string().min(3, "Место выгрузки должно быть не менее 3 символов"),
    status: z.enum(['Запланирован', 'В работе', 'Выполнен', 'Отменен']),
    earnings: z.coerce.number({invalid_type_error: "Цена должна быть числом."}).int("Цена должна быть целым числом.").min(0, "Цена должна быть положительной."),
});

export async function createTripAction(values: z.infer<typeof tripSchema>) {
    const validatedFields = tripSchema.safeParse(values);
    if (!validatedFields.success) {
        return { success: false, message: 'Неверные данные', errors: validatedFields.error.flatten().fieldErrors };
    }

    try {
        const newTrip = await addTrip({
            ...validatedFields.data,
            date: validatedFields.data.date.toISOString().split('T')[0],
        });
        
        // Send system message
        await addMessageData({
            senderId: 'system',
            recipientId: newTrip.driverId,
            content: `Вам назначен новый рейс: ${newTrip.loadingLocation} - ${newTrip.unloadingLocation}`,
            type: 'text',
        });

        // revalidatePath('/admin/dashboard');
        // revalidatePath('/driver/dashboard');
        // revalidatePath('/messenger');
        return { success: true, message: 'Рейс успешно создан' };
    } catch (error) {
        return { success: false, message: 'Не удалось создать рейс' };
    }
}

const updateTripStatusSchema = z.object({
  tripId: z.string(),
  status: z.enum(['Запланирован', 'В работе', 'Выполнен', 'Отменен']),
});

export async function updateTripStatusAction(tripId: string, status: Trip['status']) {
  const validatedFields = updateTripStatusSchema.safeParse({ tripId, status });
  if (!validatedFields.success) {
    return { success: false, message: 'Неверные данные' };
  }

  try {
    const updatedTrip = await updateTripStatus(tripId, status);
    
    // Send system message
    await addMessageData({
        senderId: 'system',
        recipientId: updatedTrip.driverId,
        content: `Статус рейса изменен на: ${status}`,
        type: 'text',
    });

    // revalidatePath('/admin/dashboard');
    // revalidatePath('/driver/dashboard');
    // revalidatePath('/messenger');

    const users = await getUsersData();
    const driver = users.find(u => u.id === updatedTrip.driverId);
    return { success: true, trip: { ...updatedTrip, driverName: driver?.name || 'Неизвестный водитель' } };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось обновить статус';
    return { success: false, message };
  }
}

export async function addPhotoToTripAction(tripId: string, photoUrls: string[]) {
    if (!tripId || !photoUrls || photoUrls.length === 0) {
        return { success: false, message: 'Отсутствует ID рейса или фото' };
    }
    try {
        const updatedTrip = await addPhotoToTrip(tripId, photoUrls);
        const driver = await getUserById(updatedTrip.driverId);
        
        const usersToNotify = (await getUsersData()).filter(u => u.role === 'администратор' || u.role === 'оператор');

        for (const user of usersToNotify) {
            await addMessageData({
                senderId: 'system',
                recipientId: user.id,
                content: `${driver?.name || 'Водитель'} загрузил фотографии к рейсу от ${new Date(updatedTrip.date).toLocaleDateString('ru-RU')}.`,
                type: 'text',
            });
        }

        // revalidatePath('/admin/dashboard');
        // revalidatePath('/driver/dashboard');
        // revalidatePath('/messenger');
        
        const users = await getUsersData();
        const driverData = users.find(u => u.id === updatedTrip.driverId);
        return { success: true, trip: { ...updatedTrip, driverName: driverData?.name || 'Неизвестный водитель' }, message: 'Фото добавлено к рейсу' };
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Не удалось добавить фото';
        return { success: false, message };
    }
}


export async function downloadCsvAction(trips: Trip[]) {
    if (!trips || trips.length === 0) {
        return { csv: null };
    }
    const headers = ['ID', 'Водитель', 'Дата', 'Погрузка', 'Выгрузка', 'Статус', 'Цена', 'Ссылки на фото'];
    const csvRows = [
        headers.join(','),
        ...trips.map((trip: Trip) => 
            [
                trip.id,
                `"${trip.driverName}"`,
                trip.date,
                `"${trip.loadingLocation}"`,
                `"${trip.unloadingLocation}"`,
                trip.status,
                trip.earnings,
                `"${(trip.photoUrls || []).join(' ')}"`,
            ].join(',')
        )
    ];
    
    // Add BOM for proper UTF-8 encoding in Excel
    const csv = '\uFEFF' + csvRows.join('\n');

    return {
        csv: csv
    };
}


// MESSAGING ACTIONS
// ===================================

const messageSchema = z.object({
    senderId: z.string(),
    recipientId: z.string(), // Can be a user ID or a role
    content: z.string(),
    type: z.enum(['text', 'audio']),
});

export async function sendMessageAction(values: z.infer<typeof messageSchema>) {
    const validatedFields = messageSchema.safeParse(values);
    if (!validatedFields.success) {
        return { success: false, message: 'Неверные данные' };
    }
    try {
        const newMessage = await addMessageData(validatedFields.data);
        // revalidatePath('/messenger');
        return { success: true, message: 'Сообщение отправлено', data: newMessage };
    } catch (error) {
        return { success: false, message: 'Не удалось отправить сообщение' };
    }
}

export async function getChatsAction(currentUserId: string): Promise<Chat[]> {
    const [allMessages, allUsers, currentUser] = await Promise.all([
      getMessagesData(currentUserId),
      getUsersData(),
      getUserById(currentUserId)
    ]);
  
    if (!currentUser) return [];
  
    const chatsMap = new Map<string, Chat>();
    const userMap = new Map(allUsers.map(u => [u.id, u]));
  
    // 1. Initialize potential chats for admins/operators
    if (currentUser.role === 'администратор' || currentUser.role === 'оператор') {
      allUsers.forEach(user => {
        if (user.id !== currentUserId) {
          chatsMap.set(user.id, { id: user.id, name: user.name, avatarUrl: user.avatarUrl, lastMessage: null, unreadCount: 0, isBroadcast: false });
        }
      });
      // Broadcast chats for Admins/Ops
      chatsMap.set('водитель', { id: 'водитель', name: 'Рассылка Водителям', lastMessage: null, unreadCount: 0, isBroadcast: true });
      if (currentUser.role === 'администратор') {
        chatsMap.set('оператор', { id: 'оператор', name: 'Рассылка Операторам', lastMessage: null, unreadCount: 0, isBroadcast: true });
      }
    } else if (currentUser.role === 'водитель') {
      // Drivers can chat with Admins and Ops
      allUsers.forEach(user => {
        if (user.role === 'администратор' || user.role === 'оператор') {
          chatsMap.set(user.id, { id: user.id, name: user.name, avatarUrl: user.avatarUrl, lastMessage: null, unreadCount: 0, isBroadcast: false });
        }
      });
       chatsMap.set('водитель', { id: 'водитель', name: 'Рассылка Водителям', lastMessage: null, unreadCount: 0, isBroadcast: true });
    }
  
    // 2. Process messages to populate chats
    for (const message of allMessages) {
      let chatId: string | null = null;
  
      const isSystemMessage = message.senderId === 'system';
      const isToCurrentUser = message.recipientId === currentUserId;
      const isFromCurrentUser = message.senderId === currentUserId;
      const isBroadcastToCurrentUserRole = message.recipientId === currentUser.role;
  
      if (isToCurrentUser) {
        chatId = message.senderId; // DM to me
      } else if (isFromCurrentUser) {
        chatId = message.recipientId; // DM from me
      } else if (isBroadcastToCurrentUserRole) {
        chatId = message.recipientId; // Broadcast to my role
      } else if (isSystemMessage && isToCurrentUser) {
         // System messages for drivers (new trip, status change) should appear in chats with admins/ops
        if (currentUser.role === 'водитель') {
            const adminOrOp = allUsers.find(u => u.role === 'администратор' || u.role === 'оператор');
            if (adminOrOp) chatId = adminOrOp.id;
        }
        // System messages for admin/op about driver actions (photo upload)
        else if (currentUser.role === 'администратор' || currentUser.role === 'оператор') {
             const driverNameMatch = message.content.match(/(.*?)\\sзагрузил/);
             const driver = allUsers.find(u => u.name === (driverNameMatch ? driverNameMatch[1].trim() : ''));
             if(driver) {
                chatId = driver.id
             }
        }
      }

      if (chatId && chatsMap.has(chatId)) {
        const chat = chatsMap.get(chatId)!;
        
        // Update last message
        if (!chat.lastMessage || new Date(message.timestamp) > new Date(chat.lastMessage.timestamp)) {
          chat.lastMessage = message;
        }
  
        // Update unread count
        if (message.senderId !== currentUserId) {
            if (isToCurrentUser && !message.isRead) {
                chat.unreadCount++;
            }
            if (isBroadcastToCurrentUserRole && message.readBy && !message.readBy.includes(currentUserId)) {
                chat.unreadCount++;
            }
        }
      }
    }
  
    // 3. Filter and Sort
    const finalChats = Array.from(chatsMap.values()).filter(chat => chat.lastMessage !== null || currentUser.role !== 'водитель');

    return finalChats.sort((a, b) => {
        if (!a.lastMessage) return 1;
        if (!b.lastMessage) return -1;
        return new Date(b.lastMessage.timestamp).getTime() - new Date(a.lastMessage.timestamp).getTime();
      });
  }


export async function getMessagesForChatAction(chatId: string, currentUserId: string): Promise<Message[]> {
    const [allMessages, currentUser, allUsers] = await Promise.all([
        getMessagesData(currentUserId),
        getUserById(currentUserId),
        getUsersData()
    ]);
    if (!currentUser) return [];
    
    // It's a broadcast chat
    if (chatId === 'водитель' || chatId === 'оператор') {
        return allMessages.filter(m => m.recipientId === chatId);
    }

    // It's a direct message chat.
    return allMessages.filter(m => {
        // Standard DM
        if ((m.senderId === currentUserId && m.recipientId === chatId) || (m.senderId === chatId && m.recipientId === currentUserId)) {
            return true;
        }
        // System messages
        if (m.senderId === 'system') {
            const chatPartner = allUsers.find(u => u.id === chatId);
            
            // System message FOR ME (as driver) should appear in chat with an Admin/Op
            if (currentUser.role === 'водитель' && m.recipientId === currentUserId && chatPartner && (chatPartner.role === 'администратор' || chatPartner.role === 'оператор')) {
                return true;
            }

            // System message FOR a driver I am chatting with (as Admin/Op)
            if ((currentUser.role === 'администратор' || currentUser.role === 'оператор') && m.recipientId === chatId) {
                 return true;
            }
        }

        return false;
    });
}

export async function markAsReadAction(chatId: string, currentUserId: string) {
    try {
        await markMessagesAsReadData(chatId, currentUserId);
        // revalidatePath('/messenger');
        return { success: true };
    } catch(e) {
        return { success: false, message: "Failed to mark as read" };
    }
}