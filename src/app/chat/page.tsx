'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, MessageSquarePlus, Send, Sparkles, Hotel } from 'lucide-react';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { ContactForm } from '@/components/chat/ContactForm';
import { useSessionId } from '@/hooks/use-session-id';
import { processChat } from '@/app/actions';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Message = {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [lastUnansweredQuestion, setLastUnansweredQuestion] = useState('');
  
  const { sessionId, startNewConversation } = useSessionId();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  function handleNewConversation() {
    setMessages([]);
    setInput('');
    setShowContactForm(false);
    setLastUnansweredQuestion('');
    startNewConversation();
  }

  async function handleSend() {
    if (!input.trim() || !sessionId || isTyping) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);
    setShowContactForm(false);

    try {
      const result = await processChat({
        message: userMessage.content,
        sessionId,
        conversationHistory: messages.map(m => ({ role: m.role, content: m.content }))
      });

      const cleoMessage: Message = {
        role: 'model',
        content: result.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, cleoMessage]);
      
      if (result.cannotAnswer) {
        setLastUnansweredQuestion(userMessage.content);
        setTimeout(() => setShowContactForm(true), 600);
      }
    } catch (error) {
      console.error(error);
      const errorMessage: Message = {
        role: 'model',
        content: "I'm experiencing a momentary technical difficulty. Please try again in a moment.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  }

  return (
    <main className="h-screen flex bg-background overflow-hidden">
      {/* Decorative Panel - Left */}
      <aside className="hidden lg:flex w-[35%] bg-card relative overflow-hidden flex-col justify-between p-12 border-r border-primary/10">
        <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'linear-gradient(45deg, #C9A84C 12.5%, transparent 12.5%, transparent 50%, #C9A84C 50%, #C9A84C 62.5%, transparent 62.5%, transparent 100%)', backgroundSize: '40px 40px' }} />
        
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center text-primary/60 hover:text-primary transition-colors group mb-12">
            <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
            <span className="uppercase tracking-[0.2em] text-xs">Return to Lobby</span>
          </Link>
          
          <div className="space-y-6">
            <div className="w-20 h-20 border border-primary/30 flex items-center justify-center rounded-lg relative">
               <div className="absolute -top-1 -left-1 w-3 h-3 border-t border-l border-primary" />
               <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b border-r border-primary" />
               <span className="text-4xl font-headline text-primary">CH</span>
            </div>
            <h1 className="text-5xl font-headline text-primary leading-tight">Your Digital Concierge</h1>
            <p className="font-decorative italic text-xl text-secondary/70">Expertly attending to your every need, 24 hours a day.</p>
          </div>
        </div>

        <div className="relative z-10">
          <div className="ornamental-divider w-full mb-8 opacity-30" />
          <p className="text-[10px] uppercase tracking-[0.3em] text-primary/40 leading-loose">
            Refinement • Discretion • Excellence
          </p>
        </div>
      </aside>

      {/* Chat Interface - Right */}
      <section className="flex-1 flex flex-col h-full relative">
        {/* Header */}
        <header className="h-20 border-b border-primary/10 flex items-center justify-between px-6 bg-background/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center border border-primary/30 relative">
              <span className="text-primary font-headline text-xl">C</span>
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-background rounded-full" />
            </div>
            <div>
              <h2 className="font-headline text-lg text-primary">Cleo</h2>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground flex items-center">
                <Sparkles className="w-3 h-3 mr-1 text-primary" /> AI Concierge — Online
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleNewConversation}
              className="border-primary/30 text-primary/90 hover:bg-primary/10 font-body uppercase text-[10px] tracking-wider hidden sm:inline-flex"
              title="Clear this chat and start a new conversation"
            >
              <MessageSquarePlus className="w-4 h-4 mr-1.5" />
              New chat
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleNewConversation}
              className="sm:hidden text-primary/70 hover:text-primary hover:bg-primary/10"
              title="New chat"
              aria-label="Start a new conversation"
            >
              <MessageSquarePlus className="w-5 h-5" />
            </Button>
            <Link href="/" className="lg:hidden text-primary/60 hover:text-primary inline-flex items-center justify-center">
              <ArrowLeft className="w-6 h-6" />
            </Link>
          </div>
        </header>

        {/* Messages */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-2 custom-scrollbar"
        >
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-6 opacity-40">
              <Hotel className="w-16 h-16 text-primary mb-4" />
              <p className="font-decorative italic text-xl text-secondary">"Welcome to the Cincinnati Hotel. I am Cleo, your personal concierge. How may I be of service to you today?"</p>
            </div>
          )}
          
          {messages.map((msg, i) => (
            <ChatMessage key={i} {...msg} />
          ))}
          
          {isTyping && <TypingIndicator />}
          
          <AnimatePresence>
            {showContactForm && (
              <ContactForm 
                question={lastUnansweredQuestion} 
                conversation={messages}
                onSuccess={() => setShowContactForm(false)}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Input */}
        <footer className="p-6 bg-background border-t border-primary/10">
          <div className="max-w-4xl mx-auto flex items-end space-x-4">
            <div className="flex-1 relative group">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Compose a request..."
                className="w-full bg-card/50 border-primary/20 focus-visible:border-primary/60 focus-visible:ring-0 py-8 px-6 text-sm rounded-xl font-body"
              />
            </div>
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="bg-primary text-primary-foreground hover:bg-primary/90 w-16 h-16 rounded-xl shadow-xl shadow-primary/10 transition-all active:scale-95"
            >
              <Send className="w-6 h-6" />
            </Button>
          </div>
          <p className="text-center text-[9px] text-muted-foreground mt-4 uppercase tracking-[0.2em]">
            Cincinnati Hotel Excellence • Virtual Concierge
          </p>
        </footer>
      </section>
    </main>
  );
}
