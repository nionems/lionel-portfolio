import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

const LIMITS = { name: 100, email: 254, subject: 200, message: 5000 };
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/;

// Best-effort per-IP limit. On serverless hosts each instance keeps its own
// map, so this slows abuse down rather than stopping it outright.
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 1000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= RATE_WINDOW_MS)) hits.delete(key);
    }
  }
  return recent.length > RATE_MAX;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Strip line breaks from values used in headers such as the subject.
function oneLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function field(body: Record<string, unknown>, key: string, max: number, required = true): string | null {
  const raw = body[key];
  if (raw === undefined || raw === null || raw === '') return required ? null : '';
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  if ((required && !value) || value.length > max) return null;
  return value;
}

function badRequest(error: string) {
  return NextResponse.json({ success: false, error }, { status: 400 });
}

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (rateLimited(ip)) {
      return NextResponse.json(
        { success: false, error: 'Too many messages. Please try again later.' },
        { status: 429 }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return badRequest('Invalid request.');
    }
    if (!body || typeof body !== 'object') return badRequest('Invalid request.');

    const firstName = field(body, 'firstName', LIMITS.name);
    const lastName = field(body, 'lastName', LIMITS.name, false);
    const email = field(body, 'email', LIMITS.email);
    const subject = field(body, 'subject', LIMITS.subject, false);
    const message = field(body, 'message', LIMITS.message);

    if (firstName === null || lastName === null || subject === null || message === null) {
      return badRequest('Please fill in your name and message (within the length limits).');
    }
    if (email === null || !EMAIL_RE.test(email)) {
      return badRequest('Please enter a valid email address.');
    }

    if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
      console.error('Missing Gmail environment variables');
      return NextResponse.json(
        { success: false, error: 'Email service not configured' },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false, // STARTTLS on 587; certificates are verified
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    const fullName = oneLine(`${firstName} ${lastName}`);

    // Only notify the site owner. There is deliberately no auto-reply to the
    // address typed into the form: that would let anyone use this endpoint
    // to send mail from your account to any address.
    await transporter.sendMail({
      from: process.env.GMAIL_USER,
      to: process.env.CONTACT_TO_EMAIL || process.env.GMAIL_USER,
      replyTo: { name: fullName, address: email },
      subject: `New Contact Form Submission - ${fullName}`,
      text: [
        `Name: ${fullName}`,
        `Email: ${email}`,
        `Subject: ${oneLine(subject)}`,
        '',
        message,
      ].join('\n'),
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${escapeHtml(fullName)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(oneLine(subject))}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>
        <hr>
        <p><em>This message was sent from your portfolio contact form. Reply to this email to answer the sender.</em></p>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in email API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send message. Please try again later.' },
      { status: 500 }
    );
  }
}
