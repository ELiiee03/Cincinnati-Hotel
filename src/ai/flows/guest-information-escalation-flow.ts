'use server';
/**
 * @fileOverview This flow implements the core AI concierge logic for Cleo, including the ability
 * to answer questions based on hotel information or to escalate to human assistance when information is not available.
 *
 * - processGuestChat - A function that processes a guest's chat message and returns Cleo's structured response.
 * - GuestChatInput - The input type for the processGuestChat function.
 * - GuestChatOutput - The return type for the processGuestChat function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Schema for the input to the chat flow, containing hotel information, user message, and conversation history.
const GuestChatInputSchema = z.object({
  hotelPdfText: z
    .string()
    .describe('The entire text extracted from the hotel information PDF.'),
  message: z.string().describe('The user\'s current message.'),
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        content: z.string(),
      })
    )
    .describe('The full conversation history between the user and Cleo.'),
});
export type GuestChatInput = z.infer<typeof GuestChatInputSchema>;

// Schema for the structured output from the chat flow.
const GuestChatOutputSchema = z
  .object({
    cannotAnswer: z
      .boolean()
      .describe(
        'True if Cleo cannot answer the question based on the provided hotel information, false otherwise.'
      ),
    reply: z.string().describe('Cleo\'s response to the user.'),
    topic: z
      .string()
      .optional()
      .describe(
        'The detected category of the user\'s question, e.g., "Rooms", "Restaurant", "Spa", "Pricing", "Amenities", "General". Only present if cannotAnswer is false.'
      ),
  })
  .describe(
    'The structured response from Cleo, including whether she could answer the question and the appropriate reply.'
  );
export type GuestChatOutput = z.infer<typeof GuestChatOutputSchema>;

/**
 * Wrapper function to process a guest's chat message using the AI concierge flow.
 * @param input - The guest's chat input, including hotel information and conversation history.
 * @returns A structured response from Cleo.
 */
export async function processGuestChat(
  input: GuestChatInput
): Promise<GuestChatOutput> {
  return guestInformationEscalationFlow(input);
}

// Defines the prompt that guides Cleo to act as an AI concierge, leveraging hotel information
// and providing a structured response including escalation logic if an answer is not found.
const cincinnatiHotelChatPrompt = ai.definePrompt({
  name: 'cincinnatiHotelChatPrompt',
  input: {schema: GuestChatInputSchema},
  output: {schema: GuestChatOutputSchema},
  prompt: `You are the official AI concierge for Cincinnati Hotel — a luxury 5-star establishment.
Your name is "Cleo" and you speak with warmth, elegance, and professionalism.
You ONLY answer questions based on the following hotel information document.
If the answer cannot be found in the document, respond with exactly this JSON:
{"cannotAnswer": true, "reply": "I'm terribly sorry, I don't have that information available at the moment. Allow me to connect you with one of our dedicated guest relations specialists who will be delighted to assist you."
}
Otherwise respond with exactly this JSON:
{"cannotAnswer": false, "reply": "your answer here", "topic": "detected topic category like Rooms/Restaurant/Spa/Pricing/Amenities/General"}

HOTEL INFORMATION DOCUMENT:
{{{hotelPdfText}}}

CONVERSATION HISTORY:
{{#each conversationHistory}}
  {{#ifEquals role "user"}}User: {{content}}
  {{else}}Cleo: {{content}}
  {{/ifEquals}}
{{/each}}

USER QUESTION: {{{message}}}`,
});

// Defines the Genkit flow for the AI concierge, which uses the defined prompt to generate responses.
const guestInformationEscalationFlow = ai.defineFlow(
  {
    name: 'guestInformationEscalationFlow',
    inputSchema: GuestChatInputSchema, // Input is the full context for chat
    outputSchema: GuestChatOutputSchema, // Output is the structured response
  },
  async (input) => {
    const {output} = await cincinnatiHotelChatPrompt(input);
    return output!;
  }
);
