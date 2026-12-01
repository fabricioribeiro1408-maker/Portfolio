/* ================================================================
   certs.js — Seção de certificados (dados + filtros)
   Certificados com 'ord' aparecem primeiro, nessa ordem. Para adicionar um certificado novo, basta incluir um objeto em CERTS.
   ================================================================ */
(function () {
  'use strict';

  const grid = document.getElementById('cert-grid');
  const filtersEl = document.getElementById('cert-filters');
  const moreBtn = document.getElementById('cert-more');
  if (!grid || !filtersEl) return;

  const CATS = {
    seg:    'Segurança & Privacidade',
    ia:     'IA',
    dados:  'Dados & Tecnologia',
    gestao: 'Gestão & Liderança',
    cs:     'Customer Success'
  };

  /* date: 'AAAA-MM' · parts: certificados agrupados · expires: validade */
  const CERTS = [
    {
      title: 'Google Project Management · Curso 1: Foundations of Project Management',
      issuer: 'Google · Coursera', date: '2026-04', cat: 'gestao', ord: 1, featured: true,
      badge: 'Curso 1 de 6 · certificado final em andamento',
      desc: 'Ciclo de vida de projetos, papéis, metodologias e fundamentos da profissão.',
      skills: ['Fundamentos', 'Ciclo de vida'], id: 'VMOYLR69VU9C'
    },
    {
      title: 'Google Project Management · Curso 2: Project Initiation: Starting a Successful Project',
      issuer: 'Google · Coursera', date: '2026-04', cat: 'gestao', ord: 2, featured: true,
      badge: 'Curso 2 de 6 · certificado final em andamento',
      desc: 'Escopo, metas, partes interessadas e termo de abertura de projeto.',
      skills: ['Escopo', 'Stakeholders'], id: 'VC31HC1J44RF'
    },
    {
      title: 'Google Project Management · Curso 3: Project Planning: Putting It All Together',
      issuer: 'Google · Coursera', date: '2026-06', cat: 'gestao', ord: 3, featured: true,
      badge: 'Curso 3 de 6 · certificado final em andamento',
      desc: 'WBS, cronograma, orçamento, riscos e plano de comunicação.',
      skills: ['WBS', 'Riscos', 'Orçamento'], id: 'CF5HI42O5FB6'
    },
    {
      title: 'Google Project Management · Curso 4: Project Execution: Running the Project',
      issuer: 'Google · Coursera', date: '2026-09', cat: 'gestao', ord: 4, featured: true,
      badge: 'Curso 4 de 6 · certificado final em andamento',
      desc: 'Execução, acompanhamento de qualidade, PDCA/DMAIC e UAT.',
      skills: ['Qualidade', 'PDCA', 'UAT'], id: 'PODQ3NSOOXMA'
    },
    {
      title: 'Fortinet Certified Fundamentals in Cybersecurity', ord: 5,
      issuer: 'Fortinet', date: '2026-02', expires: '2028-02', cat: 'seg', badge: 'Certificação internacional',
      desc: 'Fundamentos de cibersegurança, ameaças atuais, arquitetura de redes seguras e conceitos de Next-Generation Firewall (NGFW).',
      skills: ['Cibersegurança', 'NGFW', 'Redes seguras'], id: '2632567818FR', featured: true
    },
    {
      title: 'Introdução à ISO 27000 e Padrões de Segurança da Informação',
      issuer: 'LinkedIn Learning', date: '2026-08', cat: 'seg',
      desc: 'Família ISO/IEC 27000 e fundamentos de SGSI: controles de segurança, avaliação de riscos e conformidade.',
      skills: ['ISO 27000', 'SGSI', 'Riscos'], id: 'c8668a567c591545b9a3dda7a670bb5cf0cbeaae631758ac93f66e0ab94288d4'
    },
    {
      title: 'Fundamentos de HTTP para Desenvolvedores',
      issuer: 'LinkedIn Learning', date: '2026-08', cat: 'dados',
      desc: 'Arquitetura HTTP/HTTPS, métodos, cabeçalhos, status codes e autenticação — base para APIs REST e depuração.',
      skills: ['HTTP', 'APIs REST', 'Depuração'], id: 'c160477d4432e252839a9eae3eeef65c10195914d211026e20393b260fdce0cb'
    },
    {
      title: 'FluêncIA: Inteligência Artificial Generativa',
      issuer: 'LinkedIn Learning', date: '2026-08', cat: 'ia',
      desc: 'IA Generativa aplicada: engenharia de prompts, automação de fluxos e análise de dados para suporte técnico.',
      skills: ['IA Generativa', 'Prompts', 'Automação'], id: '2e6d8a07ee6d1da05bb82717056f437b1179c61057ed308e754e8529f8e3b7b7'
    },
    {
      title: 'IA para Impulsionar sua Produtividade no Trabalho',
      issuer: 'LinkedIn Learning', date: '2026-08', cat: 'ia',
      desc: 'Uso de IA para otimizar rotinas, automatizar tarefas repetitivas e agilizar análises e relatórios.',
      skills: ['IA', 'Produtividade', 'Automação'], id: 'e5ed927b76f8bed13a2f307d4e6f23201cd014d51ffcd6064d9024142f806297'
    },
    {
      title: 'Ética na Era da Inteligência Artificial Generativa',
      issuer: 'LinkedIn Learning', date: '2026-08', cat: 'ia',
      desc: 'Princípios éticos e governança em IA: viés em algoritmos, privacidade e uso responsável de dados.',
      skills: ['Ética em IA', 'Governança', 'Privacidade'], id: '569cc65a2990d8abd2967678f252d7c325b938358cb555fd33eb562837f8597d'
    },
    {
      title: 'Fundamentos de Liderança',
      issuer: 'LinkedIn Learning', date: '2026-08', cat: 'gestao',
      desc: 'Comunicação assertiva, inteligência emocional, motivação de equipes, feedback construtivo e resolução de conflitos.',
      skills: ['Liderança organizacional', 'Feedback', 'Comunicação'], id: 'f1ee0b494eaa1d2dea6fc06f0f42fe132e642d11e0908662e5b598f269b0c841'
    },
    {
      title: 'Análise de Dados com SQL Server',
      issuer: 'LinkedIn Learning', date: '2026-07', cat: 'dados',
      desc: 'Consultas complexas (JOINs, subqueries, agregações), modelagem de dados e relatórios analíticos.',
      skills: ['SQL Server', 'Análise de dados', 'KPIs']
    },
    {
      title: 'Prompt Engineering: Aprenda a Conversar com uma IA Generativa',
      issuer: 'LinkedIn Learning', date: '2026-07', cat: 'ia',
      desc: 'Estruturação de comandos precisos, refinamento de contexto e técnicas para respostas assertivas de LLMs.',
      skills: ['Prompt Engineering', 'LLMs'], id: '11c5704205dd8c1063200837e629546e7e03efcc8c03d43f5a6db504a07ec39d'
    },
    {
      title: 'Governança de Dados na Transformação Digital (EV.G)',
      issuer: 'ENAP · Escola Virtual de Governo', date: '2026-06', cat: 'seg',
      desc: 'Pilares da governança de dados: arquitetura, qualidade, segurança, privacidade (LGPD) e ciclo de vida da informação.',
      skills: ['Governança de dados', 'Governança de TI', 'LGPD'], id: 'c85856e5-6553-4ed0-beca-78adf33e5479'
    },
    {
      title: 'Fundamentos da Lei Geral de Proteção de Dados (LGPD)',
      issuer: 'ENAP · Escola Virtual de Governo', date: '2026-06', cat: 'seg',
      desc: 'Lei nº 13.709/2018: bases legais, direitos dos titulares, tratamento de dados pessoais e sensíveis.',
      skills: ['LGPD', 'Proteção de dados', 'Conformidade'], id: 'ea8e7a44-5332-4cad-82ab-2b7589fc22ab'
    },
    {
      title: 'Proteção de Dados',
      issuer: 'Fundação Getulio Vargas (FGV)', date: '2026-03', cat: 'seg',
      desc: 'Governança de privacidade, conformidade com a LGPD, segurança da informação e ciclo de vida dos dados.',
      skills: ['LGPD', 'Privacidade', 'Segurança da informação'], id: '14846633.20985.OCWPDEAD_00-1'
    },
    {
      title: 'Escrita Assertiva',
      issuer: 'CS Academy', date: '2025-11', cat: 'cs',
      desc: 'Clareza, objetividade e tom profissional na comunicação escrita para atendimento, suporte e documentação.',
      skills: ['Comunicação escrita', 'Documentação'], id: '044684bf-3723-4531-b73a-01406327bd1b'
    },
    {
      title: 'IA aplicada a CS e CX',
      issuer: 'CS Academy', date: '2025-05', cat: 'ia',
      desc: 'IA em Customer Success: análise de sentimento, automação de atendimento, personalização da jornada e previsão de churn.',
      skills: ['IA', 'Sucesso do cliente', 'Churn'], id: '63cda316-d34f-48ed-bdb4-ff661d06db42'
    },
    {
      title: 'Gestão em Atendimento e Suporte',
      issuer: 'CS Academy', date: '2025-04', cat: 'cs',
      desc: 'Estruturação de Help Desk/Service Desk, KPIs (SLA, CSAT, NPS, FCR), gestão de incidentes e experiência do cliente.',
      skills: ['Liderança de equipe', 'KPIs', 'Service Desk'], id: '06c48c6e-e3fe-11ec-8fea-0242ac120007'
    },
    {
      title: 'Onboarding de A a Z',
      issuer: 'CS Academy', date: '2023-08', cat: 'cs',
      desc: 'Processo de onboarding de novos clientes em Customer Success.',
      skills: ['Sucesso do cliente', 'Onboarding'], id: '4d25f72e-2846-4107-9d65-13a3948e5fcc'
    }
  ];


  const LOGOS = {
    'Google': 'google', 'Fortinet': 'fortinet', 'LinkedIn Learning': 'linkedin',
    'ENAP': 'enap', 'Fundação Getulio Vargas': 'fgv', 'CS Academy': 'csacademy'
  };
  const logoFor = (issuer) => LOGOS[issuer.split(' · ')[0].replace(/ \(.*/, '')] || null;

  const MONTHS = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
  const fmt = (ym) => {
    const [y, m] = ym.split('-');
    return MONTHS[parseInt(m, 10) - 1] + ' ' + y;
  };

  const INITIAL = 9;
  let filter = 'all';
  let expanded = false;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  const sorted = CERTS.slice().sort((a, b) =>
    (a.ord || 99) - (b.ord || 99) || b.date.localeCompare(a.date));

  /* ── Card ───────────────────────────────────────── */
  function card(c, i) {
    const a = el('article', 'cert-card' + (c.featured ? ' is-featured' : ''));
    a.style.animationDelay = Math.min(i, 8) * 40 + 'ms';

    const top = el('div', 'cert-top');
    const from = el('span', 'cert-from');
    const logo = logoFor(c.issuer);
    if (logo) {
      const chip = el('span', 'logo-chip');
      const img = document.createElement('img');
      img.src = 'src/logos/' + logo + '.svg';
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      chip.appendChild(img);
      from.appendChild(chip);
    }
    from.appendChild(el('span', 'cert-issuer', c.issuer));
    top.appendChild(from);
    top.appendChild(el('span', 'cert-date', fmt(c.date)));
    a.appendChild(top);

    a.appendChild(el('h3', 'cert-title', c.title));
    if (c.badge) {
      a.appendChild(el('span', 'cert-badge', c.badge + (c.expires ? ' · válida até ' + fmt(c.expires) : '')));
    }
    a.appendChild(el('p', 'cert-text', c.desc));

    if (c.parts) {
      const ul = el('ul', 'cert-parts');
      c.parts.forEach((p) => {
        const li = el('li', null, p.label);
        li.appendChild(el('span', null, fmt(p.date)));
        ul.appendChild(li);
      });
      a.appendChild(ul);
    }

    const sk = el('div', 'cert-skills');
    c.skills.forEach((s) => sk.appendChild(el('span', 'cert-skill', s)));
    a.appendChild(sk);

    if (c.id) {
      const id = el('div', 'cert-id', 'ID: ' + c.id);
      id.title = 'ID da credencial: ' + c.id;
      a.appendChild(id);
    }
    return a;
  }

  /* ── Render ─────────────────────────────────────── */
  function render() {
    const list = sorted.filter((c) => filter === 'all' || c.cat === filter);
    const limit = filter === 'all' && !expanded ? INITIAL : list.length;
    grid.textContent = '';
    list.slice(0, limit).forEach((c, i) => grid.appendChild(card(c, i)));

    if (moreBtn) {
      const hidden = list.length - limit;
      moreBtn.hidden = hidden <= 0;
      moreBtn.textContent = 'Mostrar todos (+' + hidden + ')';
    }
  }

  function buildFilters() {
    const defs = [['all', 'Todos', sorted.length]].concat(
      Object.keys(CATS).map((k) => [k, CATS[k], sorted.filter((c) => c.cat === k).length])
    );
    defs.forEach(([key, label, n]) => {
      const b = el('button', 'cert-filter', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', key === filter ? 'true' : 'false');
      b.appendChild(el('span', null, String(n)));
      b.addEventListener('click', () => {
        filter = key;
        filtersEl.querySelectorAll('.cert-filter').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        render();
      });
      filtersEl.appendChild(b);
    });
  }

  if (moreBtn) {
    moreBtn.addEventListener('click', () => { expanded = true; render(); });
  }

  buildFilters();
  render();
})();
