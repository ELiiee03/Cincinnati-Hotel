'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { MessageSquare, ShieldCheck, Hotel } from 'lucide-react';
import { HotelFeatures } from '@/components/HotelFeatures';

export default function LandingPage() {
  return (
    <main className="relative flex flex-col items-center w-full">
      {/* Texture and Background is handled in globals.css */}
      
      {/* Hero Section */}
      <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 md:p-12">
        <div className="max-w-5xl w-full space-y-16">
          {/* Top Section */}
        <div className="text-center space-y-6">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 1, ease: "easeInOut" }}
            className="ornamental-divider mx-auto max-w-2xl"
          />
          
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <h1 className="text-5xl md:text-7xl font-headline text-primary tracking-[0.2em] uppercase">
              Cincinnati Hotel
            </h1>
            <p className="font-decorative italic text-2xl md:text-3xl text-secondary/80 mt-4">
              Where Elegance Meets Excellence
            </p>
          </motion.div>
        </div>

        {/* Center Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="group"
          >
            <div className="h-full bg-card border border-primary/30 p-8 rounded-lg flex flex-col items-center text-center space-y-6 transition-all duration-300 hover:border-primary gold-glow relative overflow-hidden">
              <div className="absolute top-2 left-2 border-t-2 border-l-2 border-primary/20 w-8 h-8 rounded-tl-md group-hover:border-primary/50 transition-colors" />
              <div className="absolute bottom-2 right-2 border-b-2 border-r-2 border-primary/20 w-8 h-8 rounded-br-md group-hover:border-primary/50 transition-colors" />
              
              <div className="bg-primary/10 p-4 rounded-full">
                <MessageSquare className="w-12 h-12 text-primary" />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-headline text-primary">Guest Portal</h2>
                <p className="text-muted-foreground font-body">Chat with Cleo, your personal AI concierge for a seamless stay.</p>
              </div>

              <Link href="/chat" className="mt-auto w-full">
                <button className="w-full py-3 px-6 border border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-all font-body font-medium uppercase tracking-widest text-sm rounded-md">
                  Regular User
                </button>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="group"
          >
            <div className="h-full bg-muted/20 border border-secondary/20 p-8 rounded-lg flex flex-col items-center text-center space-y-6 transition-all duration-300 hover:border-secondary/40 relative">
               <div className="bg-secondary/10 p-4 rounded-full">
                <ShieldCheck className="w-12 h-12 text-secondary" />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-headline text-secondary">Administration</h2>
                <p className="text-muted-foreground font-body">Manage hotel information and view real-time guest analytics.</p>
              </div>

              <Link href="/admin" className="mt-auto w-full">
                <button className="w-full py-3 px-6 bg-secondary text-background hover:bg-foreground transition-all font-body font-medium uppercase tracking-widest text-sm rounded-md">
                  Admin
                </button>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
      </div>

      {/* Hotel Features Section */}
      <HotelFeatures />

      <div className="max-w-5xl w-full mt-16 p-6 md:p-12">
        {/* Footer */}
        <motion.footer 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.2 }}
          className="text-center pt-8 border-t border-border/20 w-full"
        >
          <p className="text-primary/40 text-xs tracking-widest uppercase">
            © Cincinnati Hotel. All rights reserved.
          </p>
        </motion.footer>
      </div>
    </main>
  );
}
