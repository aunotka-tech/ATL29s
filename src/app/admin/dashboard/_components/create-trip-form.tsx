"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Calendar as CalendarIcon, Loader2, PlusCircle, Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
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
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { createTripAction } from "@/lib/actions";
import { cn } from "@/lib/utils";
import type { Trip } from "@/lib/types";
import { useAppContext } from "@/context/app-context";


const formSchema = z.object({
  driverId: z.string().min(1, "Необходимо выбрать водителя"),
  date: z.date({
    required_error: "Необходимо выбрать дату.",
  }),
  loadingLocation: z.string().min(3, "Место погрузки должно быть не менее 3 символов."),
  unloadingLocation: z.string().min(3, "Место выгрузки должно быть не менее 3 символов."),
  status: z.enum(['Запланирован', 'В работе', 'Выполнен', 'Отменен']),
  earnings: z.coerce.number({invalid_type_error: "Цена должна быть числом."}).int("Цена должна быть целым числом.").min(0, "Цена должна быть положительной."),
});

export default function CreateTripForm() {
  const { drivers, refetchData } = useAppContext();
  const [open, setOpen] = useState(false);
  const [driverSelectOpen, setDriverSelectOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      date: new Date(),
      loadingLocation: "",
      unloadingLocation: "",
      status: "Запланирован",
      driverId: "",
      earnings: 0,
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    const result = await createTripAction(values);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Успех",
        description: result.message,
      });
      setOpen(false);
      form.reset({ 
        date: new Date(), 
        loadingLocation: "", 
        unloadingLocation: "",
        status: "Запланирован", 
        earnings: 0, 
        driverId: values.driverId,
      });
      refetchData();
    } else {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: result.message,
      });
    }
  }
  
  const driverOptions = drivers.map(d => ({ label: d.name, value: d.id }));
  const tripStatuses: Trip['status'][] = ['Запланирован', 'В работе', 'Выполнен', 'Отменен'];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-8 gap-1">
          <PlusCircle className="h-3.5 w-3.5" />
          <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
            Создать рейс
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Создать новый рейс</DialogTitle>
          <DialogDescription>
            Заполните информацию о рейсе.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="driverId"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Водитель</FormLabel>
                  <Popover open={driverSelectOpen} onOpenChange={setDriverSelectOpen}>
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
                            ? driverOptions.find(
                                (driver) => driver.value === field.value
                              )?.label
                            : "Выберите водителя"}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                      <Command>
                        <CommandInput placeholder="Поиск водителя..." />
                        <CommandList>
                          <CommandEmpty>Водитель не найден.</CommandEmpty>
                          <CommandGroup>
                            {driverOptions.map((driver) => (
                              <CommandItem
                                value={driver.label}
                                key={driver.value}
                                onSelect={() => {
                                  form.setValue("driverId", driver.value)
                                  setDriverSelectOpen(false)
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    driver.value === field.value
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                                {driver.label}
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
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Дата рейса</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP", { locale: ru })
                          ) : (
                            <span>Выберите дату</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                        locale={ru}
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="loadingLocation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Погрузка</FormLabel>
                  <FormControl>
                    <Input placeholder="Город, адрес" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="unloadingLocation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Выгрузка</FormLabel>
                  <FormControl>
                    <Input placeholder="Город, адрес" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Статус</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Выберите статус" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        {tripStatuses.map(status => (
                            <SelectItem key={status} value={status}>{status}</SelectItem>
                        ))}
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
              control={form.control}
              name="earnings"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Цена</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} placeholder="0" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Создать рейс
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
