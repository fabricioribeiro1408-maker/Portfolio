/* ================================================================
   playground.js — AI Dashboard Playground
   Integração DeepSeek (via proxy), importação CSV, renderização
   segura do dashboard, tela cheia e tutorial.
   ================================================================ */
(function () {
  'use strict';

  /* ── Config ──────────────────────────────────────────── */
  const API_URL = 'https://deepseek-proxy.fabricioribeiro1408.workers.dev';
  const RATE_LIMIT_MS = 60000;
  const REQUEST_TIMEOUT_MS = 90000;
  const MAX_CSV_ROWS = 200;          // linhas de dados enviadas à IA
  const MAX_CSV_CHARS = 20000;
  const MAX_CSV_FILE_BYTES = 1024 * 1024;
  const RATE_KEY = 'pg-last-gen';

  /* ── Estado ──────────────────────────────────────────── */
  let csvData = null;
  let inFlight = null;     // AbortController da requisição em andamento
  let lastDashboard = null; // último dashboard (para exportar)

  /* ── DOM ─────────────────────────────────────────────── */
  const $ = (id) => document.getElementById(id);
  const $model = $('pg-model');
  const $temp = $('pg-temp');
  const $tempDisp = $('pg-temp-display');
  const $tempLabel = $('pg-temp-label');
  const $send = $('pg-send');
  const $clear = $('pg-clear');
  const $demo = $('pg-demo');
  const $input = $('pg-input');
  const $chat = $('pg-chat');
  const $empty = $('pg-empty');
  const $dashboard = $('pg-dashboard');
  const $dashCont = $('pg-dash-content');
  const $dashModel = $('pg-dash-model');
  const $fullscreen = $('pg-fullscreen');
  const $export = $('pg-export');
  const $status = $('pg-status');
  const $csvZone = $('csv-zone');
  const $csvFile = $('csv-file');
  const $csvText = $('csv-zone-text');
  const $gallery = $('pg-gallery-grid');
  if (!$send || !$input || !$dashCont) return;

  const CSV_PLACEHOLDER = 'Arraste um CSV aqui ou clique para importar';

  /* ── Helpers ─────────────────────────────────────────── */
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function setStatus(msg, isError) {
    $status.textContent = msg;
    $status.classList.toggle('is-error', !!isError);
  }

  const BADGES = ['ok', 'warn', 'bad'];
  const badgeOf = (b) => (BADGES.indexOf(b) >= 0 ? b : '');
  const str = (v) => (v == null ? '' : String(v));

  function getLastGen() {
    try { return parseInt(sessionStorage.getItem(RATE_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function setLastGen(t) {
    try { sessionStorage.setItem(RATE_KEY, String(t)); } catch (e) { /* ignore */ }
  }

  /* ── 1. Temperatura ──────────────────────────────────── */
  $temp.addEventListener('input', () => {
    $tempDisp.textContent = $temp.value;
    $tempLabel.textContent = $temp.value;
  });

  /* ── 2. Exemplos de entrada ──────────────────────────── */
  const EXAMPLES = {
    portfolio: 'Carteira de 8 clientes Enterprise: Acme Corp (Health Score: 92, NPS: 9, MRR: R$45k, risco: baixo), TechFlow (HS: 67, NPS: 6, MRR: R$82k, risco: alto - 3 tickets críticos abertos), GlobalNet (HS: 88, NPS: 8, MRR: R$120k, risco: medio), DataPrime (HS: 45, NPS: 4, MRR: R$35k, risco: critico - sem login há 30 dias), CloudBase (HS: 95, NPS: 10, MRR: R$200k, risco: baixo), NetSecure (HS: 73, NPS: 7, MRR: R$55k, risco: medio), InfoTech (HS: 81, NPS: 8, MRR: R$90k, risco: baixo), SmartOps (HS: 58, NPS: 5, MRR: R$42k, risco: alto)',
    sla: 'SLA do ultimo trimestre: Janeiro - 847 tickets, 812 dentro do SLA (95.9%), MTTR 14min. Fevereiro - 923 tickets, 901 dentro do SLA (97.6%), MTTR 11min. Marco - 1102 tickets, 1058 dentro do SLA (96.0%), MTTR 13min. Categorias criticas: Rede (32%), Sistema (28%), Acesso (22%), Outros (18%). Meta SLA: 95%.',
    equipe: 'Performance da equipe de suporte - Q1 2026: Ana (342 tickets, CSAT 4.8, tempo médio 12min, resolução 1o contato 89%), Carlos (298 tickets, CSAT 4.6, tempo médio 15min, resolução 1o contato 82%), Marina (376 tickets, CSAT 4.9, tempo médio 10min, resolução 1o contato 93%), Pedro (315 tickets, CSAT 4.3, tempo médio 18min, resolução 1o contato 75%), Julia (401 tickets, CSAT 4.7, tempo médio 11min, resolução 1o contato 88%)'
  };

  document.querySelectorAll('.pg-example-btn[data-example]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const text = EXAMPLES[btn.getAttribute('data-example')];
      if (text) { $input.value = text; $input.focus(); }
    });
  });

  /* ── 3. Dashboards de demonstração (offline) ─────────── */
  const DEMOS = {
    portfolio: {
      title: 'Dashboard - Carteira Enterprise Q1',
      kpis: [
        { value: '8', label: 'Clientes Ativos' },
        { value: 'R$669k', label: 'MRR Total' },
        { value: '74.9', label: 'Health Score Médio' },
        { value: '3', label: 'Contas em Risco' }
      ],
      chart: {
        type: 'bar', title: 'Health Score por Cliente',
        items: [
          { label: 'CloudBase', value: 95, max: 100, badge: 'ok', badgeText: 'Saudável' },
          { label: 'Acme', value: 92, max: 100, badge: 'ok', badgeText: 'Saudável' },
          { label: 'GlobalNet', value: 88, max: 100, badge: 'ok', badgeText: 'Estável' },
          { label: 'InfoTech', value: 81, max: 100, badge: 'ok', badgeText: 'Estável' },
          { label: 'NetSecure', value: 73, max: 100, badge: 'warn', badgeText: 'Atenção' },
          { label: 'TechFlow', value: 67, max: 100, badge: 'warn', badgeText: 'Risco' },
          { label: 'SmartOps', value: 58, max: 100, badge: 'bad', badgeText: 'Crítico' },
          { label: 'DataPrime', value: 45, max: 100, badge: 'bad', badgeText: 'Crítico' }
        ]
      },
      table: {
        headers: ['Cliente', 'MRR', 'NPS', 'Status'],
        rows: [
          ['CloudBase', 'R$200k', '10', { badge: 'ok', text: 'Saudável' }],
          ['Acme Corp', 'R$45k', '9', { badge: 'ok', text: 'Saudável' }],
          ['GlobalNet', 'R$120k', '8', { badge: 'ok', text: 'Estável' }],
          ['TechFlow', 'R$82k', '6', { badge: 'warn', text: 'Risco' }],
          ['DataPrime', 'R$35k', '4', { badge: 'bad', text: 'Crítico' }]
        ]
      },
      notes: [{
        title: 'Alerta Estratégico',
        text: 'DataPrime sem login há 30 dias e TechFlow com 3 tickets críticos exigem intervenção imediata. Recomendação: agendar health check com ambos esta semana.'
      }]
    },
    sla: {
      title: 'Dashboard - Análise de SLA Trimestral',
      kpis: [
        { value: '96.5%', label: 'SLA Médio' },
        { value: '2.872', label: 'Tickets' },
        { value: '12.7min', label: 'MTTR Médio' },
        { value: '95%', label: 'Meta de SLA' }
      ],
      chart: {
        type: 'bar', title: 'SLA por mês (%)',
        items: [
          { label: 'Janeiro', value: 95.9, max: 100, badge: 'ok', badgeText: 'Na meta' },
          { label: 'Fevereiro', value: 97.6, max: 100, badge: 'ok', badgeText: 'Na meta' },
          { label: 'Março', value: 96.0, max: 100, badge: 'ok', badgeText: 'Na meta' }
        ]
      },
      table: {
        headers: ['Mês', 'Tickets', 'Dentro do SLA', 'MTTR'],
        rows: [
          ['Janeiro', '847', '812', '14min'],
          ['Fevereiro', '923', '901', '11min'],
          ['Março', '1.102', '1.058', '13min']
        ]
      },
      notes: [{
        title: 'Leitura do trimestre',
        text: 'Todos os meses ficaram acima da meta de 95%. Março teve o maior volume (1.102 tickets) e manteve SLA de 96,0%. Rede (32%) e Sistema (28%) concentram 60% das categorias críticas e são o foco para reduzir o MTTR.'
      }]
    },
    equipe: {
      title: 'Dashboard - Performance da Equipe Q1',
      kpis: [
        { value: '1.732', label: 'Tickets' },
        { value: '4.66', label: 'CSAT Médio' },
        { value: '85.4%', label: 'FCR Médio' },
        { value: '5', label: 'Analistas' }
      ],
      chart: {
        type: 'bar', title: 'Resolução no 1º contato (%)',
        items: [
          { label: 'Marina', value: 93, max: 100, badge: 'ok', badgeText: 'Excelente' },
          { label: 'Ana', value: 89, max: 100, badge: 'ok', badgeText: 'Bom' },
          { label: 'Julia', value: 88, max: 100, badge: 'ok', badgeText: 'Bom' },
          { label: 'Carlos', value: 82, max: 100, badge: 'warn', badgeText: 'Atenção' },
          { label: 'Pedro', value: 75, max: 100, badge: 'bad', badgeText: 'Prioridade' }
        ]
      },
      table: {
        headers: ['Analista', 'Tickets', 'CSAT', 'Tempo médio', 'FCR'],
        rows: [
          ['Julia', '401', '4.7', '11min', '88%'],
          ['Marina', '376', '4.9', '10min', '93%'],
          ['Ana', '342', '4.8', '12min', '89%'],
          ['Pedro', '315', '4.3', '18min', { badge: 'bad', text: '75%' }],
          ['Carlos', '298', '4.6', '15min', { badge: 'warn', text: '82%' }]
        ]
      },
      notes: [{
        title: 'Oportunidade de coaching',
        text: 'Pedro tem o menor CSAT (4.3), o maior tempo médio (18min) e o menor FCR (75%). Sugestão: acompanhar atendimentos com Marina, que combina o menor tempo médio (10min) com o maior CSAT (4.9).'
      }]
    }
  };

  $demo.addEventListener('click', () => {
    addMsg('assistant', 'Dashboard de demonstração carregado.');
    renderDashboard(DEMOS.portfolio, 'demo');
  });

  /* ── 4. Galeria ──────────────────────────────────────── */
  const GALLERY = [
    { key: 'portfolio', title: 'Carteira Enterprise Q1', kpis: [0, 1, 2] },
    { key: 'sla', title: 'Análise SLA Trimestral', kpis: [0, 1, 2] },
    { key: 'equipe', title: 'Performance Equipe Q1', kpis: [0, 1, 2] }
  ];

  function buildGallery() {
    if (!$gallery) return;
    $gallery.textContent = '';
    GALLERY.forEach((g) => {
      const demo = DEMOS[g.key];
      const card = el('button', 'pg-gallery-card');
      card.type = 'button';
      card.appendChild(el('div', 'pg-gallery-title', g.title));
      const row = el('div', 'pg-gallery-kpis');
      g.kpis.forEach((i) => {
        const k = demo.kpis[i];
        const box = el('div', 'pg-gallery-kpi');
        box.appendChild(el('b', null, k.value));
        box.appendChild(el('small', null, k.label));
        row.appendChild(box);
      });
      card.appendChild(row);
      card.addEventListener('click', () => {
        addMsg('assistant', 'Dashboard de demonstração carregado.');
        renderDashboard(demo, 'demo');
      });
      $gallery.appendChild(card);
    });
  }
  buildGallery();

  /* ── 5. Chamada à API ────────────────────────────────── */
  const SYSTEM_PROMPT = 'Você é um especialista em visualização de dados e dashboards de Customer Success. '
    + 'Analise os dados fornecidos e retorne APENAS um JSON válido (sem markdown, sem texto extra) com esta estrutura exata: '
    + '{"title":"string","kpis":[{"value":"string","label":"string"}],'
    + '"chart":{"type":"bar","title":"string","items":[{"label":"string","value":number,"max":number,"badge":"ok|warn|bad","badgeText":"string"}]},'
    + '"table":{"headers":["string"],"rows":[["string" ou {"badge":"ok|warn|bad","text":"string"}]]},'
    + '"notes":[{"title":"string","text":"string"}]}'
    + '\nRetorne SOMENTE o JSON. Sem explicações, sem blocos de código.';

  function buildPromptText() {
    const text = ($input.value || '').trim();
    if (csvData && text) return 'Dados CSV importados:\n' + csvData + '\n\nInstrução do usuário: ' + text;
    if (csvData) return 'Analise os seguintes dados CSV e gere um dashboard estratégico com KPIs, gráfico e tabela:\n' + csvData;
    return text;
  }

  /** Extrai o primeiro objeto JSON da resposta (tolera cercas de código e texto extra). */
  function extractJSON(raw) {
    let text = str(raw).replace(/```(?:json)?/gi, '').trim();
    const a = text.indexOf('{');
    const b = text.lastIndexOf('}');
    if (a === -1 || b <= a) throw new Error('sem JSON');
    return JSON.parse(text.slice(a, b + 1));
  }

  /** Garante a forma esperada para evitar erros de renderização com respostas imprevisíveis. */
  function normalize(d) {
    if (!d || typeof d !== 'object') return null;
    const out = { title: str(d.title) };
    out.kpis = (Array.isArray(d.kpis) ? d.kpis : [])
      .filter((k) => k && typeof k === 'object')
      .slice(0, 8)
      .map((k) => ({ value: str(k.value), label: str(k.label) }));

    const items = d.chart && Array.isArray(d.chart.items) ? d.chart.items : [];
    out.chart = {
      title: d.chart ? str(d.chart.title) : '',
      items: items.filter((i) => i && typeof i === 'object').slice(0, 20).map((i) => ({
        label: str(i.label),
        value: Number(i.value) || 0,
        max: Number(i.max) || 0,
        badge: badgeOf(i.badge),
        badgeText: str(i.badgeText)
      }))
    };

    const t = d.table || {};
    const headers = Array.isArray(t.headers) ? t.headers.map(str) : [];
    const rows = Array.isArray(t.rows) ? t.rows : [];
    out.table = {
      headers: headers.slice(0, 8),
      rows: rows.filter(Array.isArray).slice(0, 30).map((r) => r.slice(0, 8).map((c) => (
        c && typeof c === 'object' ? { badge: badgeOf(c.badge), text: str(c.text) } : str(c)
      )))
    };

    out.notes = (Array.isArray(d.notes) ? d.notes : [])
      .filter((n) => n && typeof n === 'object')
      .slice(0, 6)
      .map((n) => ({ title: str(n.title), text: str(n.text) }));

    const hasContent = out.kpis.length || out.chart.items.length || out.table.rows.length || out.notes.length;
    return hasContent ? out : null;
  }

  function callAPI() {
    if (inFlight) return; // evita requisições duplicadas (Enter / duplo clique)
    const elapsed = Date.now() - getLastGen();
    if (elapsed < RATE_LIMIT_MS) {
      setStatus('Aguarde ' + Math.ceil((RATE_LIMIT_MS - elapsed) / 1000) + ' segundos para gerar outro dashboard.', true);
      return;
    }

    const prompt = buildPromptText();
    if (!prompt) {
      setStatus('Digite ou importe dados para gerar o dashboard.', true);
      return;
    }

    addMsg('user', $input.value.trim() || (csvData ? '[CSV importado]' : ''));

    $send.disabled = true;
    $send.textContent = 'Gerando...';
    setStatus('Conectando ao DeepSeek...');

    const model = $model.value;
    const body = {
      model: model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ],
      temperature: parseFloat($temp.value),
      max_tokens: 4096
    };

    const controller = new AbortController();
    inFlight = controller;
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, REQUEST_TIMEOUT_MS);

    fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    })
      .then((res) => {
        if (!res.ok) {
          return res.text().then((t) => { throw new Error(res.status === 429 ? 'Muitas requisições no momento. Aguarde um instante e tente de novo.' : 'O servidor respondeu com erro ' + res.status + '. Tente novamente em instantes.'); });
        }
        return res.json();
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setLastGen(Date.now());
        const content = data && data.choices && data.choices[0] && data.choices[0].message
          ? data.choices[0].message.content || '' : '';

        let parsed;
        try {
          parsed = normalize(extractJSON(content));
        } catch (e) {
          parsed = null;
        }
        if (!parsed) {
          addMsg('assistant', 'Não consegui interpretar a resposta da IA como um dashboard. Tente descrever os dados com mais detalhes (números, nomes e períodos).');
          setStatus('Erro ao interpretar a resposta.', true);
          return;
        }
        addMsg('assistant', 'Dashboard gerado com sucesso.');
        renderDashboard(parsed, model);
        setStatus('Dashboard gerado.');
      })
      .catch((err) => {
        if (err && err.name === 'AbortError' && !timedOut) return; // cancelado por "Limpar"
        const msg = err && err.name === 'AbortError'
          ? 'A requisição demorou demais e foi cancelada. Tente novamente com uma entrada menor.'
          : (err instanceof TypeError ? 'Sem conexão com o servidor. Verifique sua internet e tente novamente.'
          : 'Erro: ' + (err && err.message ? err.message : 'falha na requisição'));
        addMsg('assistant', msg);
        setStatus('Falha na requisição.', true);
      })
      .finally(() => {
        clearTimeout(timer);
        if (inFlight === controller) inFlight = null;
        $send.disabled = false;
        $send.textContent = 'Gerar ↗';
      });
  }

  $send.addEventListener('click', callAPI);
  $input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      callAPI();
    }
  });

  /* ── 6. CSV ──────────────────────────────────────────── */
  function loadCSV(text) {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) { setStatus('O arquivo CSV está vazio.', true); return; }

    const header = lines[0];
    let rows = lines.slice(1);
    let truncated = false;
    if (rows.length > MAX_CSV_ROWS) { rows = rows.slice(0, MAX_CSV_ROWS); truncated = true; }
    let out = [header].concat(rows).join('\n');
    if (out.length > MAX_CSV_CHARS) {
      out = out.slice(0, MAX_CSV_CHARS);
      out = out.slice(0, Math.max(out.lastIndexOf('\n'), 0) || out.length); // não corta linha no meio
      truncated = true;
    }

    csvData = out;
    const count = Math.max(out.split('\n').length - 1, 0);
    $csvText.textContent = 'CSV carregado (' + count + ' linhas). Clique para trocar.';
    $csvZone.classList.add('is-loaded');
    setStatus(truncated
      ? 'CSV grande: enviando apenas as primeiras ' + count + ' linhas à IA.'
      : '');
  }

  function handleFile(file) {
    if (!file || !/\.csv$/i.test(file.name)) {
      setStatus('Apenas arquivos .csv são aceitos.', true);
      return;
    }
    if (file.size > MAX_CSV_FILE_BYTES) {
      setStatus('O arquivo é muito grande (máx. 1 MB). Use um CSV menor.', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => loadCSV(String(e.target.result || ''));
    $csvFile.value = ''; // permite reimportar o mesmo arquivo
    reader.onerror = () => setStatus('Não foi possível ler o arquivo.', true);
    reader.readAsText(file);
  }

  $csvFile.addEventListener('change', () => {
    if ($csvFile.files && $csvFile.files[0]) handleFile($csvFile.files[0]);
  });
  $csvZone.addEventListener('click', (e) => { if (e.target !== $csvFile) $csvFile.click(); });
  $csvZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $csvFile.click(); }
  });
  $csvZone.addEventListener('dragover', (e) => { e.preventDefault(); $csvZone.classList.add('is-drag'); });
  $csvZone.addEventListener('dragleave', () => $csvZone.classList.remove('is-drag'));
  $csvZone.addEventListener('drop', (e) => {
    e.preventDefault();
    $csvZone.classList.remove('is-drag');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  });

  /* ── 7. Renderização do dashboard (DOM seguro) ───────── */
  function renderDashboard(data, modelName) {
    $empty.style.display = 'none';
    $dashboard.style.display = '';
    $dashModel.textContent = modelName || '';
    $fullscreen.style.display = '';
    if ($export) $export.style.display = '';
    lastDashboard = data;
    $dashCont.textContent = '';

    if (data.title) $dashCont.appendChild(el('div', 'dash-title', data.title));

    if (data.kpis && data.kpis.length) {
      const wrap = el('div', 'dash-kpis');
      data.kpis.forEach((k) => {
        const box = el('div', 'dash-kpi');
        box.appendChild(el('div', 'dash-kpi-value', k.value));
        box.appendChild(el('div', 'dash-kpi-label', k.label));
        wrap.appendChild(box);
      });
      $dashCont.appendChild(wrap);
    }

    if (data.chart && data.chart.items && data.chart.items.length) {
      const chart = el('div', 'dash-chart');
      if (data.chart.title) chart.appendChild(el('div', 'dash-chart-title', data.chart.title));
      const topValue = Math.max.apply(null, data.chart.items.map((i) => i.value), 0);
      data.chart.items.forEach((item) => {
        let pct = item.max > 0 ? (item.value / item.max) * 100 : (topValue > 100 ? (item.value / topValue) * 100 : item.value);
        pct = Math.max(0, Math.min(100, Math.round(pct)));
        const row = el('div', 'dash-bar-row');
        row.setAttribute('role', 'img');
        row.setAttribute('aria-label', item.label + ': ' + item.value + (item.max > 0 ? ' de ' + item.max : '') + (item.badgeText ? ' (' + item.badgeText + ')' : ''));
        row.appendChild(el('div', 'dash-bar-label', item.label));
        const track = el('div', 'dash-bar-track');
        const fill = el('div', 'dash-bar-fill ' + (item.badge || 'bad'));
        fill.style.width = pct + '%';
        track.appendChild(fill);
        row.appendChild(track);
        row.appendChild(el('div', 'dash-bar-value', String(item.value)));
        if (item.badgeText) row.appendChild(el('span', 'dash-badge ' + item.badge, item.badgeText));
        chart.appendChild(row);
      });
      $dashCont.appendChild(chart);
    }

    if (data.table && data.table.headers.length && data.table.rows.length) {
      const wrap = el('div', 'dash-table-wrap');
      const table = el('table', 'dash-table');
      const thead = el('thead');
      const hr = el('tr');
      data.table.headers.forEach((h) => { const th = el('th', null, h); th.scope = 'col'; hr.appendChild(th); });
      thead.appendChild(hr);
      table.appendChild(thead);
      const tbody = el('tbody');
      data.table.rows.forEach((r) => {
        const tr = el('tr');
        r.forEach((cell) => {
          const td = el('td');
          if (cell && typeof cell === 'object') td.appendChild(el('span', 'dash-badge ' + cell.badge, cell.text));
          else td.textContent = cell;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      wrap.appendChild(table);
      $dashCont.appendChild(wrap);
    }

    (data.notes || []).forEach((n) => {
      const box = el('div', 'dash-note');
      box.appendChild(el('div', 'dash-note-title', n.title));
      box.appendChild(el('div', 'dash-note-text', n.text));
      $dashCont.appendChild(box);
    });

    $dashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ── 8. Tela cheia ───────────────────────────────────── */
  let fsCloseBtn = null;
  function isFullscreen() { return $dashboard.classList.contains('fullscreen'); }

  function exitFullscreen() {
    $dashboard.classList.remove('fullscreen');
    document.body.style.overflow = '';
    $fullscreen.textContent = 'Tela cheia';
    $fullscreen.setAttribute('aria-pressed', 'false');
    if (fsCloseBtn) { fsCloseBtn.remove(); fsCloseBtn = null; }
  }

  $fullscreen.addEventListener('click', () => {
    if (isFullscreen()) { exitFullscreen(); return; }
    $dashboard.classList.add('fullscreen');
    document.body.style.overflow = 'hidden';
    $fullscreen.textContent = 'Sair tela cheia';
    $fullscreen.setAttribute('aria-pressed', 'true');
    fsCloseBtn = el('button', 'pg-fs-close', 'Pressione ESC para sair da tela cheia');
    fsCloseBtn.type = 'button';
    fsCloseBtn.style.display = 'block';
    fsCloseBtn.addEventListener('click', exitFullscreen);
    document.body.appendChild(fsCloseBtn);
  });

  /* ── 8b. Exportar JSON ───────────────────────────────── */
  if ($export) {
    $export.addEventListener('click', () => {
      if (!lastDashboard) return;
      const blob = new Blob([JSON.stringify(lastDashboard, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dashboard.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus('Dashboard exportado em JSON.');
    });
  }

  /* ── 9. Limpar ───────────────────────────────────────── */
  $clear.addEventListener('click', () => {
    if (inFlight) { inFlight.abort(); inFlight = null; $send.disabled = false; $send.textContent = 'Gerar ↗'; }
    lastDashboard = null;
    if ($export) $export.style.display = 'none';
    exitFullscreen();
    $chat.textContent = '';
    $chat.appendChild($empty);
    $empty.style.display = '';

    $dashboard.style.display = 'none';
    $dashCont.textContent = '';
    $fullscreen.style.display = 'none';

    csvData = null;
    $csvFile.value = '';
    $csvText.textContent = CSV_PLACEHOLDER;
    $csvZone.classList.remove('is-loaded', 'is-drag');

    $input.value = '';
    setStatus('');
  });

  /* ── 10. Tutorial ────────────────────────────────────── */
  const TUT_STEPS = [
    { el: '.pg-config', title: 'Configuração da IA', text: 'Aqui você configura o modelo de IA e a temperatura para a geração do dashboard.' },
    { el: '#pg-model', title: 'Modelo', text: 'Escolha entre os modelos disponíveis: deepseek-chat (rápido) ou deepseek-reasoner (analítico).' },
    { el: '#pg-temp', title: 'Temperatura', text: 'Controla a criatividade da IA. Baixo = respostas mais precisas. Alto = mais variação.' },
    { el: '#csv-zone', title: 'Importar CSV', text: 'Arraste ou selecione um arquivo CSV com seus dados. A IA analisa automaticamente (até 200 linhas).' },
    { el: '#pg-input', title: 'Campo de Texto', text: 'Descreva seus dados em linguagem natural ou complemente o CSV com instruções.' },
    { el: '#pg-send', title: 'Gerar Dashboard', text: 'Clique para enviar os dados para a IA e gerar o dashboard interativo.' },
    { el: '#pg-demo', title: 'Ver demo', text: 'Mostra um dashboard de exemplo sem usar a IA — ótimo para ver o resultado na hora.' },
    { el: '#pg-clear', title: 'Limpar', text: 'Limpa tudo: chat, dashboard, CSV importado e campo de texto.' }
  ];

  let tutCurrent = 0;
  const $tutOverlay = $('tut-overlay');
  const $tutSpotlight = $('tut-spotlight');
  const $tutTooltip = $('tut-tooltip');
  const $tutStep = $('tut-step');
  const $tutText = $('tut-text');
  const $tutPrev = $('tut-prev');
  const $tutNext = $('tut-next');
  const $tutExit = $('tut-exit');
  const $tutClose = $('tut-close');
  const $tutBtn = $('pg-tutorial-btn');

  let tutTimer = null;
  function positionTut() {
    const target = document.querySelector(TUT_STEPS[tutCurrent].el);
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const pad = 8;
    $tutSpotlight.style.top = (rect.top - pad) + 'px';
    $tutSpotlight.style.left = (rect.left - pad) + 'px';
    $tutSpotlight.style.width = (rect.width + pad * 2) + 'px';
    $tutSpotlight.style.height = (rect.height + pad * 2) + 'px';
    $tutSpotlight.style.boxShadow = '0 0 0 9999px rgba(0,0,0,.75)';
    const tooltipH = $tutTooltip.offsetHeight || 160;
    const spaceBelow = window.innerHeight - rect.bottom;
    $tutTooltip.style.top = spaceBelow > tooltipH + 30
      ? (rect.bottom + pad + 12) + 'px'
      : Math.max(8, rect.top - pad - tooltipH - 12) + 'px';
    $tutTooltip.style.left = Math.max(12, Math.min(rect.left, window.innerWidth - Math.min(360, window.innerWidth - 24))) + 'px';
  }
  window.addEventListener('resize', () => { if ($tutOverlay.classList.contains('active')) positionTut(); });

  function showTutStep(idx) {
    if (idx < 0 || idx >= TUT_STEPS.length) return;
    tutCurrent = idx;
    const step = TUT_STEPS[idx];
    const target = document.querySelector(step.el);

    $tutStep.textContent = 'Passo ' + (idx + 1) + ' de ' + TUT_STEPS.length + ' — ' + step.title;
    $tutText.textContent = step.text;
    $tutPrev.style.visibility = idx === 0 ? 'hidden' : 'visible';
    $tutNext.textContent = idx === TUT_STEPS.length - 1 ? 'Concluir' : 'Próximo';

    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });

    clearTimeout(tutTimer);
    tutTimer = setTimeout(positionTut, 400);
  }

  function openTutorial() {
    $tutOverlay.classList.add('active');
    $tutOverlay.style.display = '';
    showTutStep(0);
    $tutNext.focus();
  }

  function closeTutorial() {
    clearTimeout(tutTimer);
    $tutOverlay.classList.remove('active');
    $tutOverlay.style.display = 'none';
    $tutSpotlight.style.boxShadow = 'none';
    if ($tutBtn) $tutBtn.focus();
  }

  if ($tutBtn) $tutBtn.addEventListener('click', openTutorial);
  $tutNext.addEventListener('click', () => {
    if (tutCurrent >= TUT_STEPS.length - 1) closeTutorial();
    else showTutStep(tutCurrent + 1);
  });
  $tutPrev.addEventListener('click', () => showTutStep(tutCurrent - 1));
  $tutExit.addEventListener('click', closeTutorial);
  $tutClose.addEventListener('click', closeTutorial);

  /* ── 11. Modal "erros comuns" ────────────────────────── */
  const $errBtn = $('pg-error-btn');
  const $errOverlay = $('pg-error-overlay');
  const $errClose = $('pg-error-close');

  if ($errBtn && $errOverlay && $errClose) {
    document.body.appendChild($errOverlay); // fora da seção, para ficar acima do rodapé/contato
    $errBtn.addEventListener('click', () => { $errOverlay.classList.add('active'); $errClose.focus(); });
    $errClose.addEventListener('click', () => { $errOverlay.classList.remove('active'); $errBtn.focus(); });
    $errOverlay.addEventListener('click', (e) => { if (e.target === $errOverlay) $errOverlay.classList.remove('active'); });
  }

  /* ── 12. ESC centralizado (fecha só o item do topo) ──── */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if ($tutOverlay.classList.contains('active')) closeTutorial();
    else if ($errOverlay && $errOverlay.classList.contains('active')) $errOverlay.classList.remove('active');
    else if (isFullscreen()) exitFullscreen();
  });

  /* ── 13. Mensagens do chat ───────────────────────────── */
  function addMsg(role, text) {
    $empty.style.display = 'none';
    $chat.appendChild(el('div', 'pg-msg pg-msg-' + role, text));
    $chat.scrollTop = $chat.scrollHeight;
  }
})();
