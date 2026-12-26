import { NextResponse } from 'next/server';
import { connectDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await connectDb();
    return NextResponse.json({ ok: true, dbConnected: status.ok, mode: status.mode });
  } catch (err) {
    return NextResponse.json(
      { ok: false, dbConnected: false, mode: 'error', error: err.message },
      { status: 503 }
    );
  }
}
