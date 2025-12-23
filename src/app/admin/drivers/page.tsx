"use client";

import { Loader2 } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import CreateDriverForm from "./_components/create-driver-form";
import DriverActions from "./_components/driver-actions";
import { useAppContext } from "@/context/app-context";
import { useAuth, ProtectRoute } from "@/hooks/use-auth.tsx";

function DriversPageContent() {
  const { users: allUsers, loading } = useAppContext();
  const { user: currentUser } = useAuth();

  const users = allUsers.filter(u => u.id !== currentUser?.id);


  return (
    <div>
      <div className="flex items-center justify-between space-y-2 mb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight font-headline">Управление пользователями</h2>
          <p className="text-muted-foreground">
            Создание и просмотр учетных записей пользователей.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <CreateDriverForm />
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Список пользователей</CardTitle>
          <CardDescription>
            Всего зарегистрировано {users.length} пользователей.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ФИО</TableHead>
                <TableHead>Номер телефона</TableHead>
                <TableHead>Роль</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                  </TableCell>
                </TableRow>
              ) : users.length > 0 ? (
                users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.username}</TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'администратор' ? 'default' : user.role === 'оператор' ? 'secondary' : 'outline' }>{user.role}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                       <DriverActions driver={user} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    Пользователи не найдены.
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

export default function DriversPage() {
    return (
        <ProtectRoute role="администратор">
            <DriversPageContent />
        </ProtectRoute>
    )
}
