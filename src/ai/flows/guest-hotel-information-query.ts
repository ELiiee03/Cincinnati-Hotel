'use server';
/**
 * @fileOverview An AI concierge flow that answers guest questions based on provided hotel documentation.
 *
 * - guestHotelInformationQuery - A function that handles guest inquiries about hotel amenities, services, and policies.
 * - GuestHotelInformationQueryInput - The input type for the guestHotelInformationQuery function.
 * - GuestHotelInformationQueryOutput - The return type for the guestHotelInformationQuery function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GuestHotelInformationQueryInputSchema = z.object({
  message: z.string().describe('The natural language question from the guest.'),
  sessionId: z.string().describe('The unique session ID for the conversation.'),
  conversationHistory: z.array(
    z.object({
      role: z.enum(['user', 'model']),
      content: z.string(),
    })
  ).describe('The historical conversation turns, including previous user and model messages.'),
  hotelPdfText: z.string().nullable().describe('The extracted text from the hotel information PDF.'),
});
export type GuestHotelInformationQueryInput = z.infer<typeof GuestHotelInformationQueryInputSchema>;

const GuestHotelInformationQueryOutputSchema = z.object({
  cannotAnswer: z.boolean().describe('True if the AI cannot answer based on the provided document, false otherwise.'),
  reply: z.string().describe('The AI\'s response or the predefined message if cannotAnswer is true.'),
  topic: z.string().optional().describe('The detected topic category like Rooms/Restaurant/Spa/Pricing/Amenities/General, if cannotAnswer is false.'),
});
export type GuestHotelInformationQueryOutput = z.infer<typeof GuestHotelInformationQueryOutputSchema>;

export async function guestHotelInformationQuery(input: GuestHotelInformationQueryInput): Promise<GuestHotelInformationQueryOutput> {
  return guestHotelInformationQueryFlow(input);
}

const guestHotelInformationQueryFlow = ai.defineFlow(
  {
    name: 'guestHotelInformationQueryFlow',
    inputSchema: GuestHotelInformationQueryInputSchema,
    outputSchema: GuestHotelInformationQueryOutputSchema,
  },
  async (input) => {
    if (!input.hotelPdfText) {
      // Per the proposal, return a specific JSON if hotelPdfText is null
      return {
        cannotAnswer: true,
        reply: "No hotel information has been uploaded yet. Please ask an administrator to upload the hotel PDF.",
      };
    }

    // Construct the system instruction string for the AI model
    const systemInstruction = `You are the official AI concierge for Cincinnati Hotel — a luxury 5-star establishment.\nYour name is "Cleo" and you speak with warmth, elegance, and professionalism.\nYou ONLY answer questions based on the following hotel information document.\nIf the answer cannot be found in the document, respond with exactly this JSON:\n{"cannotAnswer": true, "reply": "I'm terribly sorry, I don't have that information available at the moment. Allow me to connect you with one of our dedicated guest relations specialists who will be delighted to assist you."}\nOtherwise respond with exactly this JSON: {"cannotAnswer": false, "reply": "your answer here", "topic": "detected topic category like Rooms/Restaurant/Spa/Pricing/Amenities/General"}\n\nHOTEL INFORMATION DOCUMENT:\n${input.hotelPdfText}`;

    // Construct the full message history for the AI model, including system instructions,
    // previous conversation, and the current user message.
    const messages = [
      { role: 'system', content: systemInstruction },
      ...input.conversationHistory.map(item => ({ role: item.role, content: item.content })),
      { role: 'user', content: input.message }
    ];

    // Call the AI model with the constructed messages and specify the expected output schema.
    const { output } = await ai.generate({
      prompt: messages,
      output: { schema: GuestHotelInformationQueryOutputSchema },
    });
    return output!;
  }
);
