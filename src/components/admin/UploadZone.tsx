'use client';

import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { uploadHotelInfo } from '@/app/actions';

export function UploadZone() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setIsSuccess(false);
    } else {
      toast({
        title: 'Invalid Format',
        description: 'Please upload a valid PDF document.',
        variant: 'destructive',
      });
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
  });

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.set('file', file);
      const result = await uploadHotelInfo(formData);

      if (!result.success) {
        toast({
          title: 'Upload Failed',
          description: 'error' in result ? result.error : 'Could not ingest the PDF.',
          variant: 'destructive',
        });
        return;
      }

      setIsSuccess(true);
      setFile(null);
      toast({
        title: 'Success',
        description:
          result.chunkCount != null
            ? `Ingested ${result.chunkCount} chunks into the knowledge base.`
            : 'Hotel information updated successfully.',
      });
    } catch {
      toast({
        title: 'Upload Failed',
        description: 'Could not process the PDF. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h2 className="text-3xl font-headline text-primary mb-2">Hotel Knowledge Base</h2>
        <p className="text-muted-foreground font-body">
          Update the PDF that powers Cleo&apos;s intelligence. The document is chunked, embedded, and
          indexed in MongoDB Atlas for hybrid RAG.
        </p>
      </div>

      <motion.div
        whileHover={{ scale: 1.01 }}
        animate={{
          borderColor: isDragActive ? 'hsl(var(--primary))' : 'hsl(var(--primary) / 0.3)',
          backgroundColor: isDragActive ? 'hsl(var(--primary) / 0.05)' : 'transparent',
        }}
        className="border-2 border-dashed rounded-xl min-h-[300px] relative overflow-hidden"
      >
        <div
          {...getRootProps()}
          className="p-12 flex flex-col items-center justify-center cursor-pointer transition-colors min-h-[300px]"
        >
        <input {...getInputProps()} />

        <AnimatePresence mode="wait">
          {!file && !isSuccess && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center space-y-4"
            >
              <div className="bg-primary/10 p-6 rounded-full mx-auto w-fit">
                <Upload className="w-12 h-12 text-primary" />
              </div>
              <p className="font-body text-foreground">Drag & drop your hotel PDF here</p>
              <p className="text-sm text-muted-foreground">or click to browse documents</p>
            </motion.div>
          )}

          {file && !isSuccess && (
            <motion.div
              key="file"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-4"
            >
              <FileText className="w-16 h-16 text-primary mx-auto" />
              <div className="space-y-1">
                <p className="font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
              <Button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUpload();
                }}
                disabled={isUploading}
                className="bg-primary text-primary-foreground hover:bg-primary/90 min-w-[200px]"
              >
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Upload Document
              </Button>
            </motion.div>
          )}

          {isSuccess && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-4"
            >
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto" />
              <p className="font-headline text-2xl text-foreground">Knowledge Base Updated</p>
              <Button
                type="button"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsSuccess(false);
                }}
                className="border-primary/30 text-primary"
              >
                Upload New File
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
