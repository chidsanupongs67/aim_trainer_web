import db from '@/lib/db';
import { NextResponse } from 'next/server';

// ดึงคะแนน Top 5
export async function GET() {
  const scores = db.prepare('SELECT * FROM scores ORDER BY score DESC LIMIT 5').all();
  return NextResponse.json(scores);
}

// บันทึกคะแนนใหม่
export async function POST(request) {
  const { username, score, accuracy } = await request.json();
  
  const insert = db.prepare('INSERT INTO scores (username, score, accuracy) VALUES (?, ?, ?)');
  insert.run(username, score, accuracy);
  
  return NextResponse.json({ message: 'บันทึกคะแนนสำเร็จ' }, { status: 201 });
}
