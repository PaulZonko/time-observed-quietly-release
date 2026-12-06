'use strict';

(() => {
  const { day } = quietTime;
  const hour = 3_600_000;
  const dateLabels = [...document.querySelectorAll('[data-date-value]')];
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const calendarRows = [...document.querySelectorAll('.calendar-row')].map(row => ({
    blocks: row.querySelector('.calendar-blocks'),
    meter: row.querySelector('meter')
  }));
  let previousEpoch;
  let previousOffset;
  function localTime(now) {
    return now.getHours() * hour + now.getMinutes() * 60_000 +
      now.getSeconds() * 1000 + now.getMilliseconds();
  }

  function updateCalendarRow(index, count, fillAt, elapsed, monthStartWeekday) {
    const { blocks, meter } = calendarRows[index];
    while (blocks.childElementCount > count) blocks.lastElementChild.remove();
    while (blocks.childElementCount < count) {
      const mark = document.createElement('span');
      const fill = document.createElement('span');
      mark.className = 'calendar-mark';
      fill.className = 'fill';
      mark.append(fill);
      blocks.append(mark);
    }
    for (const [position, block] of Array.from(blocks.children).entries()) {
      const progress = fillAt(position);
      const fill = Math.min(1, Math.max(0, progress));
      block.style.setProperty('--progress', fill);
      block.classList.toggle('is-complete', fill === 1);
      block.classList.toggle('is-present', progress >= 0 && progress < 1);
      if (monthStartWeekday !== undefined) {
        block.classList.toggle('starts-week', position > 0 && (monthStartWeekday + position) % 7 === 0);
      }
    }
    meter.value = elapsed;
  }

  function updateDisplay(date, milliseconds) {
    const dayFraction = milliseconds / day;
    const year = date.getFullYear();
    const month = date.getMonth();
    const monthDay = date.getDate();
    const monthLength = new Date(year, month + 1, 0).getDate();
    const suffix = monthDay >= 11 && monthDay <= 13
      ? 'th'
      : ({ 1: 'st', 2: 'nd', 3: 'rd' })[monthDay % 10] ?? 'th';
    const values = {
      weekday: weekdays[date.getDay()],
      day: String(monthDay).padStart(2, '0') + suffix,
      month: months[month]
    };
    for (const label of dateLabels) {
      const value = values[label.dataset.dateValue];
      if (label.textContent !== value) label.textContent = value;
    }
    const mondayIndex = (date.getDay() + 6) % 7;
    const time = date.getTime();
    // Local boundaries account for both calendar length and daylight-saving changes.
    const firstDay = new Date(year, month, 1);
    const monthStartWeekday = (firstDay.getDay() + 6) % 7;
    const monthStart = firstDay.getTime();
    const monthEnd = new Date(year, month + 1, 1).getTime();
    const monthProgress = (time - monthStart) / (monthEnd - monthStart);
    const yearStart = new Date(year, 0, 1).getTime();
    const yearEnd = new Date(year + 1, 0, 1).getTime();
    updateCalendarRow(0, 7, position => mondayIndex + dayFraction - position, (mondayIndex + dayFraction) / 7);
    updateCalendarRow(1, monthLength, position => monthDay - 1 + dayFraction - position, monthProgress, monthStartWeekday);
    updateCalendarRow(2, 12, position => month + monthProgress - position, (time - yearStart) / (yearEnd - yearStart));
  }

  const refresh = quietTime.schedule(reconcile => {
    const now = Date.now();
    const date = new Date(now);
    const offset = date.getTimezoneOffset();
    const value = localTime(date);
    const jump = now < previousEpoch || now - previousEpoch >= 2000 || offset !== previousOffset;
    quietTime.render(value, reconcile || jump, {
      showProgress: true,
      showStaticProgress: true,
      rate: 1
    });
    updateDisplay(date, value);
    previousEpoch = now;
    previousOffset = offset;
    return 1000 - value % 1000;
  });

  refresh(true);
})();
