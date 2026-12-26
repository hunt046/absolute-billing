import { NextResponse } from 'next/server';
import { hashPassword, invalidateUserCache, requireAdmin } from '@/lib/auth';
import { store } from '@/lib/store';
import { jsonError } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function PUT(req, { params }) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const body = await req.json();
    const patch = {};

    if (body?.name !== undefined) {
      const n = String(body.name).trim();
      if (!n) {
        return NextResponse.json({ error: 'VALIDATION_ERROR', message: 'नाव रिकामे ठेवता येत नाही.' }, { status: 400 });
      }
      patch.name = n;
    }

    if (body?.email !== undefined) {
      const em = String(body.email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        return NextResponse.json({ error: 'VALIDATION_ERROR', message: 'वैध Email आवश्यक आहे.' }, { status: 400 });
      }
      const envEmail = (process.env.ADMIN_EMAIL || 'admin@absolutefitness.in').trim().toLowerCase();
      if (em === envEmail) {
        return NextResponse.json({ error: 'RESERVED_EMAIL', message: 'हा Super Admin Email राखीव आहे.' }, { status: 409 });
      }
      patch.email = em;
    }

    if (body?.mob !== undefined) patch.mob = String(body.mob).trim();
    if (body?.role !== undefined) patch.role = body.role === 'admin' ? 'admin' : 'staff';
    if (body?.active !== undefined) patch.active = Boolean(body.active);

    if (body?.password) {
      const pass = String(body.password);
      if (pass.length < 6) {
        return NextResponse.json(
          { error: 'VALIDATION_ERROR', message: 'नवीन Password किमान 6 अक्षरांचा असावा.' },
          { status: 400 }
        );
      }
      patch.passwordHash = await hashPassword(pass);
    }

    if (auth.user?.id === params.id && (patch.active === false || patch.role === 'staff')) {
      return NextResponse.json(
        { error: 'SELF_LOCKOUT', message: 'सध्या लॉगिन असलेले स्वतःचे Admin खाते बंद किंवा Staff करता येत नाही.' },
        { status: 400 }
      );
    }

    const updated = await store.updateUser(params.id, patch);
    if (!updated) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'User सापडला नाही.' }, { status: 404 });
    }
    invalidateUserCache(params.id);
    return NextResponse.json({ user: updated });
  } catch (err) {
    if (err?.code === 11000 || err?.code === 'DUPLICATE_EMAIL') {
      return NextResponse.json(
        { error: 'DUPLICATE_EMAIL', message: 'हा Email आधीच वापरलेला आहे.' },
        { status: 409 }
      );
    }
    return jsonError(err);
  }
}

export async function DELETE(_req, { params }) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    if (auth.user?.id === params.id) {
      return NextResponse.json(
        { error: 'SELF_DELETE', message: 'सध्या लॉगिन असलेले स्वतःचे खाते काढता येत नाही.' },
        { status: 400 }
      );
    }

    const ok = await store.deleteUser(params.id);
    if (!ok) {
      return NextResponse.json({ error: 'NOT_FOUND', message: 'User सापडला नाही.' }, { status: 404 });
    }
    invalidateUserCache(params.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return jsonError(err);
  }
}
