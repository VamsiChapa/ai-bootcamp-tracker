/**
 * storage.js — Supabase-backed persistence.
 * All exported functions are async.
 * Session (who is currently logged in per device) still uses localStorage
 * since it's per-device state, not shared data.
 */
import { supabase } from '../lib/supabase';

// ── Password hash (adequate for this use-case) ────────────────────────
const hashPassword = (username, password) => {
  const str = username.toLowerCase().trim() + ':::' + password;
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
};

// ── DB row → app-friendly object ─────────────────────────────────────
const toStudent = (row) => ({
  id:          row.id,
  username:    row.id,
  displayName: row.display_name,
  dob:         row.dob,
  passwordHash:row.password_hash,
  xp:          row.xp   ?? 0,
  badges:      row.badges ?? [],
  days:        row.days  ?? {},
  xpLog:       row.xp_log ?? [],
  joinedAt:    row.joined_at,
  courseId:    row.course_id,
});

// ── Trainer ───────────────────────────────────────────────────────────
export const getTrainerProgress = async () => {
  const { data, error } = await supabase
    .from('trainer_progress')
    .select('*')
    .eq('id', 1)
    .single();
  if (error || !data) return { days: {}, xp: 0 };
  return { days: data.days ?? {}, xp: data.xp ?? 0 };
};

export const saveTrainerProgress = async (progress) => {
  await supabase
    .from('trainer_progress')
    .upsert({ id: 1, days: progress.days, xp: progress.xp, updated_at: new Date().toISOString() });
};

// ── Students ──────────────────────────────────────────────────────────
export const getStudents = async (courseId) => {
  const { data } = await supabase
    .from('students')
    .select('*')
    .eq('course_id', courseId);
  return (data || []).reduce((acc, row) => {
    acc[row.id] = toStudent(row);
    return acc;
  }, {});
};

export const studentExists = async (courseId, username) => {
  const key = username.toLowerCase().trim();
  const { data } = await supabase
    .from('students')
    .select('id')
    .eq('id', key)
    .eq('course_id', courseId)
    .maybeSingle();
  return !!data;
};

export const registerStudent = async (courseId, username, dob, password, displayName) => {
  const key = username.toLowerCase().trim();
  if (!key) return { ok: false, error: 'Username cannot be empty.' };
  const exists = await studentExists(courseId, key);
  if (exists) return { ok: false, error: 'Username already taken. Try logging in.' };

  const row = {
    id:            key,
    course_id:     courseId,
    display_name:  (displayName || '').trim() || username.trim(),
    dob,
    password_hash: hashPassword(key, password),
    xp:            0,
    badges:        [],
    days:          {},
    xp_log:        [],
    joined_at:     Date.now(),
  };
  const { error } = await supabase.from('students').insert(row);
  if (error) return { ok: false, error: error.message };
  return { ok: true, student: toStudent(row) };
};

export const loginStudent = async (courseId, username, dob, password) => {
  const key = username.toLowerCase().trim();
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('id', key)
    .eq('course_id', courseId)
    .maybeSingle();
  if (!data) return { ok: false, error: 'Username not found.' };
  if (data.dob !== dob) return { ok: false, error: 'Date of birth does not match.' };
  if (data.password_hash !== hashPassword(key, password)) {
    return { ok: false, error: 'Incorrect password.' };
  }
  return { ok: true, student: toStudent(data) };
};

export const adminResetPassword = async (courseId, studentId, newPassword) => {
  const { error } = await supabase
    .from('students')
    .update({ password_hash: hashPassword(studentId, newPassword) })
    .eq('id', studentId)
    .eq('course_id', courseId);
  return !error;
};

// ── XP / Days / Badges ────────────────────────────────────────────────
export const addStudentXP = async (courseId, studentId, xpAmount, actionId) => {
  // Fetch current row
  const { data } = await supabase
    .from('students').select('xp, xp_log').eq('id', studentId).eq('course_id', courseId).single();
  if (!data) return null;

  const newXP    = (data.xp || 0) + xpAmount;
  const newLog   = [...(data.xp_log || []), { action: actionId, xp: xpAmount, at: Date.now() }];

  await supabase.from('students')
    .update({ xp: newXP, xp_log: newLog })
    .eq('id', studentId).eq('course_id', courseId);

  // Return updated full student
  const { data: updated } = await supabase.from('students').select('*').eq('id', studentId).eq('course_id', courseId).single();
  return updated ? toStudent(updated) : null;
};

export const markStudentDay = async (courseId, studentId, dayNum, xpEarned) => {
  const { data } = await supabase
    .from('students').select('xp, days').eq('id', studentId).eq('course_id', courseId).single();
  if (!data) return null;
  if (data.days?.[dayNum]) return toStudent(data); // already done

  const newDays = { ...data.days, [dayNum]: { completed: true, completedAt: Date.now(), xp: xpEarned } };
  const newXP   = (data.xp || 0) + xpEarned;

  await supabase.from('students')
    .update({ xp: newXP, days: newDays })
    .eq('id', studentId).eq('course_id', courseId);

  const { data: updated } = await supabase.from('students').select('*').eq('id', studentId).eq('course_id', courseId).single();
  return updated ? toStudent(updated) : null;
};

export const awardBadge = async (courseId, studentId, badgeId) => {
  const { data } = await supabase
    .from('students').select('badges').eq('id', studentId).eq('course_id', courseId).single();
  if (!data) return null;
  const badges = data.badges || [];
  if (badges.includes(badgeId)) return null;

  const newBadges = [...badges, badgeId];
  await supabase.from('students')
    .update({ badges: newBadges })
    .eq('id', studentId).eq('course_id', courseId);

  const { data: updated } = await supabase.from('students').select('*').eq('id', studentId).eq('course_id', courseId).single();
  return updated ? toStudent(updated) : null;
};

export const getLeaderboard = async (courseId) => {
  const { data } = await supabase
    .from('students')
    .select('*')
    .eq('course_id', courseId)
    .order('xp', { ascending: false });
  return (data || []).map((row, i) => ({ ...toStudent(row), rank: i + 1 }));
};

// ── Session (per-device, localStorage is fine) ───────────────────────
const SESSION_KEY = (courseId) => `session_${courseId}`;

export const getCurrentStudent = async (courseId) => {
  const id = localStorage.getItem(SESSION_KEY(courseId));
  if (!id) return null;
  const { data } = await supabase
    .from('students').select('*').eq('id', id).eq('course_id', courseId).maybeSingle();
  return data ? toStudent(data) : null;
};

export const setCurrentStudent = (courseId, studentId) => {
  localStorage.setItem(SESSION_KEY(courseId), studentId);
};

export const clearCurrentStudent = (courseId) => {
  localStorage.removeItem(SESSION_KEY(courseId));
};
