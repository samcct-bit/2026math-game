import { sql } from '@vercel/postgres';
import { scoreTriangleRound } from '../public/triangle-questions.js';
import { scoreFractionRound } from '../public/fraction-round.js';
import { NEW_UNITS, scoreNewRound } from '../public/grade4-questions.js';

async function ensureTable() {
  await sql`CREATE TABLE IF NOT EXISTS scores (
    id SERIAL PRIMARY KEY,
    unit_slug VARCHAR(32) NOT NULL,
    class_no VARCHAR(16) NOT NULL,
    student_no VARCHAR(16) NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0 AND score <= 300),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  // 舊版資料表原本限制最高 240 分；數學火車實體規則最高 300 分。
  await sql`ALTER TABLE scores DROP CONSTRAINT IF EXISTS scores_score_check`;
  await sql`ALTER TABLE scores ADD CONSTRAINT scores_score_check CHECK (score >= 0 AND score <= 300)`;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.POSTGRES_URL && !process.env.POSTGRES_PRISMA_URL) {
    return res.status(200).json({ scores: [], database: 'not-configured' });
  }

  try {
    await ensureTable();
    if (req.method === 'POST') {
      const { unit, classNo, studentNo, score, answers } = req.body || {};
      const unitSlug = String(unit || '').slice(0, 32);
      const numericScore = unitSlug === 'triangles' ? scoreTriangleRound(answers)
        : unitSlug === 'fractions' ? (scoreNewRound(unitSlug, answers) ?? scoreFractionRound(answers))
        : NEW_UNITS.some(u=>u.slug===unitSlug) ? scoreNewRound(unitSlug, answers) : Number(score);
      const maxScore = unitSlug === 'math-train' ? 300 : 240;
      if (!unitSlug || !classNo || !studentNo || !Number.isInteger(numericScore) || numericScore < 0 || numericScore > maxScore) {
        return res.status(400).json({ error: '資料格式不正確' });
      }
      await sql`INSERT INTO scores (unit_slug, class_no, student_no, score)
        VALUES (${unitSlug}, ${String(classNo).slice(0, 16)}, ${String(studentNo).slice(0, 16)}, ${numericScore})`;
      const { rows } = await sql`SELECT class_no AS "classNo", student_no AS "studentNo", MAX(score)::int AS score
        FROM scores WHERE unit_slug = ${unitSlug}
        GROUP BY class_no, student_no ORDER BY score DESC, MIN(created_at) ASC LIMIT 10`;
      return res.status(201).json({ scores: rows });
    }
    if (req.method === 'GET') {
      const unit = String(req.query.unit || '').slice(0, 32);
      if (!unit) return res.status(400).json({ error: '缺少單元' });
      const { rows } = await sql`SELECT class_no AS "classNo", student_no AS "studentNo", MAX(score)::int AS score
        FROM scores WHERE unit_slug = ${unit}
        GROUP BY class_no, student_no ORDER BY score DESC, MIN(created_at) ASC LIMIT 10`;
      return res.status(200).json({ scores: rows });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: '不支援的方法' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: '排行榜服務暫時無法使用', scores: [] });
  }
}
