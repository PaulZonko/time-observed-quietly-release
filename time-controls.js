'use strict';

(() => {
  const page = document.documentElement;
  const labelsButton = document.querySelector('#show-labels');
  const pageInfo = document.querySelector('.observed-info');
  const infoButton = document.querySelector('#info-button');
  const infoNote = document.querySelector('#info-note');
  const measured = page.classList.contains('measured');
  const labelsPreference = measured ? 'quietlyexisting.measured.showLabels' : 'quietlyexisting.observed.showLabels';
  const valueDescription = measured ? 'elapsed time values' : 'time and date values';
  let infoPinned = false;

  function setLabelsVisible(visible) {
    page.classList.toggle('layer-labels-hidden', !visible);
    labelsButton.setAttribute('aria-pressed', String(visible));
    const label = (visible ? 'Hide ' : 'Show ') + valueDescription;
    labelsButton.setAttribute('aria-label', label);
    labelsButton.dataset.tooltip = label;
  }

  try {
    setLabelsVisible(localStorage.getItem(labelsPreference) !== 'false');
  } catch {
    // The markup defaults to visible labels when storage is unavailable.
  }

  labelsButton.addEventListener('click', () => {
    const visible = labelsButton.getAttribute('aria-pressed') === 'false';
    setLabelsVisible(visible);
    try {
      localStorage.setItem(labelsPreference, String(visible));
    } catch {
      // The current page can still toggle labels when storage is unavailable.
    }
  });

  function showInfo(open) {
    infoNote.hidden = !open;
    infoButton.setAttribute('aria-expanded', String(open));
  }

  pageInfo.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') showInfo(true);
  });

  pageInfo.addEventListener('pointerleave', () => {
    if (!infoPinned && document.activeElement !== infoNote) showInfo(false);
  });

  infoButton.addEventListener('click', () => {
    infoPinned = !infoPinned;
    showInfo(infoPinned);
  });

  document.addEventListener('click', event => {
    if (!infoNote.hidden && !pageInfo.contains(event.target)) {
      infoPinned = false;
      showInfo(false);
    }
  });

  const tooltipButtons = [...document.querySelectorAll('button[data-tooltip]')];
  for (const button of tooltipButtons) {
    button.addEventListener('pointerenter', () => button.classList.remove('tooltip-dismissed'));
    button.addEventListener('focus', () => button.classList.remove('tooltip-dismissed'));
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const button of tooltipButtons) {
      if (button.matches(':hover, :focus-visible')) button.classList.add('tooltip-dismissed');
    }
    if (!infoNote.hidden) {
      if (document.activeElement === infoNote) infoButton.focus();
      infoPinned = false;
      showInfo(false);
    }
  });
})();
