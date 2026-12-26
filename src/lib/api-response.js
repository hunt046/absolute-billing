import { NextResponse } from 'next/server';

export function jsonError(err) {
  const status = err?.status || 500;
  return NextResponse.json(
    {
      error: err?.code || 'SERVER_ERROR',
      message: err?.message || 'Internal server error'
    },
    { status }
  );
}
