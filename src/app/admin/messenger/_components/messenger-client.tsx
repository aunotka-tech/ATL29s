"use client";

import { useState } from "react";
import { ChatList } from "./chat-list";
import { ChatView } from "./chat-view";
import { useAuth } from "@/hooks/use-auth.tsx";
import { useAppContext } from "@/context/app-context";

export function MessengerClient() {
  const { user } = useAuth();
  const { refetchChats } = useAppContext();
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);

  const handleSelectChat = (chatId: string) => {
    setSelectedChatId(chatId);
  };

  const handleNewMessage = () => {
    refetchChats();
  };
  
  const handleNewChatStarted = (chatId: string) => {
    refetchChats();
    setSelectedChatId(chatId);
  }

  const gridColsClass = user?.role === 'водитель' 
    ? 'grid-cols-1' 
    : 'grid-cols-1 md:grid-cols-[300px_1fr] lg:grid-cols-[350px_1fr]';
  
  const showChatList = user?.role !== 'водитель';

  return (
    <div className={`grid ${gridColsClass} gap-4 h-[calc(100vh-120px)]`}>
      {showChatList && (
        <ChatList
          selectedChatId={selectedChatId}
          onSelectChat={handleSelectChat}
          onNewChatStarted={handleNewChatStarted}
        />
      )}
      <ChatView 
        selectedChatId={selectedChatId} 
        onNewMessage={handleNewMessage}
      />
    </div>
  );
}
