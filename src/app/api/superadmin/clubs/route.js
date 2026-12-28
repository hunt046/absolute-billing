import { NextResponse } from 'next/server';
import { hashPassword, requireSuperAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) return auth.error;
    const clubs = await store.listClubsWithStats();
    return NextResponse.json({ clubs });
  } catch (err) {
    return jsonError(err);
  }
}

export async function POST(req) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.error) return auth.error;

    const body = await req.json();
    const name = String(body?.name || '').trim();
    const adminName = String(body?.adminName || '').trim() || `${name} Admin`;
    const adminEmail = String(body?.adminEmail || '').trim().toLowerCase();
    const adminPassword = String(body?.adminPassword || '');

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail) || adminPassword.length < 6) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'Club name, valid Owner Admin email, and password (min 6 characters) are required.'
        },
        { status: 400 }
      );
    }

    const envEmail = (process.env.ADMIN_EMAIL || 'admin@absolutefitness.in').trim().toLowerCase();
    const superEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    if (adminEmail === envEmail || (superEmail && adminEmail === superEmail)) {
      return NextResponse.json(
        { error: 'RESERVED_EMAIL', message: 'This email is reserved for platform/default admin.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(adminPassword);
    const created = await store.createClubWithAdmin({
      name,
      slug: body?.slug,
      subtitle: body?.subtitle,
      logoUrl: body?.logoUrl,
      receiptPrefix: body?.receiptPrefix,
      phone: body?.phone,
      address: body?.address,
      planExpiry: body?.planExpiry,
      notes: body?.notes,
      features: body?.features,
      adminName,
      adminEmail,
      adminMob: body?.adminMob || body?.phone || '',
      passwordHash
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    if (err?.code === 11000 || err?.code === 'DUPLICATE_EMAIL') {
      return NextResponse.json(
        { error: 'DUPLICATE_EMAIL', message: 'That Owner Admin email is already registered.' },
        { status: 409 }
      );
    }
    return jsonError(err);
  }
}
