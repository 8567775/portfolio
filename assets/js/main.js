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
  const biliBar = doc.getElementById('biliBar');
  const biliToggle = doc.getElementById('biliToggle');
  const frame = doc.getElementById('biliFrame');
  const videoBox = video.parentElement;
  let currentCard = null;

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
  function clearHint() {
    const old = videoBox.querySelector('.video-hint');
    if (old) old.remove();
  }

  function showLocal(card) {
    const d = card.dataset;
    const posterEl = card.querySelector('.card-poster img');
    clearHint();
    videoBox.classList.remove('is-bili');
    frame.src = 'about:blank';
    video.poster = posterEl ? posterEl.currentSrc || posterEl.src : '';
    video.src = d.video;
    video.currentTime = 0;
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
    if (biliToggle) biliToggle.textContent = '切回 B 站播放';
  }

  function showBili(card) {
    const bvid = (card.dataset.bvid || '').trim();
    if (!bvid) return;
    clearHint();
    videoBox.classList.add('is-bili');
    video.pause();
    video.removeAttribute('src');
    video.load();
    frame.src = 'https://player.bilibili.com/player.html?bvid=' + encodeURIComponent(bvid) +
                '&page=1&high_quality=1&danmaku=0&autoplay=0';
    if (biliToggle) biliToggle.textContent = '切换到高清原片（GitHub）';
  }

  function openPlayer(card) {
    const d = card.dataset;
    lastFocus = doc.activeElement;
    currentCard = card;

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

    const bvid = (d.bvid || '').trim();
    if (biliBar) {
      biliBar.hidden = !bvid;
      if (bvid) {
        const bl = doc.getElementById('biliLink');
        if (bl) bl.href = 'https://www.bilibili.com/video/' + bvid + '/';
        if (biliToggle) biliToggle.textContent = '切换到高清原片（GitHub）';
      }
    }

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    doc.body.classList.add('is-locked');

    if (bvid) {
      showBili(card);
    } else if (d.video) {
      showLocal(card);
    } else {
      videoBox.classList.remove('is-bili');
      frame.src = 'about:blank';
      video.removeAttribute('src');
      video.load();
    }

    doc.querySelector('.modal-close').focus({ preventScroll: true });
  }

  function closePlayer() {
    if (!modal.classList.contains('is-open')) return;
    video.pause();
    frame.src = 'about:blank';
    videoBox.classList.remove('is-bili');
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    doc.body.classList.remove('is-locked');
    // 稍后清空，避免关闭动画中黑屏闪烁
    window.setTimeout(() => {
      if (!modal.classList.contains('is-open')) {
        video.removeAttribute('src');
        video.load();
        currentCard = null;
      }
    }, 380);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  if (biliToggle) {
    biliToggle.addEventListener('click', () => {
      if (!currentCard) return;
      if (videoBox.classList.contains('is-bili')) showLocal(currentCard);
      else showBili(currentCard);
    });
  }

  /* ---------- 视频无法解码时给出提示（如系统缺少 HEVC 解码器） ---------- */
  const videoWrap = video.parentElement;
  const hint = doc.createElement('p');
  hint.className = 'video-hint';
  hint.textContent = '视频暂时无法播放：请确认网络可访问 GitHub，或点击上方「切回 B 站播放」，也可换用 Microsoft Edge / Chrome 打开本页。';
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
