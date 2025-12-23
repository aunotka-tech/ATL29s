"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Loader2, Send, Info, Mic, Square, Trash2, User as UserIcon } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { ReactMediaRecorder } from "react-media-recorder";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/use-auth.tsx";
import { getMessagesForChatAction, sendMessageAction, markAsReadAction, getUsers } from "@/lib/actions";
import type { Message, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface ChatViewProps {
  selectedChatId: string | null;
  onNewMessage: () => void;
}

export function ChatView({ selectedChatId, onNewMessage }: ChatViewProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [avatars, setAvatars] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  const fetchMessages = useCallback(async () => {
    if (!selectedChatId || !user) return;
    setLoading(true);
    try {
      const [messagesData, usersData] = await Promise.all([
        getMessagesForChatAction(selectedChatId, user.id),
        getUsers()
      ]);
      
      setMessages(messagesData);

      const userAvatars = usersData.reduce((acc, u) => {
        acc[u.id] = u.avatarUrl;
        return acc;
      }, {} as Record<string, string | undefined>);
      setAvatars(userAvatars);

      await markAsReadAction(selectedChatId, user.id);
    } catch (error) {
      console.error("Failed to fetch messages", error);
    } finally {
      setLoading(false);
      onNewMessage();
    }
  }, [selectedChatId, user, onNewMessage]);

  useEffect(() => {
    if (selectedChatId && user) {
        fetchMessages();
    } else {
        setMessages([]);
    }
  }, [selectedChatId, user, fetchMessages]);

  useEffect(() => {
    const scrollArea = scrollAreaRef.current;
     if (scrollArea) {
      setTimeout(() => {
          const viewPort = scrollArea.querySelector('div');
          if (viewPort) {
            viewPort.scrollTop = viewPort.scrollHeight;
          }
      }, 100)
    }
  }, [messages]);

  const handleSendMessage = async (type: 'text' | 'audio', content: string) => {
    if (!content.trim() || !user || !selectedChatId) return;

    const tempId = `temp-${Date.now()}`;
    const optimisticMessage: Message = {
      id: tempId,
      senderId: user.id,
      senderName: user.name,
      recipientId: selectedChatId,
      content: content,
      timestamp: new Date().toISOString(),
      type: type,
      isRead: true, // Optimistically true for self
      readBy: [],
    };
    
    if (type === 'text') {
      setNewMessage("");
    }
    setMessages(prev => [...prev, optimisticMessage]);
    
    const result = await sendMessageAction({
      senderId: user.id,
      recipientId: selectedChatId,
      content: content,
      type: type,
    });

    if (result.success && result.data) {
       setMessages(prev => prev.map(m => m.id === tempId ? result.data! : m));
       onNewMessage();
    } else {
        setMessages(prev => prev.filter(m => m.id !== tempId));
        if (type === 'text') setNewMessage(content);
        toast({ variant: 'destructive', title: "Ошибка", description: result.message });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage('text', newMessage);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage('text', newMessage);
    }
  }

  const handleSendAudio = async (blobUrl: string, blob: Blob) => {
    if (!blobUrl || !user || !selectedChatId) return;
    
    const reader = new FileReader();
    reader.readAsDataURL(blob);
    reader.onloadend = async () => {
      const base64Audio = reader.result as string;
      await handleSendMessage('audio', base64Audio);
    };
  }
  
  const getInitials = (name: string) => {
    if (!name) return "";
    return name.split(" ").map((n) => n[0]).join("").toUpperCase();
  };

  if (!selectedChatId) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        Выберите чат, чтобы начать общение.
      </div>
    );
  }

  if (loading && messages.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const canSendMessage = user?.role === 'администратор' || user?.role === 'оператор' || (user?.role === 'водитель' && selectedChatId !== 'водитель');


  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.map((message, index) => {
            const isMe = message.senderId === user?.id;
            const isSystem = message.senderId === 'system';

            if (isSystem) {
              return (
                <div key={message.id} className="flex items-center justify-center gap-2 my-4">
                  <div className="text-xs text-muted-foreground p-2 bg-muted/50 rounded-md flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    <span>{message.content}</span>
                    <span className="opacity-70">{format(new Date(message.timestamp), "HH:mm")}</span>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={message.id}
                className={cn("flex items-end gap-2", isMe ? "justify-end" : "justify-start")}
              >
                {!isMe && (
                   <Avatar className="h-8 w-8">
                     <AvatarImage src={avatars[message.senderId]} alt={message.senderName} />
                     <AvatarFallback>{getInitials(message.senderName)}</AvatarFallback>
                   </Avatar>
                )}
                <div
                  className={cn(
                    "max-w-xs md:max-w-md lg:max-w-lg rounded-lg p-3",
                    isMe
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  )}
                >
                  {message.type === 'audio' ? (
                    <audio controls src={message.content} className="w-full" />
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  )}
                   <p className="text-xs mt-1 opacity-70">
                        {format(new Date(message.timestamp), "HH:mm")}
                   </p>
                </div>
                 {isMe && (
                   <Avatar className="h-8 w-8">
                     <AvatarImage src={user?.avatarUrl} alt={message.senderName} />
                     <AvatarFallback>{getInitials(message.senderName)}</AvatarFallback>
                   </Avatar>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
      <div className="p-4 border-t">
        {canSendMessage ? (
          <ReactMediaRecorder
            audio
            onStop={handleSendAudio}
            render={({ status, startRecording, stopRecording, clearBlob }) => (
              <div>
                {status === "recording" ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 flex-1 bg-muted p-2 rounded-md">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <p className="text-sm text-muted-foreground">Идет запись...</p>
                    </div>
                      <Button onClick={() => { clearBlob(); stopRecording(); }} size="icon" variant="ghost" type="button">
                          <Trash2 className="h-4 w-4" />
                      </Button>
                    <Button onClick={stopRecording} size="icon" variant="destructive" type="button">
                      <Square className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Напишите сообщение..."
                      autoComplete="off"
                    />
                    <Button type="submit" size="icon" disabled={!newMessage.trim()}>
                      <Send className="h-4 w-4" />
                    </Button>
                     <Button onClick={startRecording} size="icon" variant="ghost" type="button">
                      <Mic className="h-4 w-4" />
                    </Button>
                  </form>
                )}
              </div>
            )}
          />
        ) : (
           <p className="text-xs text-muted-foreground text-center">Вы не можете отвечать в этом чате.</p>
        )}
      </div>
    </div>
  );
}
