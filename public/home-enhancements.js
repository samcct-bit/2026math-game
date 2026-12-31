import { NEW_UNITS } from './grade4-questions.js';

const UNITS = [
  { slug: 'large-numbers', icon: '🏙️', title: '一億以內的數' },
  { slug: 'multiplication', icon: '🎁', title: '整數的乘法' },
  { slug: 'angles', icon: '🧭', title: '角度' },
  { slug: 'division', icon: '🧺', title: '整數的除法' },
  { slug: 'kilometers', icon: '🚲', title: '公里' },
  NEW_UNITS.find(u=>u.slug==='review-one'),
  { slug: 'triangles', icon: '🔺', title: '認識三角形' },
  NEW_UNITS.find(u=>u.slug==='decimals'),
  NEW_UNITS.find(u=>u.slug==='operations'),
  { slug: 'fractions', icon: '🍕', title: '分數' },
  NEW_UNITS.find(u=>u.slug==='statistics'),
  NEW_UNITS.find(u=>u.slug==='review-two')
];

const app = document.querySelector('#app');
let activeSlug = UNITS[0].slug;
let requestId = 0;

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function rankingMarkup(rows) {
  if (!rows.length) {
    return '<div class="rank-empty"><span aria-hidden="true">🏆</span><p>目前還沒有挑戰數據，成為第一位登榜者吧！</p></div>';
  }
  return '<ol class="rank-list">' + rows.slice(0, 10).map((entry, index) => '<li><span class="rank">' + (index + 1) + '</span><span>' + esc(entry.classNo) + '・' + esc(entry.studentNo) + ' 號</span><span class="rank-score">' + entry.score + ' 分</span></li>').join('') + '</ol>';
}

function createRankingPanel() {
  const section = document.createElement('section');
  section.className = 'home-leaderboard';
  section.setAttribute('aria-labelledby', 'homeLeaderboardTitle');
  section.innerHTML = '<div class="dashboard-heading"><div><p class="eyebrow">班級挑戰雷達</p><h2 id="homeLeaderboardTitle">榮譽排行榜</h2><p>切換單元，看看自己與同學的挑戰成績。</p></div><button class="secondary refresh-ranking" id="homeRankRefresh" type="button">↻ 更新排名</button></div><div class="rank-tabs" role="tablist" aria-label="選擇排行榜單元"></div><div class="home-rank-panel" id="homeLeaderboard" aria-live="polite"></div>';
  const tabs = section.querySelector('.rank-tabs');
  UNITS.forEach((unit, index) => {
    const button = document.createElement('button');
    button.className = 'rank-tab' + (unit.slug === activeSlug ? ' active' : '');
    button.type = 'button';
    button.role = 'tab';
    button.setAttribute('aria-selected', String(unit.slug === activeSlug));
    button.dataset.rankUnit = unit.slug;
    button.innerHTML = '<span aria-hidden="true">' + unit.icon + '</span>' + unit.title;
    button.addEventListener('click', () => {
      activeSlug = unit.slug;
      section.querySelectorAll('.rank-tab').forEach((tab) => {
        const active = tab.dataset.rankUnit === activeSlug;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
      });
      loadRanking(section, activeSlug);
    });
    tabs.append(button);
  });
  section.querySelector('#homeRankRefresh').addEventListener('click', () => loadRanking(section, activeSlug));
  return section;
}

async function loadRanking(section, slug) {
  const unit = UNITS.find((item) => item.slug === slug) || UNITS[0];
  const panel = section.querySelector('#homeLeaderboard');
  const refresh = section.querySelector('#homeRankRefresh');
  const currentRequest = ++requestId;
  refresh.disabled = true;
  refresh.textContent = '↻ 更新中…';
  panel.innerHTML = '<div class="rank-loading"><span class="loading-dot" aria-hidden="true"></span>正在讀取「' + unit.title + '」排名…</div>';
  let rows = [];
  try {
    const response = await fetch('/api/scores?unit=' + encodeURIComponent(unit.slug));
    if (response.ok) rows = (await response.json()).scores || [];
  } catch {}
  if (!rows.length && !['triangles', 'fractions', ...NEW_UNITS.map(u=>u.slug)].includes(unit.slug)) {
    try { rows = JSON.parse(sessionStorage.getItem('scores:' + unit.slug) || '[]'); } catch { rows = []; }
  }
  if (currentRequest !== requestId || !section.isConnected) return;
  panel.innerHTML = '<div class="rank-panel-heading"><div><strong>' + unit.icon + ' ' + unit.title + '</strong><span>最高分前 10 名</span></div><span class="rank-sync">' + (rows.length ? '共 ' + rows.length + ' 筆' : '等待第一位挑戰者') + '</span></div>' + rankingMarkup(rows);
  refresh.disabled = false;
  refresh.textContent = '↻ 更新排名';
}


function addUnitBadges() {
  app.querySelectorAll('.unit-card').forEach((card) => {
    if (card.querySelector('.unit-badge')) return;
    const badge = document.createElement('span');
    badge.className = 'unit-badge';
    badge.textContent = '12 題 · 240 分';
    card.append(badge);
  });
}
function addHeroStats() {
  const hero = app.querySelector('.hero-copy');
  if (!hero || hero.querySelector('.hero-stat-strip')) return;
  const stats = document.createElement('div');
  stats.className = 'hero-stat-strip';
  stats.innerHTML = '<div><strong>' + UNITS.length + '</strong><span>座關卡島</span></div><div><strong>12</strong><span>題完成一局</span></div><div><strong>3</strong><span>次挑戰不重複</span></div>';
  hero.append(stats);
}

function initHomeEnhancements() {
  if (!app || !app.querySelector('.units-grid') || app.querySelector('.game-card')) return;
  addHeroStats();
  addUnitBadges();
  if (app.querySelector('.home-leaderboard')) return;
  const anchor = app.querySelector('.math-train-entry') || app.querySelector('.units-grid');
  if (!anchor || !anchor.parentNode) return;
  const section = createRankingPanel();
  anchor.parentNode.insertBefore(section, anchor.nextSibling);
  loadRanking(section, activeSlug);
}

if (app) {
  new MutationObserver(initHomeEnhancements).observe(app, { childList: true, subtree: true });
  initHomeEnhancements();
}
