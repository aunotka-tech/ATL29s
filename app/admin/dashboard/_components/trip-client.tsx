"use client";

import { useState, useMemo } from "react";
import { Download, ListFilter, Calendar as CalendarIcon, Loader2, Camera } from "lucide-react";
import Image from "next/image";
import { DateRange } from "react-day-picker";
import {
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import JSZip from "jszip";
import { saveAs } from "file-saver";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { Trip } from "@/lib/types";
import { cn } from "@/lib/utils";
import { downloadCsvAction, updateTripStatusAction } from "@/lib/actions";
import CreateTripForm from "./create-trip-form";
import { useAppContext } from "@/context/app-context";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";


export function TripClient() {
  const { drivers, trips, loading, refetchData } = useAppContext();
  const [driverFilter, setDriverFilter] = useState<string[]>([]);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [filter, setFilter] = useState<"day" | "month" | "custom" | "all">("all");
  const { toast } = useToast();
  
  const filteredTrips = useMemo(() => {
    let sorted = [...trips].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    // Filter by driver
    if (driverFilter.length > 0) {
      sorted = sorted.filter((trip) => driverFilter.includes(trip.driverId));
    }

    // Filter by date
    if (dateRange?.from) {
        sorted = sorted.filter((trip) => {
            const tripDate = new Date(trip.date);
            const from = startOfDay(dateRange.from!);
            const to = dateRange.to ? endOfDay(dateRange.to) : endOfDay(dateRange.from!);
            return tripDate >= from && tripDate <= to;
        });
    }

    return sorted;
  }, [trips, driverFilter, dateRange]);
  
  const handleFilterChange = (newFilter: "day" | "month") => {
    setFilter(newFilter);
    const now = new Date();
    if (newFilter === "day") {
      setDateRange({ from: startOfDay(now), to: endOfDay(now) });
    } else if (newFilter === "month") {
      setDateRange({ from: startOfMonth(now), to: endOfMonth(now) });
    }
  };

  const clearDateFilter = () => {
    setFilter("all");
    setDateRange(undefined);
  }

  const handleDateRangeSelect = (range: DateRange | undefined) => {
    setDateRange(range);
    setFilter(range ? 'custom' : 'all');
  }

  const handleDownload = async () => {
    const { csv } = await downloadCsvAction(filteredTrips);
    if (csv) {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', 'trips.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({ title: 'Успех', description: 'Отчет CSV успешно скачан.' });
    } else {
        toast({ variant: 'destructive', title: 'Ошибка', description: 'Не удалось скачать отчет.' });
    }
  };

  const handleStatusChange = async (tripId: string, newStatus: Trip['status']) => {
    const result = await updateTripStatusAction(tripId, newStatus);
    if (result.success) {
      refetchData();
      toast({ title: 'Успех', description: 'Статус рейса обновлен.' });
    } else {
      toast({ variant: 'destructive', title: 'Ошибка', description: result.message });
    }
  }
  
  const dataURLtoBlob = (dataurl: string) => {
      const arr = dataurl.split(',');
      if (arr.length < 2) {
          return null;
      }
      const mimeMatch = arr[0].match(/:(.*?);/);
      if (!mimeMatch || mimeMatch.length < 2) {
          return null;
      }
      const mime = mimeMatch[1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while(n--){
          u8arr[n] = bstr.charCodeAt(n);
      }
      return new Blob([u8arr], {type:mime});
  }

  const handleDownloadPhotos = async (trip: Trip) => {
    if (!trip.photoUrls || trip.photoUrls.length === 0) return;
    
    const zip = new JSZip();
    const promises: Promise<void>[] = [];
    
    trip.photoUrls.forEach((url, index) => {
        if (url.startsWith('data:image')) {
            const blob = dataURLtoBlob(url);
            if (blob) {
                const fileExtension = blob.type.split('/')[1] || 'jpg';
                zip.file(`photo_${trip.id}_${index + 1}.${fileExtension}`, blob);
            }
        } else {
             // For external URLs, browsers block direct fetching due to CORS.
             // A server-side proxy would be needed for a robust solution.
             // For this client-side app, we'll skip external URLs to avoid creating a corrupt zip.
             console.warn(`Skipping external URL due to CORS: ${url}`);
        }
    });

    try {
        const content = await zip.generateAsync({ type: "blob" });
        saveAs(content, `trip_${trip.id}_photos.zip`);
        toast({ title: 'Успех', description: 'Архив с фотографиями скачивается.' });
    } catch(error) {
        console.error("Download error:", error);
        toast({ variant: 'destructive', title: 'Ошибка', description: `Не удалось создать архив. ${error instanceof Error ? error.message : ''}` });
    }
  };

  const getStatusBadgeVariant = (status: Trip['status']) => {
    switch (status) {
      case 'Выполнен':
        return 'default';
      case 'В работе':
        return 'secondary';
      case 'Отменен':
        return 'destructive';
      case 'Запланирован':
      default:
        return 'outline';
    }
  };

  const tripStatuses: Trip['status'][] = ['Запланирован', 'В работе', 'Выполнен', 'Отменен'];

  const imageLoader = ({ src }: { src: string }) => {
    return src
  }


  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between gap-4">
            <div>
                <CardTitle>Список рейсов</CardTitle>
                <CardDescription>
                Всего {filteredTrips.length} рейсов.
                </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Button variant={filter === 'day' ? 'default' : 'outline'} onClick={() => handleFilterChange('day')} size="sm" className="h-8">День</Button>
                <Button variant={filter === 'month' ? 'default' : 'outline'} onClick={() => handleFilterChange('month')} size="sm" className="h-8">Месяц</Button>
                 <Popover>
                    <PopoverTrigger asChild>
                        <Button
                        id="date"
                        variant={"outline"}
                        size="sm"
                        className={cn(
                            "w-[240px] h-8 justify-start text-left font-normal",
                            !dateRange && "text-muted-foreground",
                            filter === 'custom' && "border-primary"
                        )}
                        >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange?.from ? (
                            dateRange.to ? (
                            <>
                                {format(dateRange.from, "dd LLL, y", { locale: ru })} -{" "}
                                {format(dateRange.to, "dd LLL, y", { locale: ru })}
                            </>
                            ) : (
                                format(dateRange.from, "dd LLL, y", { locale: ru })
                            )
                        ) : (
                            <span>Выберите период</span>
                        )}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                        <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={dateRange?.from}
                        selected={dateRange}
                        onSelect={handleDateRangeSelect}
                        numberOfMonths={2}
                        locale={ru}
                        />
                    </PopoverContent>
                </Popover>
                { (filter !== 'all') && <Button variant="ghost" onClick={clearDateFilter} size="sm" className="h-8">Сбросить</Button> }
            </div>
            <div className="ml-auto flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 gap-1">
                  <ListFilter className="h-3.5 w-3.5" />
                  <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                    Водитель
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Фильтр по водителю</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {drivers.map(driver => (
                    <DropdownMenuCheckboxItem
                        key={driver.id}
                        checked={driverFilter.includes(driver.id)}
                        onCheckedChange={(checked) => {
                            setDriverFilter(prev => 
                                checked 
                                ? [...prev, driver.id]
                                : prev.filter(id => id !== driver.id)
                            )
                        }}
                    >
                        {driver.name}
                    </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="outline" className="h-8 gap-1" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Скачать
              </span>
            </Button>
            <CreateTripForm />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Водитель</TableHead>
              <TableHead>Дата</TableHead>
              <TableHead>Погрузка</TableHead>
              <TableHead>Выгрузка</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead>Фото</TableHead>
              <TableHead className="text-right">Цена</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
                 <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                    </TableCell>
                  </TableRow>
            ) : filteredTrips.length > 0 ? (
              filteredTrips.map((trip) => (
                <TableRow key={trip.id}>
                  <TableCell className="font-medium">{trip.driverName}</TableCell>
                  <TableCell>{new Date(trip.date).toLocaleDateString('ru-RU')}</TableCell>
                  <TableCell>{trip.loadingLocation}</TableCell>
                  <TableCell>{trip.unloadingLocation}</TableCell>
                  <TableCell>
                    <Select onValueChange={(newStatus) => handleStatusChange(trip.id, newStatus as Trip['status'])} value={trip.status}>
                      <SelectTrigger className="w-[140px] p-2 h-auto focus:ring-0 focus:ring-offset-0 border-none outline-none">
                        <SelectValue asChild>
                           <Badge variant={getStatusBadgeVariant(trip.status)}>{trip.status}</Badge>
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {tripStatuses.map(status => (
                          <SelectItem key={status} value={status}>
                            <Badge className="border-none" variant={getStatusBadgeVariant(status)}>{status}</Badge>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                   <TableCell>
                    {trip.photoUrls && trip.photoUrls.length > 0 ? (
                       <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 relative">
                                <Camera className="h-5 w-5 text-red-500" />
                                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">{trip.photoUrls.length}</span>
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="sm:max-w-xl">
                            <DialogHeader>
                                <DialogTitle>Фото для рейса от {new Date(trip.date).toLocaleDateString('ru-RU')}</DialogTitle>
                            </DialogHeader>
                             <Carousel className="w-full">
                                <CarouselContent>
                                    {trip.photoUrls.map((url, index) => (
                                        <CarouselItem key={index}>
                                            <div className="p-1">
                                                <Card>
                                                    <CardContent className="flex aspect-video items-center justify-center p-0 relative rounded-md overflow-hidden">
                                                        <Image loader={imageLoader} src={url} alt={`Trip photo ${index + 1}`} fill objectFit="contain" />
                                                    </CardContent>
                                                </Card>
                                            </div>
                                        </CarouselItem>
                                    ))}
                                </CarouselContent>
                                <CarouselPrevious />
                                <CarouselNext />
                            </Carousel>
                            <DialogFooter>
                                <Button onClick={() => handleDownloadPhotos(trip)}>
                                    <Download className="mr-2 h-4 w-4" />
                                    Скачать все ({trip.photoUrls.length})
                                </Button>
                            </DialogFooter>
                          </DialogContent>
                       </Dialog>
                    ) : (
                        <Camera className="h-5 w-5 text-muted-foreground" />
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {trip.earnings.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  Рейсы не найдены.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

    