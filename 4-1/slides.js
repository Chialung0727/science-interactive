(() => {
  document.documentElement.classList.add('js');

  const STAGE_WIDTH = 1600;
  const STAGE_HEIGHT = 900;
  const stage = document.querySelector('#stage');
  const slides = [...document.querySelectorAll('.slide')];
  const current = document.querySelector('[data-current]');
  const total = document.querySelector('[data-total]');
  const stepStatus = document.querySelector('[data-step]');
  const progress = document.querySelector('[data-progress]');
  const notesDrawer = document.querySelector('#notes-drawer');
  const notesBody = document.querySelector('#notes-body');
  const notesTitle = document.querySelector('#notes-title');
  const notesLinkWrap = document.querySelector('#notes-link-wrap');
  const copyEduBtn = document.querySelector('#btn-copy-edu');
  const labBtn = document.querySelector('[data-action="lab"]');
  const labModal = document.querySelector('#lab-modal');
  const labFrame = document.querySelector('#lab-frame');
  const labModalTitle = document.querySelector('#lab-modal-title');
  let index = 0;
  const revealedCounts = slides.map(() => 0);

  if (!stage || slides.length === 0) return;

  const clamp = (value) => Math.max(0, Math.min(value, slides.length - 1));

  const slideIndexFromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const found = slides.findIndex((slide) => slide.dataset.slideId === id);
    return found >= 0 ? found : 0;
  };

  const openLabModal = () => {
    const active = slides[index];
    if (!active || !active.dataset.labSrc || !labModal || !labFrame) return;
    labFrame.src = active.dataset.labSrc;
    if (labModalTitle) labModalTitle.textContent = active.dataset.labLabel || '互動模擬實驗室';
    labModal.hidden = false;
  };

  const closeLabModal = () => {
    if (!labModal || !labFrame) return;
    labModal.hidden = true;
    labFrame.removeAttribute('src');
  };

  const syncNotes = () => {
    const active = slides[index];
    if (!active || !notesBody) return;
    if (notesTitle) notesTitle.textContent = `教師備註（P${String(index + 1).padStart(2, '0')}）`;
    notesBody.textContent = active.dataset.notes || '';
    if (copyEduBtn) {
      copyEduBtn.hidden = !active.dataset.edu;
      copyEduBtn.textContent = '複製本頁 e度提示詞';
    }
    if (labBtn) {
      labBtn.hidden = !active.dataset.labSrc;
      if (active.dataset.labLabel) labBtn.textContent = `互動模擬 (L)`;
    }
    if (notesLinkWrap) {
      notesLinkWrap.innerHTML = '';
      if (active.dataset.labSrc) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'notes-lab-link';
        btn.style.border = '0';
        btn.style.cursor = 'pointer';
        btn.textContent = active.dataset.labLabel || '開啟互動模擬';
        btn.addEventListener('click', openLabModal);
        notesLinkWrap.appendChild(btn);
      }
    }
  };

  const fragGroupsFor = (slideIndex) => {
    const frags = [...slides[slideIndex].querySelectorAll('.fragment')];
    const groups = [];
    const seen = new Map();
    frags.forEach((f) => {
      const key = f.dataset.fragGroup || String(groups.length);
      if (!seen.has(key)) {
        const arr = [];
        seen.set(key, arr);
        groups.push(arr);
      }
      seen.get(key).push(f);
    });
    return groups;
  };

  const syncFragments = (slideIndex) => {
    const groups = fragGroupsFor(slideIndex);
    const rev = Math.max(0, Math.min(revealedCounts[slideIndex], groups.length));
    revealedCounts[slideIndex] = rev;
    groups.forEach((grp, gIdx) => {
      const visible = gIdx < rev;
      grp.forEach((el) => {
        el.classList.toggle('is-revealed', visible);
        el.setAttribute('aria-hidden', String(!visible));
      });
    });
    if (slideIndex === index && stepStatus) {
      stepStatus.textContent = groups.length > 0 ? `· ${rev}/${groups.length}` : '';
    }
  };

  const render = (nextIndex, updateHash = true) => {
    index = clamp(nextIndex);
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === index;
      slide.classList.toggle('is-active', active);
      slide.hidden = !active;
      slide.setAttribute('aria-hidden', String(!active));
      syncFragments(slideIndex);
    });
    if (current) current.textContent = String(index + 1);
    if (total) total.textContent = String(slides.length);
    if (progress) progress.style.width = `${((index + 1) / slides.length) * 100}%`;
    if (updateHash) history.replaceState(null, '', `#${encodeURIComponent(slides[index].dataset.slideId)}`);
    syncNotes();
  };

  const advance = () => {
    const groups = fragGroupsFor(index);
    if (revealedCounts[index] < groups.length) {
      revealedCounts[index] += 1;
      syncFragments(index);
      return;
    }
    if (index < slides.length - 1) render(index + 1);
  };

  const retreat = () => {
    if (revealedCounts[index] > 0) {
      revealedCounts[index] -= 1;
      syncFragments(index);
      return;
    }
    if (index > 0) {
      const prev = index - 1;
      revealedCounts[prev] = fragGroupsFor(prev).length;
      render(prev);
    }
  };
  const toggleNotes = () => {
    if (!notesDrawer) return;
    notesDrawer.hidden = !notesDrawer.hidden;
  };

  const resize = () => {
    const scale = Math.min(innerWidth / STAGE_WIDTH, innerHeight / STAGE_HEIGHT);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  };

  const isInteractiveTarget = (target) =>
    Boolean(target.closest('a, button, input, textarea, select, [contenteditable="true"]'));

  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && labModal && !labModal.hidden) {
      event.preventDefault();
      closeLabModal();
      return;
    }
    if (isInteractiveTarget(event.target)) return;
    if (['ArrowRight', 'PageDown', ' '].includes(event.key)) {
      event.preventDefault();
      advance();
    } else if (['ArrowLeft', 'PageUp'].includes(event.key)) {
      event.preventDefault();
      retreat();
    } else if (event.key === 'Home') {
      event.preventDefault();
      render(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      render(slides.length - 1);
    } else if (event.key === 'n' || event.key === 'N') {
      event.preventDefault();
      toggleNotes();
    } else if ((event.key === 'l' || event.key === 'L') && slides[index]?.dataset.labSrc) {
      event.preventDefault();
      openLabModal();
    }
  });

  document.querySelector('[data-action="previous"]')?.addEventListener('click', retreat);
  document.querySelector('[data-action="next"]')?.addEventListener('click', advance);
  document.querySelector('[data-action="notes"]')?.addEventListener('click', toggleNotes);
  document.querySelector('[data-action="lab"]')?.addEventListener('click', openLabModal);
  document.querySelector('[data-action="close-lab"]')?.addEventListener('click', closeLabModal);
  copyEduBtn?.addEventListener('click', async () => {
    const edu = slides[index]?.dataset.edu || '';
    if (!edu) return;
    try {
      await navigator.clipboard.writeText(edu);
      copyEduBtn.textContent = '已複製 e度提示詞！';
      setTimeout(() => { copyEduBtn.textContent = '複製本頁 e度提示詞'; }, 1500);
    } catch {
      copyEduBtn.textContent = '請手動選取上方提示詞複製';
    }
  });
  document.querySelector('[data-action="fullscreen"]')?.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      console.warn('Unable to toggle fullscreen mode.', error);
    }
  });

  addEventListener('resize', resize);
  addEventListener('hashchange', () => render(slideIndexFromHash(), false));

  resize();
  render(slideIndexFromHash(), false);
})();
