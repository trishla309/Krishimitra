import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { getCropSuggestionsForUser } from '@/services/cropSuggestionService';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session || !session.userId) {
      return NextResponse.json(
        { error: 'Authentication required to view crop recommendations.' },
        { status: 401 }
      );
    }

    const result = await getCropSuggestionsForUser(session.userId);
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'private, max-age=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    console.error('Error generating crop suggestions:', error);
    return NextResponse.json(
      { error: 'Failed to generate crop suggestions.' },
      { status: 500 }
    );
  }
}

