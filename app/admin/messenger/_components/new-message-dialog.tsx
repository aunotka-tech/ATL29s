"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, Send, ChevronsUpDown, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getUsers, sendMessageAction } from "@/lib/actions";
import { useAuth } from "@/hooks/use-auth.tsx";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppContext } from "@/context/app-context";

interface NewMessageDialogProps {
  onMessageSent: (chatId: string) => void;
}

const formSchema = z.object({
  recipientId: z.string().min(1, "Необходимо выбрать получателя."),
  content: z.string().min(1, "Сообщение не может быть пустым."),
});

type RecipientOption = { label: string; value: string };

export function NewMessageDialog({ onMessageSent }: NewMessageDialogProps) {
  const { user } = useAuth();
  const { users } = useAppContext();
  const [open, setOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [recipients, setRecipients] = useState<RecipientOption[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;
    
    let options: RecipientOption[] = [];

    if (user.role === 'администратор') {
      options.push({ value: 'оператор', label: 'Рассылка всем операторам' });
    }
    if (user.role === 'администратор' || user.role === 'оператор') {
      options.push({ value: 'водитель', label: 'Рассылка всем водителям' });
    }

    const userOptions = users
      .filter(u => u.id !== user.id)
      .map(u => ({ value: u.id, label: u.name }));
    
    options = [...options, ...userOptions];
    setRecipients(options);
  }, [user, users]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { recipientId: "", content: "" },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!user) return;
    setIsLoading(true);
    const result = await sendMessageAction({ ...values, senderId: user.id, type: 'text' });
    setIsLoading(false);

    if (result.success && result.data) {
      toast({ title: "Успех", description: result.message });
      // The recipientId is the chat ID for DMs and broadcast channels
      onMessageSent(values.recipientId);
      setOpen(false);
      form.reset();
    } else {
      toast({ variant: "destructive", title: "Ошибка", description: result.message });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <Plus className="mr-2 h-4 w-4" />
          Новое сообщение
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Новое сообщение или рассылка</DialogTitle>
          <DialogDescription>
            Выберите получателя или группу для рассылки и введите сообщение.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="recipientId"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Кому</FormLabel>
                   <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            "w-full justify-between",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value
                            ? recipients.find(r => r.value === field.value)?.label
                            : "Выберите получателя..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                      <Command>
                        <CommandInput placeholder="Поиск..." />
                        <CommandList>
                          <CommandEmpty>Не найдено.</CommandEmpty>
                          <CommandGroup>
                            {recipients.map((recipient) => (
                              <CommandItem
                                value={recipient.label}
                                key={recipient.value}
                                onSelect={() => {
                                  form.setValue("recipientId", recipient.value);
                                  setPopoverOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    recipient.value === field.value
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                {recipient.label}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Сообщение</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Введите ваше сообщение..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Отправить
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
