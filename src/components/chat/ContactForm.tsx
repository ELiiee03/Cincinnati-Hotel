'use client';

import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { submitContact } from '@/app/actions';
import { toast } from '@/hooks/use-toast';

/** Recipient for escalation notifications — shown read-only on the form (matches server default). */
const ESCALATION_EMAIL = 'idan@tauga.ai';

const formSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().min(5, "Valid phone is required"),
});

type ContactFormProps = {
  question: string;
  conversation: any[];
  onSuccess: () => void;
};

export function ContactForm({ question, conversation, onSuccess }: ContactFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      phone: '',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const result = await submitContact({
        ...values,
        email: ESCALATION_EMAIL,
        question,
        conversation,
      });
      if (!result.success) {
        toast({
          title: 'Could not send',
          description: result.error,
          variant: 'destructive',
        });
        return;
      }
      toast({
        title: 'Inquiry Sent',
        description: 'Our guest relations specialist will contact you shortly.',
        variant: 'default',
      });
      onSuccess();
    } catch {
      toast({
        title: 'Error',
        description: 'Failed to send details. Please try again.',
        variant: 'destructive',
      });
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className="bg-card border-l-4 border-primary p-6 rounded-r-lg my-6 shadow-2xl"
    >
      <h3 className="font-headline text-2xl text-primary mb-4">Connect with Our Team</h3>
      <p className="text-sm text-muted-foreground mb-6 font-body">
        Please provide your details so one of our specialists can assist you personally.
      </p>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-[10px] tracking-widest text-primary/70">Full Name</FormLabel>
                  <FormControl>
                    <Input {...field} className="bg-transparent border-0 border-b border-primary/30 rounded-none focus-visible:ring-0 focus-visible:border-primary transition-colors text-foreground" placeholder="Johnathan Doe" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="uppercase text-[10px] tracking-widest text-primary/70">Phone Number</FormLabel>
                  <FormControl>
                    <Input {...field} className="bg-transparent border-0 border-b border-primary/30 rounded-none focus-visible:ring-0 focus-visible:border-primary transition-colors text-foreground" placeholder="+1 (555) 000-0000" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="space-y-2">
            <FormLabel className="uppercase text-[10px] tracking-widest text-primary/70">
              Notifications sent to
            </FormLabel>
            <Input
              readOnly
              aria-readonly="true"
              tabIndex={-1}
              value={ESCALATION_EMAIL}
              className="bg-transparent border-0 border-b border-primary/30 rounded-none focus-visible:ring-0 opacity-70 cursor-default text-foreground"
            />
            <p className="text-[11px] text-muted-foreground font-body">
              Escalation messages are routed to this address; it cannot be changed here.
            </p>
          </div>

          <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium uppercase tracking-widest py-6 text-sm">
            Send My Details
          </Button>
        </form>
      </Form>
    </motion.div>
  );
}
