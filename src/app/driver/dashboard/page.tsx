"use client";

import { useState, useMemo } from "react";
import { CalendarIcon, PlayCircle, Loader2 } from "lucide-react";
import { DateRange } from "react-day-picker";
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { updateTripStatusAction } from "@/lib/actions";
import { useAuth, ProtectRoute } from "@/hooks/use-auth.tsx";
import type { Trip } from "@/lib/types";
import AddPhotoModal from "./_components/add-photo-modal";
import { useAppContext } from "@/context/app-context";

function DriverDashboardPageContent() {
  const { user } = useAuth();
  const { trips: allTrips, loading, refetchData } = useAppContext();
  const [filter, setFilter] = useState<"day" | "week" | "month" | "custom">("week");
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: startOfWeek(new Date(), { weekStartsOn: 1 }),
    to: endOfWeek(new Date(), { weekStartsOn: 1 }),
  });
  const { toast } = useToast();
  
  const handleFilterChange = (newFilter: "day" | "week" | "month") => {
    setFilter(newFilter);
    const now = new Date();
    if (newFilter === "day") {
      setDateRange({ from: startOfDay(now), to: endOfDay(now) });
    } else if (newFilter === "week") {
      setDateRange({ from: startOfWeek(now, { weekStartsOn: 1 }), to: endOfWeek(now, { weekStartsOn: 1 }) });
    } else if (newFilter === "month") {
      setDateRange({ from: startOfMonth(now), to: endOfMonth(now) });
    }
  };

  const filteredTrips = useMemo(() => {
    if (!user) return [];

    let tripsToFilter = allTrips.filter((trip) => trip.driverId === user.id);
    
    if (dateRange?.from) {
        tripsToFilter = tripsToFilter.filter((trip) => {
            const tripDate = new Date(trip.date);
            const from = startOfDay(dateRange.from!);
            const to = dateRange.to ? endOfDay(dateRange.to) : endOfDay(dateRange.from!);
            return tripDate >= from && tripDate <= to;
        });
    }

    return tripsToFilter.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [user, allTrips, dateRange]);

  const summary = useMemo(() => {
    return filteredTrips.reduce(
      (acc, trip) => {
        if (trip.status !== 'Отменен') {
          acc.totalTrips += 1;
          acc.totalEarnings += trip.earnings;
        }
        return acc;
      },
      { totalTrips: 0, totalEarnings: 0 }
    );
  }, [filteredTrips]);
  
  const handleDateRangeSelect = (range: DateRange | undefined) => {
    setDateRange(range);
    setFilter('custom');
  }

  const handleStartTrip = async (tripId: string) => {
    const result = await updateTripStatusAction(tripId, 'В работе');
    if (result.success && result.trip) {
        refetchData();
        toast({ title: "Успех", description: "Рейс начат." });
    } else {
        toast({ variant: "destructive", title: "Ошибка", description: result.message });
    }
  }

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

  return (
    <div className="space-y-4">
      <h2 className="text-3xl font-bold tracking-tight font-headline">Мои рейсы</h2>
      
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Filters */}
        <div className="flex items-center gap-2">
            <Button variant={filter === 'day' ? 'default' : 'outline'} onClick={() => handleFilterChange('day')}>День</Button>
            <Button variant={filter === 'week' ? 'default' : 'outline'} onClick={() => handleFilterChange('week')}>Неделя</Button>
            <Button variant={filter === 'month' ? 'default' : 'outline'} onClick={() => handleFilterChange('month')}>Месяц</Button>
            <Popover>
                <PopoverTrigger asChild>
                    <Button
                    variant={"outline"}
                    className={cn(
                        "w-[240px] justify-start text-left font-normal",
                        !dateRange && "text-muted-foreground",
                        filter === 'custom' && "border-primary"
                    )}
                    >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange?.from ? (
                        dateRange.to ? (
                        <>
                            {format(dateRange.from, "dd LLL, y", { locale: ru })}{" "}
                            - {format(dateRange.to, "dd LLL, y", { locale: ru })}
                        </>
                        ) : (
                            format(dateRange.from, "dd LLL, y", { locale: ru })
                        )
                    ) : (
                        <span>Выберите период</span>
                    )}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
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
        </div>
      </div>
      
      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Всего рейсов</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.totalTrips}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Итог</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary.totalEarnings.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Trips Table */}
      <Card>
        <CardHeader>
          <CardTitle>Детализация рейсов</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Погрузка</TableHead>
                <TableHead>Выгрузка</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Фото</TableHead>
                <TableHead className="text-right">Цена</TableHead>
                <TableHead className="w-[120px]"></TableHead>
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
                  <TableRow key={trip.id} className={cn(trip.status === 'Отменен' && 'text-muted-foreground')}>
                    <TableCell>{new Date(trip.date).toLocaleDateString('ru-RU')}</TableCell>
                    <TableCell>{trip.loadingLocation}</TableCell>
                    <TableCell>{trip.unloadingLocation}</TableCell>
                    <TableCell>
                        <Badge variant={getStatusBadgeVariant(trip.status)}>{trip.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <AddPhotoModal trip={trip} onPhotoUploaded={refetchData} />
                    </TableCell>
                    <TableCell className="text-right">
                      {trip.earnings.toLocaleString('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </TableCell>
                    <TableCell className="text-right">
                      {trip.status === 'Запланирован' && (
                        <Button variant="outline" size="sm" onClick={() => handleStartTrip(trip.id)}>
                          <PlayCircle className="mr-2 h-4 w-4" />
                          Начать
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    Рейсы за выбранный период не найдены.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DriverDashboardPage() {
    return (
        <ProtectRoute role="водитель">
            <DriverDashboardPageContent />
        </ProtectRoute>
    )
}
