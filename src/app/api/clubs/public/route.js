import { NextResponse } from 'next/server';
import { DEFAULT_CLUB, DEFAULT_CLUB_ID } from '@/lib/club-constants';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get('club') || DEFAULT_CLUB_ID;
    const club = await store.getClub(slug);
    if (!club) {
      return NextResponse.json({ club: DEFAULT_CLUB });
    }
    return NextResponse.json({
      club: {
        id: club.id,
        slug: club.slug,
        name: club.name,
        subtitle: club.subtitle,
        logoUrl: club.logoUrl
      }
    });
  } catch (err) {
    return jsonError(err);
  }
}
