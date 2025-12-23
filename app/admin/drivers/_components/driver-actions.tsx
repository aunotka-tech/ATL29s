"use client";

import { useState } from "react";
import { MoreHorizontal, ShieldCheck, Trash2, KeyRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
  DropdownMenuSubContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { updateUserRoleAction, deleteUserAction, resetPasswordAction } from "@/lib/actions";
import type { User } from "@/lib/types";
import { useAppContext } from "@/context/app-context";
import { useAuth } from "@/hooks/use-auth.tsx";

type DriverActionsProps = {
  driver: User;
};

export default function DriverActions({ driver }: DriverActionsProps) {
  const { user } = useAuth();
  const { refetchData } = useAppContext();
  const { toast } = useToast();
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [showPasswordAlert, setShowPasswordAlert] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState("");


  const handleDeleteConfirm = async () => {
    if (!user) return;
    const result = await deleteUserAction(driver.id, user.id);
     if (result.success) {
      refetchData();
      toast({ title: "Успех", description: result.message });
    } else {
      toast({ variant: "destructive", title: "Ошибка", description: result.message });
    }
    setShowDeleteAlert(false);
  };

  const handleRoleChange = async (role: User['role']) => {
    if (role === driver.role || !user) return;
    const result = await updateUserRoleAction(driver.id, role, user.id);
    if (result.success) {
      refetchData();
      toast({ title: "Успех", description: result.message });
    } else {
      toast({ variant: "destructive", title: "Ошибка", description: result.message });
    }
  };

  const handleResetPassword = async () => {
    if (!user) return;
    const result = await resetPasswordAction(driver.id, user.id);
    if (result.success && result.password) {
        setGeneratedPassword(result.password);
        setShowPasswordAlert(true);
    } else {
        toast({ variant: "destructive", title: "Ошибка", description: result.message });
    }
  }


  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0" disabled={driver.id === user?.id}>
            <span className="sr-only">Открыть меню</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Действия</DropdownMenuLabel>
          <DropdownMenuSeparator />
           <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <ShieldCheck className="mr-2 h-4 w-4" />
              <span>Изменить роль</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent>
                <DropdownMenuRadioGroup value={driver.role} onValueChange={(value) => handleRoleChange(value as User['role'])}>
                  <DropdownMenuRadioItem value="водитель">водитель</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="оператор">оператор</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="администратор">администратор</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={handleResetPassword}>
            <KeyRound className="mr-2 h-4 w-4" />
            <span>Сбросить пароль</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-red-600 focus:text-red-600 focus:bg-red-50"
            onSelect={() => setShowDeleteAlert(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            <span>Удалить</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Вы уверены?</AlertDialogTitle>
            <AlertDialogDescription>
              Это действие нельзя отменить. Это приведет к окончательному удалению
              учетной записи пользователя.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive hover:bg-destructive/90">
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Show New Password */}
      <AlertDialog open={showPasswordAlert} onOpenChange={setShowPasswordAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Новый пароль пользователя</AlertDialogTitle>
            <AlertDialogDescription>
                Скопируйте этот пароль. После закрытия этого окна вы не сможете его снова увидеть.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4 p-2 bg-muted rounded-md text-center font-mono text-sm">
            {generatedPassword}
          </div>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowPasswordAlert(false)}>Закрыть</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
