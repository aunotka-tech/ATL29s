
import { TripClient } from "./_components/trip-client";

export default async function DashboardPage() {
  
  return (
    <div>
      <div className="flex items-center justify-between space-y-2 mb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">Панель управления</h2>
          <p className="text-muted-foreground">
            Просмотр, создание и управление всеми рейсами.
          </p>
        </div>
      </div>
      <TripClient />
    </div>
  );
}
