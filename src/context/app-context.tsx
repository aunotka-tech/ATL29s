"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { getUsers, getTrips, getChatsAction } from '@/lib/actions';
import type { User, Trip, Chat } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth.tsx';
import { usePathname } from 'next/navigation';

interface AppContextType {
    users: User[];
    drivers: User[];
    trips: Trip[];
    chats: Chat[];
    loading: boolean;
    refetchData: () => void;
    refetchChats: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const pathname = usePathname();
    const [users, setUsers] = useState<User[]>([]);
    const [drivers, setDrivers] = useState<User[]>([]);
    const [trips, setTrips] = useState<Trip[]>([]);
    const [chats, setChats] = useState<Chat[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchChats = useCallback(async () => {
        if (!user) return;
         try {
            const chatsData = await getChatsAction(user.id);
            setChats(chatsData);
        } catch (error) {
            console.error("Failed to fetch chats", error);
        }
    }, [user]);

    const fetchData = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        try {
            const [usersData, tripsData] = await Promise.all([
                getUsers(),
                getTrips(),
            ]);
            
            setUsers(usersData);
            setDrivers(usersData.filter(u => u.role === 'водитель'));
            setTrips(tripsData);
            await fetchChats();

        } catch (error) {
            console.error("Failed to fetch data", error);
        } finally {
            setLoading(false);
        }
    }, [user, fetchChats]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, fetchData, pathname]); // Refetch on user change AND route change
    
    return (
        <AppContext.Provider value={{ users, drivers, trips, chats, loading, refetchData: fetchData, refetchChats: fetchChats }}>
            {children}
        </AppContext.Provider>
    );
}

export function useAppContext() {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useAppContext must be used within an AppProvider');
    }
    return context;
}
