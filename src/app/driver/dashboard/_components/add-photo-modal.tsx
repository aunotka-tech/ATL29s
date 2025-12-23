"use client";

import { useState } from 'react';
import Image from 'next/image';
import { Camera, Loader2, Upload, X } from 'lucide-react';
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
import { addPhotoToTripAction } from '@/lib/actions';
import type { Trip } from '@/lib/types';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface AddPhotoModalProps {
  trip: Trip;
  onPhotoUploaded: () => void;
}

const MAX_FILES = 15;

export default function AddPhotoModal({ trip, onPhotoUploaded }: AddPhotoModalProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const { toast } = useToast();

  const existingPhotoCount = trip.photoUrls?.length || 0;
  const canUploadMore = existingPhotoCount + selectedFiles.length < MAX_FILES;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      const newFiles = Array.from(files);
      const totalFiles = existingPhotoCount + selectedFiles.length + newFiles.length;

      if (totalFiles > MAX_FILES) {
        toast({
          variant: 'destructive',
          title: 'Ошибка',
          description: `Можно загрузить не более ${MAX_FILES} фотографий.`,
        });
        return;
      }
      
      setSelectedFiles(prev => [...prev, ...newFiles]);

      const newPreviewUrls: string[] = [];
      newFiles.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          newPreviewUrls.push(reader.result as string);
          if (newPreviewUrls.length === newFiles.length) {
            setPreviewUrls(prev => [...prev, ...newPreviewUrls]);
          }
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removePreviewImage = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  }

  const handleSubmit = async () => {
    if (selectedFiles.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Ошибка',
        description: 'Пожалуйста, выберите файлы для загрузки.',
      });
      return;
    }

    setIsLoading(true);
    const result = await addPhotoToTripAction(trip.id, previewUrls);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: 'Успех',
        description: 'Фотографии успешно загружены.',
      });
      onPhotoUploaded();
      handleOpenChange(false);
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
      setSelectedFiles([]);
      setPreviewUrls([]);
    }
  }

  const allPhotos = [...(trip.photoUrls || []), ...previewUrls];
  
  const imageLoader = ({ src }: { src: string }) => {
    return src
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 relative">
          {(trip.photoUrls && trip.photoUrls.length > 0) ? (
             <div className="relative">
                <Camera className="h-5 w-5 text-primary" />
                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">{trip.photoUrls.length}</span>
             </div>
          ) : (
            <Camera className="h-5 w-5 text-muted-foreground" />
          )}
          <span className="sr-only">Добавить или посмотреть фото</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Фотографии рейса</DialogTitle>
          <DialogDescription>
            {`Рейс от ${new Date(trip.date).toLocaleDateString('ru-RU')}. Всего фотографий: ${existingPhotoCount + selectedFiles.length} из ${MAX_FILES}.`}
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
            {allPhotos.length > 0 ? (
                <ScrollArea className="h-72 w-full">
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 pr-4">
                        {[...(trip.photoUrls || [])].map((url, index) => (
                             <div key={`existing-${index}`} className="relative w-full aspect-square rounded-md overflow-hidden border">
                                <Image loader={imageLoader} src={url} alt={`Фото ${index + 1}`} layout="fill" objectFit="cover" />
                            </div>
                        ))}
                        {previewUrls.map((url, index) => (
                             <div key={`new-${index}`} className="relative w-full aspect-square rounded-md overflow-hidden border">
                                <Image loader={imageLoader} src={url} alt={`Новое фото ${index + 1}`} layout="fill" objectFit="cover" />
                                <Button
                                    variant="destructive"
                                    size="icon"
                                    className="absolute top-1 right-1 h-6 w-6"
                                    onClick={() => removePreviewImage(index)}
                                >
                                    <X className="h-4 w-4"/>
                                </Button>
                            </div>
                        ))}
                    </div>
                    <ScrollBar orientation="vertical" />
                </ScrollArea>
            ) : (
                <div className="flex items-center justify-center w-full h-48 border-2 border-dashed rounded-md">
                    <p className="text-muted-foreground">Нет фото</p>
                </div>
            )}
             {canUploadMore && (
                <div className="mt-4">
                    <Input id="picture" type="file" accept="image/*" multiple onChange={handleFileChange} />
                    <p className="text-xs text-muted-foreground mt-1">Вы можете выбрать несколько файлов.</p>
                </div>
            )}
            {!canUploadMore && existingPhotoCount < MAX_FILES && (
                <Alert variant="default" className="mt-4">
                    <AlertDescription>
                        Вы достигли лимита в {MAX_FILES} фотографий.
                    </AlertDescription>
                </Alert>
            )}
        </div>
        <DialogFooter>
          {selectedFiles.length > 0 && (
             <Button onClick={handleSubmit} disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Загрузить {selectedFiles.length} фото
             </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
