import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { pool, ready } from '@/lib/db';
import { getSessionFromRequest } from '@/lib/auth';
import { BUILTIN_EXERCISES } from '@/lib/builtinExercises';
import type { ExerciseLibraryItem } from '@/types';

export async function GET(req: NextRequest) {
  await ready();
  const session = await getSessionFromRequest(req);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const category = searchParams.get('category') || '';

  const builtinItems: ExerciseLibraryItem[] = BUILTIN_EXERCISES.map((b) => ({
    id: `builtin:${b.key}`,
    category: b.category,
    name_th: b.name_th,
    name_en: b.name_en,
    equipment: b.equipment,
    difficulty: b.difficulty,
    instructions: b.instructions,
    image_path: b.image_path,
    video_url: null,
    gif_path: b.gif_path,
    muscles: b.muscles,
    tip: b.tip,
    source: 'builtin',
  }));

  const { rows: customRows } = await pool.query(
    'SELECT * FROM exercise_library ORDER BY created_at DESC'
  );
  const customItems: ExerciseLibraryItem[] = customRows.map((r) => ({
    id: r.id,
    category: r.category,
    name_th: r.name_th,
    name_en: r.name_en,
    equipment: r.equipment,
    difficulty: r.difficulty,
    instructions: r.instructions,
    image_path: r.image_path,
    video_url: r.video_url,
    source: 'custom',
    created_by: r.created_by,
  }));

  let items = [...customItems, ...builtinItems];

  if (category) {
    items = items.filter((it) => it.category === category);
  }
  if (q) {
    items = items.filter(
      (it) =>
        it.name_th.toLowerCase().includes(q) ||
        (it.name_en || '').toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  await ready();
  const session = await getSessionFromRequest(req);
  if (!session || session.role !== 'trainer') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { category, name_th, name_en, equipment, difficulty, instructions, image_path, video_url } = await req.json();

  if (!category || !name_th || !Array.isArray(instructions) || instructions.length === 0) {
    return NextResponse.json({ error: 'กรุณากรอกหมวดหมู่ ชื่อท่า และขั้นตอนอย่างน้อย 1 ข้อ' }, { status: 400 });
  }

  const id = uuidv4();
  await pool.query(
    `INSERT INTO exercise_library (id, category, name_th, name_en, equipment, difficulty, instructions, image_path, video_url, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [id, category, name_th, name_en || null, equipment || null, difficulty || null, instructions, image_path || null, video_url || null, session.id]
  );

  return NextResponse.json({ id });
}
