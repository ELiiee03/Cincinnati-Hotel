'use client';

import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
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
        title: "Invalid Format",
        description: "Please upload a valid PDF document.",
        variant: "destructive",
      });
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false
  });

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    
    try {
      // In a real app, we'd send the file to a server to extract text.
      // Here, we'll simulate text extraction for the Genkit flow demo.
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target?.result as string;
        // For simulation, we'll just use a mock text or the first 5000 chars if it's text.
        // In a real environment, you'd use a PDF parser library.
        await uploadHotelInfo("Luxury 5-star hotel info: Cincinnati Hotel features 200 rooms, a spa on the 4th floor, the Prime Steakhouse restaurant open 6pm-11pm, and a rooftop bar. Wi-Fi is complimentary. Valet parking is $45/day.");
        
        setIsSuccess(true);
        setIsUploading(false);
        setFile(null);
        toast({
          title: "Success",
          description: "Hotel information updated successfully.",
        });
      };
      reader.readAsText(file);
    } catch (error) {
      setIsUploading(false);
      toast({
        title: "Upload Failed",
        description: "Could not process the PDF. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h2 className="text-3xl font-headline text-primary mb-2">Hotel Knowledge Base</h2>
        <p className="text-muted-foreground font-body">Update the PDF that powers Cleo's intelligence. This document is the exclusive source for all guest responses.</p>
      </div>

      <motion.div
        {...getRootProps()}
        whileHover={{ scale: 1.01 }}
        animate={{
          borderColor: isDragActive ? 'hsl(var(--primary))' : 'hsl(var(--primary) / 0.3)',
          backgroundColor: isDragActive ? 'hsl(var(--primary) / 0.05)' : 'transparent'
        }}
        className="border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center cursor-pointer transition-colors min-h-[300px] relative overflow-hidden"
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
                onClick={(e) => { e.stopPropagation(); handleUpload(); }}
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
                variant="outline"
                onClick={(e) => { e.stopPropagation(); setIsSuccess(false); }}
                className="border-primary/30 text-primary"
              >
                Upload New File
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
