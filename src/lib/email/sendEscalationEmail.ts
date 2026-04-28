import nodemailer from 'nodemailer';

function formatConversation(conversation: unknown): string {
  if (!Array.isArray(conversation)) return '(no transcript)';
  const lines: string[] = [];
  for (const turn of conversation) {
    if (
      turn &&
      typeof turn === 'object' &&
      'role' in turn &&
      'content' in turn &&
      typeof (turn as { content: unknown }).content === 'string'
    ) {
      const role = (turn as { role: string }).role === 'user' ? 'Guest' : 'Cleo';
      lines.push(`${role}: ${(turn as { content: string }).content}`);
    }
  }
  return lines.join('\n\n') || '(empty transcript)';
}

const DEFAULT_NOTIFY = 'idan@tauga.ai';

/**
 * Sends escalation notice when a guest submits the contact form after Cleo could not answer.
 * Configure SMTP_* env vars (see .env.example).
 */
export async function sendEscalationEmail(payload: {
  guestName: string;
  phone: string;
  guestEmail: string;
  unansweredQuestion: string;
  conversation: unknown[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const host = process.env.SMTP_HOST?.trim();
  const port = process.env.SMTP_PORT?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() ?? user ?? 'noreply@localhost';

  if (!host || !port || !user || !pass) {
    return {
      ok: false,
      error:
        'Email is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS (see .env.example).',
    };
  }

  const to = process.env.ESCALATION_NOTIFY_EMAIL?.trim() ?? DEFAULT_NOTIFY;

  const portNum = Number.parseInt(port, 10);
  const secure =
    process.env.SMTP_SECURE === 'true' || portNum === 465;

  const transporter = nodemailer.createTransport({
    host,
    port: portNum,
    secure,
    auth: { user, pass },
  });

  const transcript = formatConversation(payload.conversation);

  const text = [
    `New Cincinnati Hotel guest escalation`,
    ``,
    `Guest name: ${payload.guestName}`,
    `Phone: ${payload.phone}`,
    `Email: ${payload.guestEmail}`,
    ``,
    `Question Cleo could not answer:`,
    payload.unansweredQuestion,
    ``,
    `Conversation transcript:`,
    transcript,
  ].join('\n');

  try {
    await transporter.sendMail({
      from,
      to,
      subject: '[Cincinnati Hotel] Guest escalation — unanswered question',
      text,
    });
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Send failed';
    console.error('Escalation email failed:', e);
    return { ok: false, error: msg };
  }
}
