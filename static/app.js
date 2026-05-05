/* =============================================================
   Dashboard Data Warehouse — Librairie
   Logique frontend : navigation, appels API, Chart.js
   ============================================================= */

'use strict';

// ── Palette de couleurs pour Chart.js ──────────────────────
const PALETTE = {
  purple:  'rgba(108, 99, 255, 0.85)',
  cyan:    'rgba(0, 212, 255, 0.85)',
  green:   'rgba(67, 233, 123, 0.85)',
  pink:    'rgba(255, 101, 132, 0.85)',
  yellow:  'rgba(246, 211, 101, 0.85)',
  violet:  'rgba(167, 139, 250, 0.85)',
  teal:    'rgba(56, 249, 215, 0.85)',
  orange:  'rgba(255, 165, 80, 0.85)',
};
const PALETTE_ARRAY = Object.values(PALETTE);

// ── Config Chart.js par défaut ─────────────────────────────
Chart.defaults.color = '#8892b0';
Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";

// Registre des instances Chart pour pouvoir les détruire avant recréation
const chartInstances = {};

// ── Utilitaires ────────────────────────────────────────────

function fmt(val, decimals = 0) {
  if (val == null) return '—';
  const n = parseFloat(val);
  if (isNaN(n)) return val;
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

function fmtEuro(val) {
  if (val == null) return '—';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'EUR', minimumFractionDigits: 2,
  }).format(parseFloat(val));
}

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`);
  return res.json();
}

function makeChart(canvasId, config) {
  if (chartInstances[canvasId]) {
    chartInstances[canvasId].destroy();
    delete chartInstances[canvasId];
  }
  const ctx = document.getElementById(canvasId);
  if (!ctx) return null;
  const chart = new Chart(ctx, config);
  chartInstances[canvasId] = chart;
  return chart;
}

function loading(el) {
  el.innerHTML = `<div class="loading-block"><span class="spinner"></span> Chargement…</div>`;
}
function error(el, msg) {
  el.innerHTML = `<div class="error-msg">⚠ ${msg}</div>`;
}

// ── Navigation ─────────────────────────────────────────────

function navigate(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');

  const nav = document.querySelector(`.nav-item[data-page="${pageId}"]`);
  if (nav) nav.classList.add('active');

  // Mise à jour du titre de la topbar
  const titles = {
    dashboard:   ['Tableau de bord',           'Vue d\'ensemble du Data Warehouse'],
    analyses:    ['Analyses Décisionnelles',    'Requêtes sur le schéma en étoile'],
    tables:      ['Tables du Data Warehouse',  'Données en temps réel depuis PostgreSQL'],
    architecture:['Architecture ETL',          'Pipeline BenETL → PostgreSQL'],
  };
  const [title, sub] = titles[pageId] || ['', ''];
  document.getElementById('topbar-title').textContent = title;
  document.getElementById('topbar-sub').textContent   = sub;

  // Charger la page si nécessaire
  loaders[pageId]?.();
}

// ── Indicateur de connexion BD ─────────────────────────────

async function checkDbStatus() {
  const dot  = document.getElementById('db-dot');
  const text = document.getElementById('db-status-text');
  try {
    await fetchJSON('/api/kpis');
    dot.className  = 'db-dot connected';
    text.textContent = 'PostgreSQL connecté';
  } catch {
    dot.className  = 'db-dot error';
    text.textContent = 'Erreur de connexion';
  }
}

// ── PAGE 1 : Tableau de bord ───────────────────────────────

let dashboardLoaded = false;

async function loadDashboard() {
  if (dashboardLoaded) return;
  dashboardLoaded = true;

  await Promise.all([
    loadKpis(),
    loadChartLivre(),
    loadChartVille(),
    loadChartTrimestre(),
    loadChartTopClients(),
  ]);
}

async function loadKpis() {
  try {
    const d = await fetchJSON('/api/kpis');
    document.getElementById('kpi-ca').textContent       = fmtEuro(d.ca_total);
    document.getElementById('kpi-unites').textContent   = fmt(d.unites_vendues);
    document.getElementById('kpi-livres').textContent   = fmt(d.nb_livres);
    document.getElementById('kpi-villes').textContent   = fmt(d.nb_villes);
  } catch (e) {
    console.error('KPIs:', e);
  }
}

async function loadChartLivre() {
  const wrap = document.getElementById('chart-livre-wrap');
  try {
    const data = await fetchJSON('/api/ca-par-livre');
    const labels = data.map(r => r.titre);
    const values = data.map(r => parseFloat(r.ca_total));
    makeChart('chart-livre', {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'CA (€)',
          data: values,
          backgroundColor: PALETTE_ARRAY.slice(0, labels.length),
          borderRadius: 6,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: {
          label: ctx => ' ' + fmtEuro(ctx.raw)
        }}},
        scales: {
          x: { grid: { display: false }, ticks: { maxRotation: 20 }},
          y: { grid: { color: 'rgba(255,255,255,0.05)' },
               ticks: { callback: v => fmtEuro(v) }},
        }
      }
    });
  } catch (e) { error(wrap, 'Impossible de charger le graphique'); }
}

async function loadChartVille() {
  const wrap = document.getElementById('chart-ville-wrap');
  try {
    const data = await fetchJSON('/api/ca-par-ville');
    const labels = data.map(r => r.ville);
    const values = data.map(r => parseFloat(r.ca_total));
    makeChart('chart-ville', {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: PALETTE_ARRAY,
          borderWidth: 2, borderColor: '#1a1d27',
          hoverOffset: 8,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'right', labels: { padding: 14, boxWidth: 12, font: { size: 11 } }},
          tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${fmtEuro(ctx.raw)}` }},
        }
      }
    });
  } catch (e) { error(wrap, 'Impossible de charger le graphique'); }
}

async function loadChartTrimestre() {
  const wrap = document.getElementById('chart-trim-wrap');
  try {
    const data = await fetchJSON('/api/ca-par-trim');
    const labels = data.map(r => `${r.annee} T${r.trimestre}`);
    const values = data.map(r => parseFloat(r.ca_total));
    makeChart('chart-trim', {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'CA (€)',
          data: values,
          borderColor: PALETTE.cyan,
          backgroundColor: 'rgba(0,212,255,0.12)',
          fill: true, tension: 0.4,
          pointBackgroundColor: PALETTE.cyan,
          pointRadius: 5, pointHoverRadius: 7,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: {
          label: ctx => ' ' + fmtEuro(ctx.raw)
        }}},
        scales: {
          x: { grid: { display: false }},
          y: { grid: { color: 'rgba(255,255,255,0.05)' },
               ticks: { callback: v => fmtEuro(v) }},
        }
      }
    });
  } catch (e) { error(wrap, 'Impossible de charger le graphique'); }
}

async function loadChartTopClients() {
  const wrap = document.getElementById('chart-clients-wrap');
  try {
    const data = await fetchJSON('/api/top-clients');
    const labels = data.map(r => r.nom);
    const values = data.map(r => parseFloat(r.ca_total));
    makeChart('chart-clients', {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'CA (€)',
          data: values,
          backgroundColor: PALETTE_ARRAY,
          borderRadius: 6, borderSkipped: false,
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { callbacks: {
          label: ctx => ' ' + fmtEuro(ctx.raw)
        }}},
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' },
               ticks: { callback: v => fmtEuro(v) }},
          y: { grid: { display: false }},
        }
      }
    });
  } catch (e) { error(wrap, 'Impossible de charger le graphique'); }
}

// ── PAGE 2 : Analyses décisionnelles ──────────────────────

let analysesLoaded = false;

async function loadAnalyses() {
  if (analysesLoaded) return;
  analysesLoaded = true;

  await Promise.all([
    loadTableLivre(),
    loadTableVille(),
    loadTableTrimestre(),
    loadTableTopClients(),
  ]);
}

function buildTable(cols, rows) {
  if (!rows.length) return '<div class="empty-msg">Aucune donnée</div>';
  const thead = `<thead><tr>${cols.map(c => `<th>${c.label}</th>`).join('')}</tr></thead>`;
  const tbody = rows.map(r => {
    const cells = cols.map(c => {
      let val = r[c.key];
      let cls = c.class || '';
      if (c.euro) { val = fmtEuro(val); cls += ' ca-cell'; }
      else if (c.num) { val = fmt(val); cls += ' num-cell'; }
      return `<td class="${cls.trim()}">${val ?? '—'}</td>`;
    }).join('');
    return `<tr>${cells}</tr>`;
  }).join('');
  return `<div class="table-scroll"><table>${thead}<tbody>${tbody}</tbody></table></div>`;
}

async function loadTableLivre() {
  const el = document.getElementById('tbl-livre');
  loading(el);
  try {
    const data = await fetchJSON('/api/ca-par-livre');
    document.getElementById('tbl-livre-count').textContent = `${data.length} livre(s)`;
    el.innerHTML = buildTable([
      { key: 'titre',          label: 'Titre' },
      { key: 'auteur',         label: 'Auteur' },
      { key: 'genre',          label: 'Genre' },
      { key: 'unites_vendues', label: 'Unités', num: true },
      { key: 'ca_total',       label: 'CA Total', euro: true },
    ], data);
  } catch (e) { error(el, e.message); }
}

async function loadTableVille() {
  const el = document.getElementById('tbl-ville');
  loading(el);
  try {
    const data = await fetchJSON('/api/ca-par-ville');
    document.getElementById('tbl-ville-count').textContent = `${data.length} ville(s)`;
    el.innerHTML = buildTable([
      { key: 'ville',          label: 'Ville' },
      { key: 'nb_clients',     label: 'Clients', num: true },
      { key: 'unites_vendues', label: 'Unités',  num: true },
      { key: 'ca_total',       label: 'CA Total', euro: true },
    ], data);
  } catch (e) { error(el, e.message); }
}

async function loadTableTrimestre() {
  const el = document.getElementById('tbl-trim');
  loading(el);
  try {
    const data = await fetchJSON('/api/ca-par-trim');
    document.getElementById('tbl-trim-count').textContent = `${data.length} période(s)`;
    el.innerHTML = buildTable([
      { key: 'annee',          label: 'Année',      num: true },
      { key: 'trimestre',      label: 'Trimestre',  num: true },
      { key: 'unites_vendues', label: 'Unités',     num: true },
      { key: 'ca_total',       label: 'CA Total', euro: true },
    ], data);
  } catch (e) { error(el, e.message); }
}

async function loadTableTopClients() {
  const el = document.getElementById('tbl-clients');
  loading(el);
  try {
    const data = await fetchJSON('/api/top-clients');
    document.getElementById('tbl-clients-count').textContent = `${data.length} client(s)`;
    el.innerHTML = buildTable([
      { key: 'nom',             label: 'Client' },
      { key: 'ville',           label: 'Ville' },
      { key: 'nb_achats',       label: 'Achats',  num: true },
      { key: 'unites_achetees', label: 'Unités',  num: true },
      { key: 'ca_total',        label: 'CA Total', euro: true },
    ], data);
  } catch (e) { error(el, e.message); }
}

// ── PAGE 3 : Tables du DW ──────────────────────────────────

let tablesLoaded = false;

async function loadTables() {
  if (tablesLoaded) return;
  tablesLoaded = true;

  const endpoints = [
    { id: 'tbl-staging',   url: '/api/staging',    count: 'cnt-staging' },
    { id: 'tbl-dim-livre', url: '/api/dim-livre',  count: 'cnt-dim-livre' },
    { id: 'tbl-dim-client',url: '/api/dim-client', count: 'cnt-dim-client' },
    { id: 'tbl-dim-temps', url: '/api/dim-temps',  count: 'cnt-dim-temps' },
    { id: 'tbl-faits',     url: '/api/faits',      count: 'cnt-faits' },
  ];
  await Promise.all(endpoints.map(async ({ id, url, count }) => {
    const el = document.getElementById(id);
    loading(el);
    try {
      const data = await fetchJSON(url);
      document.getElementById(count).textContent = `${data.length} ligne(s)`;
      if (!data.length) { el.innerHTML = '<div class="empty-msg">Aucune donnée</div>'; return; }
      const cols = Object.keys(data[0]).map(k => ({ key: k, label: k.toUpperCase() }));
      el.innerHTML = buildTable(cols, data);
    } catch (e) { error(el, e.message); }
  }));
}

// ── PAGE 4 : Architecture (statique) ──────────────────────

function loadArchitecture() { /* contenu statique, rien à charger */ }

// ── Rafraîchissement global ────────────────────────────────

function refreshAll() {
  dashboardLoaded = false;
  analysesLoaded  = false;
  tablesLoaded    = false;
  Object.values(chartInstances).forEach(c => c.destroy());
  Object.keys(chartInstances).forEach(k => delete chartInstances[k]);

  const currentPage = document.querySelector('.page.active')?.id?.replace('page-', '');
  if (currentPage) loaders[currentPage]?.();
}

// ── Table des chargeurs par page ───────────────────────────

const loaders = {
  dashboard:    loadDashboard,
  analyses:     loadAnalyses,
  tables:       loadTables,
  architecture: loadArchitecture,
};

// ── Initialisation ─────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  // Navigation
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => navigate(item.dataset.page));
  });

  // Bouton rafraîchir
  document.getElementById('refresh-btn').addEventListener('click', refreshAll);

  // Vérifier la connexion BD
  checkDbStatus();

  // Charger la page d'accueil
  navigate('dashboard');
});
