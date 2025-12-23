"use client";

import { useState } from 'react';
import Image from 'next/image';
import { Loader2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth.tsx';
import type { User } from '@/lib/types';
import { updateUserAvatarAction } from '@/lib/actions';

interface ProfileAvatarUploaderProps {
  children: React.ReactNode;
  onAvatarUploaded: (user: User) => void;
}

export function ProfileAvatarUploader({ children, onAvatarUploaded }: ProfileAvatarUploaderProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(user?.avatarUrl || null);
  const { toast } = useToast();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || !user || !previewUrl) {
      toast({
        variant: 'destructive',
        title: 'Ошибка',
        description: 'Пожалуйста, выберите файл для загрузки.',
      });
      return;
    }

    setIsLoading(true);
    const result = await updateUserAvatarAction(user.id, previewUrl);
    setIsLoading(false);

    if (result.success && result.user) {
      toast({
        title: 'Успех',
        description: 'Ваш аватар успешно обновлен.',
      });
      onAvatarUploaded(result.user);
      setOpen(false);
    } else {
      toast({
        variant: 'destructive',
        title: 'Ошибка',
        description: result.message,
      });
    }
  };
  
  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setSelectedFile(null);
      setPreviewUrl(user?.avatarUrl || null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Изменить аватар профиля</DialogTitle>
          <DialogDescription>
            Загрузите новую фотографию.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="flex items-center justify-center w-full">
            <label htmlFor="avatar-upload" className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed rounded-full cursor-pointer hover:bg-muted">
              {previewUrl ? (
                <Image src={previewUrl} alt="Предпросмотр аватара" width={128} height={128} className="rounded-full object-cover w-full h-full" />
              ) : (
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <UploadCloud className="w-10 h-10 mb-3 text-gray-400" />
                  <p className="mb-2 text-sm text-gray-500 dark:text-gray-400"><span className="font-semibold">Нажмите для загрузки</span></p>
                </div>
              )}
              <Input id="avatar-upload" type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
            </label>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={handleSubmit} disabled={isLoading || !selectedFile}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
