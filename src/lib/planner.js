// 计划生成器
// 设计原则：阶段比例来自考试数据（exam.stages），每日任务骨架来自导师方法论（mentor.planFeatures.dailyStructure），
// 两者组合，保证「同考试不同导师 → 不同计划」「不同阶段 → 不同任务」，同时不编造超出数据范围的内容。

import { mentorById } from '../data/mentors.js';
import { examById } from '../data/exams.js';
import { addDays, todayKey } from './date.js';

const DEFAULT_BLOCKS = {
  base: [
    { title: '教材精读', hint: '按章节推进，边读边标注重难点' },
    { title: '笔记整理', hint: '当日内容整理成结构化笔记' },
    { title: '当日回顾', hint: '合上书回忆一遍，标出模糊点' },
  ],
  strengthen: [
    { title: '专项练习', hint: '针对薄弱题型集中突破' },
    { title: '真题精练', hint: '限时完成，模拟真实节奏' },
    { title: '错题整理', hint: '记录错误原因，而非只抄题' },
  ],
  sprint: [
    { title: '全真模拟', hint: '严格计时，还原考场状态' },
    { title: '错题复盘', hint: '只看错题本，回顾高频失分点' },
    { title: '重点背诵', hint: '高频考点与模板反复背诵' },
  ],
};

/* ---------------- 时段安排 ---------------- */

// 一天分三段：早上（记忆类）、下午（练习类）、晚上（复盘类）
const SESSIONS = [
  { key: 'morning', start: 7 * 60 },
  { key: 'afternoon', start: 14 * 60 },
  { key: 'evening', start: 19 * 60 },
];

// 午休与晚饭，排时段时避开
const BREAKS = [
  [12 * 60, 13 * 60],
  [18 * 60, 18 * 60 + 30],
];

const SESSION_RULES = [
  { key: 'evening', re: /复习|回顾|总结|复盘|背诵|记忆|错题/ },
  { key: 'afternoon', re: /练习|真题|模拟|全真|专项|习题|训练|整卷/ },
];

function sessionOf(title, idx) {
  for (const r of SESSION_RULES) if (r.re.test(title)) return r.key;
  if (/晨读|朗读|早读|词汇|单词|长难句|语法|教材|笔记|预习/.test(title)) return 'morning';
  // 无明确语义时，前两块排早上，其余排下午，避免全挤在一个时段
  return idx < 2 ? 'morning' : 'afternoon';
}

function skipBreak(start, minutes) {
  let s = start;
  let guard = 0;
  while (guard++ < 4) {
    const hit = BREAKS.find(([bs, be]) => s < be && s + minutes > bs);
    if (!hit) break;
    s = hit[1];
  }
  return s;
}

const toHM = (mins) => {
  const m = Math.max(0, Math.min(23 * 60 + 30, mins));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** 按语义分时段，段内顺序累计，保证同一天任意两个任务时间不重叠 */
function layout(blocks) {
  const buckets = { morning: [], afternoon: [], evening: [] };
  blocks.forEach((b, i) => buckets[sessionOf(b.title, i)].push(b));

  const out = [];
  let prevEnd = 6 * 60;
  for (const { key, start } of SESSIONS) {
    let cursor = Math.max(start, prevEnd);
    for (const b of buckets[key]) {
      cursor = skipBreak(cursor, b.minutes);
      out.push({ ...b, start: cursor, end: cursor + b.minutes });
      cursor = out[out.length - 1].end;
    }
    prevEnd = Math.max(start, cursor);
  }
  return out.sort((a, b) => a.start - b.start);
}

/* ---------------- 任务分类 ---------------- */

const TYPE_RULES = [
  { type: '晨读', re: /晨读|朗读|早读/ },
  { type: '词汇', re: /词汇|单词/ },
  { type: '语法', re: /长难句|语法/ },
  { type: '听力', re: /听力/ },
  { type: '阅读', re: /阅读/ },
  { type: '写作', re: /写作|作文/ },
  { type: '翻译', re: /翻译/ },
  { type: '真题', re: /真题/ },
  { type: '模拟', re: /模拟|全真/ },
  { type: '背诵', re: /背诵|记忆/ },
  { type: '错题', re: /错题/ },
  { type: '练习', re: /练习|习题|专项/ },
  { type: '复习', re: /复习|回顾|总结|复盘/ },
];

function taskTypeOf(title) {
  for (const r of TYPE_RULES) if (r.re.test(title)) return r.type;
  return '学习';
}

/* ---------------- 导师骨架 ---------------- */

/** 把导师的 dailyStructure 拆成可执行的时段块 */
function parseDailyStructure(raw) {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(/→|->|\||、/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((seg) => {
      const m = seg.match(/(\d+)\s*分钟/);
      const minutes = m ? Number(m[1]) : null;
      const paren = seg.match(/[（(]([^）)]*)[）)]/);
      const rawHint = paren ? paren[1].trim() : '';
      // 括号里如果只是时长（如「（20分钟）」），不要当成提示，避免与 duration 重复
      const hint = /^\d+\s*分钟$/.test(rawHint) ? '' : rawHint;
      const title = seg
        .replace(/[（(][^）)]*[）)]/g, '')
        .replace(/\d+\s*分钟/g, '')
        .trim();
      return { title: title || seg, hint, minutes };
    });
}

/**
 * 阶段化骨架：
 * - 基础：导师原始骨架（记忆与理解为主）
 * - 强化：保留导师前段方法 + 真题限时 + 错题复盘
 * - 冲刺：全真模拟 + 错题复盘 + 高频背诵 + 导师特有方法
 * 保证「同考试不同导师」仍有差异，「不同阶段」任务确实不同。
 */
function blocksFromMentor(mentor, stageKind) {
  const parsed = parseDailyStructure(mentor?.planFeatures?.dailyStructure);
  const fallback = DEFAULT_BLOCKS[stageKind].map((b) => ({ ...b, minutes: null }));

  if (stageKind === 'base') return (parsed.length ? parsed : fallback).slice(0, 5);

  if (stageKind === 'strengthen') {
    const keep = (parsed.length ? parsed : fallback).slice(0, 3);
    return [
      ...keep,
      { title: '真题限时训练', hint: '按题型分组，限时完成，模拟真实节奏', minutes: null },
      { title: '错题复盘', hint: '只记录错误原因与修正动作，不抄题', minutes: null },
    ].slice(0, 6);
  }

  const method = (mentor?.planFeatures?.specialMethods || [])[0] || '';
  return [
    { title: '全真模拟', hint: '严格计时，完整做一套，还原考场状态', minutes: null },
    { title: '错题本复盘', hint: '只看错题，回顾高频失分点与易错陷阱', minutes: null },
    { title: '高频考点背诵', hint: '反复背诵，形成条件反射', minutes: null },
    {
      title: '弱项专项补强',
      hint: method ? String(method).replace(/^[^：:]{0,12}[：:]/, '').slice(0, 40) : '针对最薄弱的题型集中突破',
      minutes: null,
    },
  ];
}

function stageKindOf(name) {
  if (/冲刺|模考|押题/.test(name)) return 'sprint';
  if (/强化|提升|突破/.test(name)) return 'strengthen';
  return 'base';
}

/** 按考试阶段比例切分周数 */
function splitWeeks(stages, totalWeeks) {
  const entries = Object.entries(stages || {});
  if (!entries.length) {
    return [{ name: '学习阶段', focus: '', weeks: totalWeeks }];
  }
  const sum = entries.reduce((a, [, v]) => a + (v.ratio || 0), 0) || 1;
  const out = entries.map(([name, v]) => ({ name, focus: v.focus || '', weeks: 0 }));
  let assigned = 0;
  out.forEach((s, i) => {
    const raw = ((entries[i][1].ratio || 0) / sum) * totalWeeks;
    s.weeks = Math.max(1, Math.round(raw));
    assigned += s.weeks;
  });
  // 修正总数偏差：加时补到最短的阶段，减时从最长的阶段里减，避免出现 0 周
  let diff = totalWeeks - assigned;
  let guard = 0;
  while (diff !== 0 && guard++ < 200) {
    if (diff > 0) {
      const target = out.reduce((a, b) => (b.weeks < a.weeks ? b : a));
      target.weeks += 1;
      diff -= 1;
    } else {
      const longest = out.reduce((a, b) => (b.weeks > a.weeks ? b : a));
      if (longest.weeks > 1) {
        longest.weeks -= 1;
        diff += 1;
      } else break;
    }
  }
  return out.filter((s) => s.weeks > 0);
}

/**
 * 生成学习计划
 * @param {{mentorId:string, examId:string, config:{weeks:number,dailyMinutes:number,startDate?:string,level?:string,restDay?:number}}} input
 */
export function generatePlan({ mentorId, examId, config }) {
  const mentor = mentorById(mentorId);
  const exam = examById(examId);
  if (!mentor || !exam) throw new Error('导师或考试数据缺失');

  const weeks = Math.max(1, Math.min(26, Number(config.weeks) || 8));
  const dailyMinutes = Math.max(30, Math.min(600, Number(config.dailyMinutes) || 120));
  const startDate = config.startDate || todayKey();
  const restDay = Number.isFinite(config.restDay) ? config.restDay : 7; // 1=周一 … 7=周日
  const level = config.level || 'normal';
  const levelFactor = level === 'weak' ? 0.85 : level === 'strong' ? 1.15 : 1;

  const subjects = exam.subjects && exam.subjects.length ? exam.subjects : ['综合'];
  const areas = mentor.planFeatures?.emphasisAreas || [];
  const stageSplit = splitWeeks(exam.stages, weeks);

  let weekNo = 0;
  let taskSeq = 0;
  const phases = [];

  stageSplit.forEach((stage) => {
    const kind = stageKindOf(stage.name);
    const baseBlocks = blocksFromMentor(mentor, kind);
    const phase = { name: stage.name, focus: stage.focus, weeks: [] };

    for (let w = 0; w < stage.weeks; w++) {
      weekNo += 1;
      const week = { weekNumber: weekNo, phase: stage.name, days: [] };

      for (let d = 1; d <= 7; d++) {
        const date = addDays(startDate, (weekNo - 1) * 7 + (d - 1));
        const subject = subjects[(weekNo + d - 2) % subjects.length];
        const isRest = restDay >= 1 && restDay <= 7 ? d === restDay : false;

        if (isRest) {
          taskSeq += 1;
          week.days.push({
            day: d,
            date,
            rest: true,
            tasks: [
              {
                id: `t${taskSeq}`,
                timeSlot: '20:00-20:30',
                taskType: '复盘',
                content: '本周复盘：梳理完成情况，标记未完成任务与薄弱点',
                duration: '30分钟',
                tip: '休息日也要留一点「轻量回顾」，避免断档',
                subject: '综合',
                minutes: 30,
              },
            ],
          });
          continue;
        }

        // 周末（周六、周日）：工作日骨架 + 一块完整的限时训练，单独占足时长，不参与平均分配
        const isWeekend = d === 6 || d === 7;
        const blocks = baseBlocks.map((b) => ({ ...b }));
        if (isWeekend) {
          const wholeMinutes = Math.min(90, Math.max(45, Math.round(dailyMinutes * 0.5)));
          blocks.push({
            title: kind === 'sprint' ? '整卷模考' : '整块真题训练',
            hint: '一次做完整套，训练连续专注与节奏',
            minutes: wholeMinutes,
          });
        }

        const target = Math.round(dailyMinutes * levelFactor * (isWeekend ? 1.15 : 1));
        const explicit = blocks.reduce((a, b) => a + (b.minutes || 0), 0);
        const flexible = blocks.filter((b) => !b.minutes).length;
        const each = flexible ? Math.max(10, Math.round((target - explicit) / flexible)) : 0;

        const sized = blocks.map((b) => {
          const minutes = Math.max(5, Math.min(180, Math.round(b.minutes || each)));
          return { ...b, minutes };
        });

        const laid = layout(sized);
        const dayTasks = laid.map((b, i) => {
          const area = areas.length ? areas[(weekNo + i) % areas.length] : '';
          taskSeq += 1;
          return {
            id: `t${taskSeq}`,
            timeSlot: `${toHM(b.start)}-${toHM(b.end)}`,
            taskType: taskTypeOf(b.title),
            content: b.hint && b.hint !== b.title ? `${b.title}：${b.hint}` : b.title,
            duration: `${b.minutes}分钟`,
            tip: area && i === 0 ? `${mentor.name}强调：${area}` : '',
            subject,
            minutes: b.minutes,
          };
        });

        week.days.push({ day: d, date, rest: false, tasks: dayTasks });
      }
      phase.weeks.push(week);
    }
    phases.push(phase);
  });

  const allDays = phases.flatMap((p) => p.weeks.flatMap((w) => w.days));
  const totalTasks = allDays.reduce((a, d) => a + d.tasks.length, 0);
  const totalMinutes = allDays.reduce((a, d) => a + d.tasks.reduce((x, t) => x + t.minutes, 0), 0);

  return {
    id: `plan_${Date.now()}`,
    name: `${mentor.name} · ${exam.shortName} ${weeks}周计划`,
    mentorId: mentor.id,
    examId: exam.id,
    createdAt: new Date().toISOString(),
    config: { weeks, dailyMinutes, startDate, level, restDay },
    summary: {
      totalWeeks: phases.reduce((a, p) => a + p.weeks.length, 0),
      totalTasks,
      totalMinutes,
      endDate: allDays.length ? allDays[allDays.length - 1].date : startDate,
    },
    phases,
    progress: {},
  };
}

/** 取某天的任务（跨阶段查找） */
export function dayOf(plan, dateKey) {
  for (const p of plan.phases) {
    for (const w of p.weeks) {
      for (const d of w.days) {
        if (d.date === dateKey) return { ...d, weekNumber: w.weekNumber, phase: p.name };
      }
    }
  }
  return null;
}

export function allDays(plan) {
  return plan.phases.flatMap((p) =>
    p.weeks.flatMap((w) => w.days.map((d) => ({ ...d, weekNumber: w.weekNumber, phase: p.name })))
  );
}

export function flattenTasks(plan) {
  return allDays(plan).flatMap((d) => d.tasks.map((t) => ({ ...t, date: d.date, weekNumber: d.weekNumber })));
}

/* ---------------- 计划调整：跳过 / 顺延 ---------------- */

function findDay(plan, date) {
  for (const p of plan.phases) {
    for (const w of p.weeks) {
      for (const d of w.days) if (d.date === date) return d;
    }
  }
  return null;
}

/** 重新计算汇总字段（任务数、时长、结束日期） */
export function recalc(plan) {
  const days = allDays(plan);
  plan.summary = {
    ...(plan.summary || {}),
    totalWeeks: plan.phases.reduce((a, p) => a + p.weeks.length, 0),
    totalTasks: days.reduce((a, d) => a + d.tasks.length, 0),
    totalMinutes: days.reduce((a, d) => a + d.tasks.reduce((x, t) => x + (t.minutes || 0), 0), 0),
    endDate: days.length ? days[days.length - 1].date : plan.config.startDate,
  };
  return plan;
}

/** 跳过某天：清空当天任务，不计入完成率 */
export function skipDay(plan, date) {
  const next = structuredClone(plan);
  const day = findDay(next, date);
  if (!day) return plan;
  day.skipped = true;
  day.rest = true;
  day.tasks = [];
  return recalc(next);
}

/** 从某天起整体顺延一天（后续日期全部 +1） */
export function postponeFrom(plan, date) {
  const next = structuredClone(plan);
  for (const p of next.phases) {
    for (const w of p.weeks) {
      for (const d of w.days) {
        if (d.date >= date) d.date = addDays(d.date, 1);
      }
    }
  }
  if (date <= next.config.startDate) next.config.startDate = addDays(next.config.startDate, 1);
  return recalc(next);
}
