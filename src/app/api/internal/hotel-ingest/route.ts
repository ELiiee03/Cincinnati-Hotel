import { NextRequest, NextResponse } from 'next/server';
import { ingestHotelPdfFromBuffer } from '@/lib/ingestion/ingestHotelPdf';
import { getDb } from '@/lib/mongodb/client';

function unauthorized() {
  return NextResponse.json({ success: false as const, error: 'Unauthorized' }, { status: 401 });
}

/**
 * Trusted internal ingest: multipart PDF → same pipeline as `uploadHotelInfo` (`ingestHotelPdfFromBuffer`).
 * Optional for automation/scripts; admin upload uses the server action directly.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.N8N_INTERNAL_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { success: false as const, error: 'Server misconfiguration (N8N_INTERNAL_SECRET not set).' },
      { status: 503 },
    );
  }

  const auth = req.headers.get('authorization');
  if (auth !== `Bearer ${secret}`) {
    return unauthorized();
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { success: false as const, error: 'Expected multipart form data with a PDF file.' },
      { status: 400 },
    );
  }

  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return NextResponse.json(
      { success: false as const, error: 'No PDF file provided (form field name: file).' },
      { status: 400 },
    );
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.json(
      { success: false as const, error: 'Database is not configured (set MONGODB_URI).' },
      { status: 503 },
    );
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const fileName = file.name || 'upload.pdf';

  const res = await ingestHotelPdfFromBuffer(db, buf, fileName);

  if (!res.ok) {
    return NextResponse.json({ success: false as const, error: res.error }, { status: 422 });
  }

  return NextResponse.json({
    success: true as const,
    chunkCount: res.chunkCount,
    kbVersion: res.kbVersion,
  });
}
