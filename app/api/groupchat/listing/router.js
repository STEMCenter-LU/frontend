import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const token = (await cookies()).get('authToken')?.value;
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const baseUrl = (
    process.env.ACCOUNT_SERVICE_URL ||
    process.env.LISTING_SERVICE_URL ||
    'https://lamp.vops.cc'
  ).replace(/\/+$/, '');

  const { searchParams } = new URL(request.url);
  const rawPage = Number(searchParams.get('page'));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  try {
    const upstream = await fetch(`${baseUrl}/api/v1/groupchat/list?page=${page}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      return NextResponse.json(
        { error: data.error || 'Failed to load chats.' },
        { status: upstream.status }
      );
    }

    return NextResponse.json(data, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to reach chat service.' },
      { status: 502 }
    );
  }
}