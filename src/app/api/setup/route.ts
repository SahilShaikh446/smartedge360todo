import { NextResponse } from 'next/server';
import { taskRepository } from '@/lib/sheets/repository';

export async function POST() {
  try {
    const result = await taskRepository.initializeSpreadsheet();
    return NextResponse.json({
      ok: true,
      mode: taskRepository.isLiveGoogleSheets() ? 'google-sheets' : 'demo-memory',
      ...result,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Setup failed' },
      { status: 500 }
    );
  }
}
