/* ============================================================
   梁子卿 · 作品集 交互脚本
   ============================================================ */
(function () {
  'use strict';

  const doc = document;
  const head = doc.getElementById('siteHead');
  const modal = doc.getElementById('playerModal');
  const video = doc.getElementById('modalVideo');
  const mTitle = doc.getElementById('modalTitle');
  const mMeta = doc.getElementById('modalMeta');
  const mDesc = doc.getElementById('modalDesc');
  const mTags = doc.getElementById('modalTags');
  const mPoints = doc.getElementById('modalPoints');
  const grid = doc.getElementById('workGrid');

  let lastFocus = null;

  /* ---------- 顶部导航状态 ---------- */
  const onScroll = () => {
    head.classList.toggle('is-stuck', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 入场动画 ---------- */
  const reveals = doc.querySelectorAll('.reveal, .skill-card');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- 导航高亮 ---------- */
  const navLinks = Array.from(doc.querySelectorAll('.nav a'));
  const sectionIds = navLinks.map((a) => a.getAttribute('href').slice(1));
  const sections = sectionIds
    .map((id) => doc.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const navIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) =>
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id)
        );
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => navIo.observe(s));
  }

  /* ---------- 作品筛选 ---------- */
  const chips = Array.from(doc.querySelectorAll('.filters .chip'));
  const cards = Array.from(grid.querySelectorAll('.card'));

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-selected', String(on));
      });
      const key = chip.dataset.filter;
      cards.forEach((card) => {
        const show = key === 'all' || card.dataset.engine === key;
        card.classList.toggle('is-hidden', !show);
        if (show) {
          card.classList.remove('is-in');
          // 重新触发一次入场，避免切换后空白
          requestAnimationFrame(() => card.classList.add('is-in'));
        }
      });
    });
  });

  /* ---------- 打开播放器 ---------- */
  function openPlayer(card) {
    const d = card.dataset;
    lastFocus = doc.activeElement;

    const descEl = card.querySelector('.card-desc');
    mTitle.textContent = d.title || '作品';
    mMeta.textContent = d.meta || '';
    mDesc.textContent = descEl ? descEl.textContent.trim() : '';

    mTags.innerHTML = '';
    (d.tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .forEach((t) => {
        const li = doc.createElement('li');
        li.textContent = t;
        mTags.appendChild(li);
      });

    mPoints.innerHTML = '';
    (d.points || '')
      .split('|')
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((p) => {
        const li = doc.createElement('li');
        li.textContent = p;
        mPoints.appendChild(li);
      });

    const posterEl = card.querySelector('.card-poster img');
    const bvid = (d.bvid || '').trim();
    const videoBox = video.parentElement;
    const frame = doc.getElementById('biliFrame');

    if (bvid) {
      // 优先用 B 站播放器：国内满速、自适应码率
      videoBox.classList.add('is-bili');
      const bl = doc.getElementById('biliLink');
      if (bl) bl.href = 'https://www.bilibili.com/video/' + bvid + '/';
      video.removeAttribute('src');
      video.load();
      frame.src = 'https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(bvid) +
                  '&page=1&high_quality=1&danmaku=0&autoplay=0';
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      doc.body.classList.add('is-locked');
      doc.querySelector('.modal-close').focus({ preventScroll: true });
      return;
    }

    videoBox.classList.remove('is-bili');
    frame.src = 'about:blank';
    video.poster = posterEl ? posterEl.currentSrc || posterEl.src : '';
    video.src = d.video;
    video.currentTime = 0;

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('is-locked');

    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
    doc.querySelector('.modal-close').focus({ preventScroll: true });
  }

  function closePlayer() {
    if (!modal.classList.contains('is-open')) return;
    video.pause();
    const frame = doc.getElementById('biliFrame');
    if (frame) frame.src = 'about:blank';
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    doc.body.classList.remove('is-locked');
    // 稍后清空，避免关闭动画中黑屏闪烁
    window.setTimeout(() => {
      if (!modal.classList.contains('is-open')) {
        video.removeAttribute('src');
        video.load();
      }
    }, 380);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- 视频无法解码时给出提示（如系统缺少 HEVC 解码器） ---------- */
  const videoWrap = video.parentElement;
  const hint = doc.createElement('p');
  hint.className = 'video-hint';
  hint.textContent = '视频暂时无法播放：请确认 videos 文件夹里的文件完整，或换用 Microsoft Edge / Chrome 打开本页。';
  video.addEventListener('error', () => {
    if (video.getAttribute('src') && !videoWrap.querySelector('.video-hint')) {
      videoWrap.appendChild(hint);
    }
  });
  video.addEventListener('loadeddata', () => {
    const old = videoWrap.querySelector('.video-hint');
    if (old) old.remove();
  });

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.card-hit');
    if (!btn) return;
    openPlayer(btn.closest('.card'));
  });

  modal.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) closePlayer();
  });

  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePlayer();
  });

  /* ---------- 页脚年份 ---------- */
  const y = doc.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- 卡片键盘：Enter / Space 由 button 原生处理 ---------- */
})();
