import db from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const { username, password } = await request.json();
    if (!username || !password) {
      return NextResponse.json({ message: 'กรุณากรอกข้อมูลให้ครบถ้วน' }, { status: 400 });
    }

    // ตรวจสอบว่าชื่อซ้ำหรือไม่
    const userExist = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    if (userExist) {
      return NextResponse.json({ message: 'ชื่อผู้ใช้นี้มีคนใช้แล้ว' }, { status: 400 });
    }

    // บันทึกผู้ใช้ใหม่ลง Database
    const insert = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)');
    insert.run(username, password);

    return NextResponse.json({ message: 'สมัครสมาชิกสำเร็จ' }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ message: 'เกิดข้อผิดพลาด' }, { status: 500 });
  }
}
