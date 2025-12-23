"use client";
import { useEffect, useState, useCallback } from "react";
import { Loader2, Users, Mic } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ru } from "date-fns/locale";

import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth.tsx";
import type { Chat, Message } from "@/lib/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAppContext } from "@/context/app-context";
import { NewMessageDialog } from "@/app/admin/messenger/_components/new-message-dialog";

interface ChatListProps {
  selectedChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onNewChatStarted: (chatId: string) => void;
}

export function ChatList({ selectedChatId, onSelectChat, onNewChatStarted }: ChatListProps) {
  const { user } = useAuth();
  const { chats, loading, refetchChats } = useAppContext();

  useEffect(() => {
    const interval = setInterval(() => {
        refetchChats();
    }, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, [refetchChats]);

  const handleSelect = (chatId: string) => {
    onSelectChat(chatId);
    // Optimistically mark as read on client side to improve UI responsiveness
    setTimeout(() => refetchChats(), 100);
  };
  
  if (loading && chats.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const getInitials = (name: string) => {
    if (!name) return "";
    const nameParts = name.split(" ");
    if (nameParts.length > 1) {
      return (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase();
    }
    return nameParts[0].substring(0, 2).toUpperCase();
  };


  const getLastMessageContent = (message: Message | null) => {
    if (!message) return "Нет сообщений";
    if (message.type === 'audio') return "Голосовое сообщение";
    return message.content;
  }

  const canCreateNewMessage = user?.role === 'администратор' || user?.role === 'оператор';

  return (
    <div className="flex flex-col border-r h-full">
        {chats.length === 0 ? (
             <div className="p-4 text-center text-muted-foreground">Нет доступных чатов.</div>
        ) : (
            <ScrollArea className="flex-1">
            <nav className="flex flex-col gap-1 p-2">
                {chats.map((chat) => (
                <button
                    key={chat.id}
                    onClick={() => handleSelect(chat.id)}
                    className={cn(
                    "flex flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition-all hover:bg-accent",
                    selectedChatId === chat.id && "bg-muted"
                    )}
                >
                    <div className="flex w-full items-center gap-3">
                    <Avatar>
                        <AvatarImage src={chat.avatarUrl} alt={chat.name} />
                        <AvatarFallback>{chat.isBroadcast ? <Users className="h-4 w-4" /> : getInitials(chat.name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                        <div className="font-semibold truncate">{chat.name}</div>
                        
                        <div className="text-xs text-muted-foreground truncate flex items-center gap-1">
                        {chat.lastMessage && chat.lastMessage.type === 'audio' ? <Mic className="h-3 w-3" /> : null}
                        <span>{getLastMessageContent(chat.lastMessage)}</span>
                        </div>
                        
                    </div>
                    {chat.lastMessage && (
                        <div className="text-xs text-muted-foreground self-start shrink-0">
                            {formatDistanceToNow(new Date(chat.lastMessage.timestamp), { addSuffix: true, locale: ru })}
                        </div>
                        )}
                    </div>
                    {chat.unreadCount > 0 && (
                        <div className="ml-auto flex items-center gap-2">
                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                                {chat.unreadCount}
                            </div>
                        </div>
                    )}
                </button>
                ))}
            </nav>
            </ScrollArea>
        )}
    </div>
  );
}
