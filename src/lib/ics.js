// 日历导出：沿用原版 ICS 方案（VCALENDAR + Asia/Shanghai + 提前30分钟提醒）
// 仅改为按计划真实日期写入，并跳过已经过去的日期。

import { todayKey } from './date.js';

const esc = (s = '') =>
  String(s)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

function fold(line) {
  // RFC5545：每行不超过 75 字节，超出折行
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out = [];
  let cur = '';
  let curLen = 0;
  for (const ch of line) {
    const l = new TextEncoder().encode(ch).length;
    if (curLen + l > 73) {
      out.push(cur);
      cur = ' ' + ch;
      curLen = 1 + l;
    } else {
      cur += ch;
      curLen += l;
    }
  }
  if (cur) out.push(cur);
  return out.join('\r\n');
}

const stamp = (dateKey, hour) =>
  `${dateKey.replace(/-/g, '')}T${String(hour).padStart(2, '0')}0000`;

function startHour(timeSlot) {
  const m = /^(\d{1,2}):(\d{2})/.exec(timeSlot || '');
  return m ? Number(m[1]) : 9;
}

export function buildICS(plan) {
  const today = todayKey();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//StudyMentor//CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(plan.name)}`,
    'X-WR-CALDESC:学习导师计划自动生成',
    'X-WR-TIMEZONE:Asia/Shanghai',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Shanghai',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0800',
    'TZOFFSETTO:+0800',
    'TZNAME:CST',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];

  let seq = 0;
  for (const phase of plan.phases) {
    for (const week of phase.weeks) {
      for (const day of week.days) {
        if (day.date < today) continue;
        for (const t of day.tasks) {
          seq += 1;
          const h = startHour(t.timeSlot);
          const endH = h + Math.max(1, Math.round((t.minutes || 60) / 60));
          const uid = `study-${plan.id}-${seq}@studymentor.app`;
          const summary = `📚 ${t.taskType}: ${t.content.length > 30 ? t.content.slice(0, 30) + '...' : t.content}`;
          const desc = [
            `📋 任务类型: ${t.taskType}`,
            `⏰ 时间段: ${t.timeSlot}`,
            `🕐 预计时长: ${t.duration}`,
            t.tip ? `💡 提示: ${t.tip}` : '',
            '',
            `📖 ${plan.name}`,
            `第${week.weekNumber}周 · ${phase.name}`,
          ]
            .filter(Boolean)
            .join('\n');

          lines.push('BEGIN:VEVENT');
          lines.push(`UID:${uid}`);
          lines.push(`DTSTAMP:${stamp(today, 0)}Z`);
          lines.push(`DTSTART;TZID=Asia/Shanghai:${stamp(day.date, h)}`);
          lines.push(`DTEND;TZID=Asia/Shanghai:${stamp(day.date, endH)}`);
          lines.push(`SUMMARY:${esc(summary)}`);
          lines.push(`DESCRIPTION:${esc(desc)}`);
          lines.push('BEGIN:VALARM');
          lines.push('TRIGGER:-PT30M');
          lines.push('ACTION:DISPLAY');
          lines.push(`DESCRIPTION:${esc(summary)}`);
          lines.push('END:VALARM');
          lines.push('END:VEVENT');
        }
      }
    }
  }

  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n');
}

export function downloadICS(plan) {
  const text = buildICS(plan);
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${plan.name.replace(/[\\/:*?"<>|\s]/g, '_')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return text;
}

/** 纯文本任务清单，方便粘贴到微信/备忘录 */
export function buildText(plan) {
  const today = todayKey();
  const out = [`${plan.name}`, ''];
  for (const phase of plan.phases) {
    out.push(`【${phase.name}】`);
    for (const week of phase.weeks) {
      out.push(`第 ${week.weekNumber} 周`);
      for (const day of week.days) {
        if (day.date < today) continue;
        out.push(`  ${day.date} ${day.tasks.map((t) => `${t.timeSlot} ${t.content}`).join('；')}`);
      }
    }
    out.push('');
  }
  return out.join('\n');
}
