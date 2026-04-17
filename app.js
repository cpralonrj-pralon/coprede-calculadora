/* =====================================================================
   APP.JS – Calculadora de Perda do Enlace COP Rede
   ===================================================================== */

'use strict';

// -----------------------------------------------------------------------
// TABELA DE CONVERSÃO VDC → dBm
// Dados do treinamento (col: dBm, mW, VDC, faixa)
// -----------------------------------------------------------------------
const conversionTable = [
  { dbm: -10.0, mw: 0.1,  vdc: 0.1, faixa: 'critico'  },
  { dbm:  -7.0, mw: 0.2,  vdc: 0.2, faixa: 'critico'  },
  { dbm:  -5.2, mw: 0.3,  vdc: 0.3, faixa: 'critico'  },
  { dbm:  -4.0, mw: 0.4,  vdc: 0.4, faixa: 'intermit' },
  { dbm:  -3.0, mw: 0.5,  vdc: 0.5, faixa: 'intermit' },
  { dbm:  -2.2, mw: 0.6,  vdc: 0.6, faixa: 'alerta'   },
  { dbm:  -1.5, mw: 0.7,  vdc: 0.7, faixa: 'alerta'   },
  { dbm:  -1.0, mw: 0.8,  vdc: 0.8, faixa: 'ideal'    },
  { dbm:  -0.5, mw: 0.9,  vdc: 0.9, faixa: 'ideal'    },
  { dbm:   0.0, mw: 1.0,  vdc: 1.0, faixa: 'ideal'    },
  { dbm:   0.4, mw: 1.1,  vdc: 1.1, faixa: 'ideal'    },
  { dbm:   0.8, mw: 1.2,  vdc: 1.2, faixa: 'ideal'    },
  { dbm:   1.1, mw: 1.3,  vdc: 1.3, faixa: 'ideal'    },
  { dbm:   1.5, mw: 1.4,  vdc: 1.4, faixa: 'ideal'    },
  { dbm:   1.8, mw: 1.5,  vdc: 1.5, faixa: 'alerta'   },
  { dbm:   2.0, mw: 1.6,  vdc: 1.6, faixa: 'alerta'   },
  { dbm:   2.3, mw: 1.7,  vdc: 1.7, faixa: 'intermit' },
  { dbm:   2.6, mw: 1.8,  vdc: 1.8, faixa: 'intermit' },
  { dbm:   2.8, mw: 1.9,  vdc: 1.9, faixa: 'intermit' },
  { dbm:   3.0, mw: 2.0,  vdc: 2.0, faixa: 'critico'  },
  { dbm:   3.2, mw: 2.1,  vdc: 2.1, faixa: 'critico'  },
  { dbm:   3.4, mw: 2.2,  vdc: 2.2, faixa: 'critico'  },
];

// Faixa labels/emojis
const faixaConfig = {
  ideal:    { label: 'IDEAL',          emoji: '✅', cssClass: 'status--ideal',   dotColor: '#22d57a' },
  alerta:   { label: 'ALERTA',         emoji: '⚠️', cssClass: 'status--alerta',  dotColor: '#f5c842' },
  intermit: { label: 'INTERMITENTE',   emoji: '🔶', cssClass: 'status--inter',   dotColor: '#f58c42' },
  critico:  { label: 'CRÍTICO',        emoji: '🚨', cssClass: 'status--critico', dotColor: '#f54242' },
};

const faixaDesc = {
  ideal:    'Nível de potência dentro da faixa de operação normal. Não há ação necessária.',
  alerta:   'Nível de potência em zona de atenção. Monitorar e planejar verificação preventiva.',
  intermit: 'Risco de intermitência no sinal. Agendar visita técnica para investigação.',
  critico:  'Nível crítico! Verificação imediata necessária. Possível falha de enlace em curso.',
};

// -----------------------------------------------------------------------
// INICIALIZAÇÃO
// -----------------------------------------------------------------------
let currentInputMode = 'dbm'; // 'dbm' | 'vdc'
let currentDistUnit  = 'm';   // 'm' | 'km'

document.addEventListener('DOMContentLoaded', () => {
  renderTable();
  bindInputs();
  setDistUnit('m'); // default: metros (OTDR)
});

// -----------------------------------------------------------------------
// RENDERIZAÇÃO DA TABELA DE CONVERSÃO
// -----------------------------------------------------------------------
function renderTable() {
  const tbody = document.getElementById('table-body');
  tbody.innerHTML = '';

  conversionTable.forEach((row) => {
    const faixa = faixaConfig[row.faixa];
    const tr = document.createElement('tr');
    tr.dataset.vdc = row.vdc;
    tr.innerHTML = `
      <td>${fmt(row.dbm)} dBm</td>
      <td>${row.mw.toFixed(1)}</td>
      <td>${row.vdc.toFixed(1)}</td>
      <td><span class="faixa-badge faixa-${row.faixa}">${faixa.label}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// -----------------------------------------------------------------------
// UNIDADE DE DISTÂNCIA (m ou km)
// -----------------------------------------------------------------------
function setDistUnit(unit) {
  currentDistUnit = unit;
  const input     = document.getElementById('distancia');
  const label     = document.getElementById('dist-unit-label');
  const kmTab     = document.getElementById('tab-km');
  const mTab      = document.getElementById('tab-m');

  kmTab.classList.toggle('tab-btn--active', unit === 'km');
  mTab.classList.toggle('tab-btn--active',  unit === 'm');

  if (unit === 'km') {
    label.textContent       = 'km';
    input.placeholder       = 'Ex: 11.916';
    input.step              = '0.001';
    document.getElementById('dist-converted').classList.add('hidden');
  } else {
    label.textContent       = 'm';
    input.placeholder       = 'Ex: 11916';
    input.step              = '1';
  }
  updateLiveCalcs();
}

// Retorna sempre em km independente da unidade escolhida
function getDistanciaKm() {
  const raw = parseFloat(document.getElementById('distancia').value);
  if (isNaN(raw) || raw <= 0) return NaN;
  return currentDistUnit === 'm' ? raw / 1000 : raw;
}

function updateDistConversion() {
  const raw   = parseFloat(document.getElementById('distancia').value);
  const convEl= document.getElementById('dist-converted');
  const valEl = document.getElementById('dist-km-value');
  if (currentDistUnit === 'm' && !isNaN(raw) && raw > 0) {
    valEl.textContent = fmt(raw / 1000, 3);
    convEl.classList.remove('hidden');
  } else {
    convEl.classList.add('hidden');
  }
}

// -----------------------------------------------------------------------
// EVENTO OTDR (atenuação pontual)
// -----------------------------------------------------------------------
function updateOtdrEvent() {
  const db      = parseFloat(document.getElementById('evento-db').value);
  const distM   = parseFloat(document.getElementById('evento-dist').value);
  const resEl   = document.getElementById('otdr-event-result');

  if (isNaN(db) || isNaN(distM)) {
    resEl.classList.add('hidden');
    return;
  }

  let status;
  if      (db <= 0.3) status = '✅ Evento normal (≤ 0,3 dB)';
  else if (db <= 0.5) status = '⚠️ Evento elevado — verificar emenda';
  else                status = '🚨 Evento crítico — emenda/conector com problema';

  const distKm = (distM / 1000).toFixed(3).replace('.', ',');
  resEl.textContent = `${fmt(db, 2)} dB em ${distM.toLocaleString('pt-BR')} m (${distKm} km) — ${status}`;
  resEl.classList.remove('hidden');
}
function bindInputs() {
  const txHub     = document.getElementById('tx-hub');
  const distancia = document.getElementById('distancia');
  const perdaTotal= document.getElementById('perda-total');
  const nodeDbm   = document.getElementById('potencia-node-dbm');
  const nodeVdc   = document.getElementById('potencia-node-vdc');
  const eventoDb  = document.getElementById('evento-db');
  const eventoDist= document.getElementById('evento-dist');

  [txHub, distancia, perdaTotal].forEach(el => el.addEventListener('input', updateLiveCalcs));
  nodeDbm.addEventListener('input', updateLiveCalcs);
  nodeVdc.addEventListener('input', () => {
    convertVdcToDbm();
    updateLiveCalcs();
  });
  [eventoDb, eventoDist].forEach(el => el.addEventListener('input', updateOtdrEvent));
}

function updateLiveCalcs() {
  updateDistConversion();

  const dist  = getDistanciaKm();
  const pt    = parseFloat(document.getElementById('perda-total').value);
  const txHub = parseFloat(document.getElementById('tx-hub').value);

  // Step 4 – Perda por km
  const pKmEl = document.getElementById('perda-km-display');
  if (!isNaN(dist) && !isNaN(pt) && dist > 0) {
    const pkm = pt / dist;
    pKmEl.textContent = `${fmt(pkm)} dB/km`;
    pKmEl.style.color = pkm <= 0.4 ? '#22d57a' : pkm <= 0.6 ? '#f5c842' : '#f54242';
  } else {
    pKmEl.textContent = '—';
    pKmEl.style.color = '';
  }

  // Step 6 – PN
  const pnEl = document.getElementById('pn-display');
  if (!isNaN(txHub) && !isNaN(pt)) {
    const pn = txHub - pt - 1;
    pnEl.textContent = `${fmt(pn)} dBm`;
  } else {
    pnEl.textContent = '—';
  }
}

// -----------------------------------------------------------------------
// MODO DE ENTRADA (dBm ou VDC)
// -----------------------------------------------------------------------
function setInputMode(mode) {
  currentInputMode = mode;

  document.getElementById('tab-dbm').classList.toggle('tab-btn--active', mode === 'dbm');
  document.getElementById('tab-vdc').classList.toggle('tab-btn--active', mode === 'vdc');

  document.getElementById('node-input-dbm').classList.toggle('hidden', mode !== 'dbm');
  document.getElementById('node-input-vdc').classList.toggle('hidden', mode !== 'vdc');

  if (mode === 'dbm') {
    document.getElementById('vdc-converted').classList.add('hidden');
  }
}

// -----------------------------------------------------------------------
// CONVERSÃO VDC → dBm (interpolação linear)
// -----------------------------------------------------------------------
function convertVdcToDbm() {
  const vdcVal = parseFloat(document.getElementById('potencia-node-vdc').value);
  const resEl  = document.getElementById('vdc-converted');
  const valEl  = document.getElementById('vdc-dbm-value');

  if (isNaN(vdcVal)) {
    resEl.classList.add('hidden');
    return null;
  }

  // Interpolação entre as entradas da tabela
  let dbmResult = interpolateVdcToDbm(vdcVal);

  if (dbmResult !== null) {
    valEl.textContent = fmt(dbmResult);
    resEl.classList.remove('hidden');

    // Highlight row on table
    highlightTableRow(vdcVal);
  } else {
    resEl.classList.add('hidden');
  }

  return dbmResult;
}

function interpolateVdcToDbm(vdc) {
  const table = conversionTable;
  if (vdc <= table[0].vdc) return table[0].dbm;
  if (vdc >= table[table.length - 1].vdc) return table[table.length - 1].dbm;

  for (let i = 0; i < table.length - 1; i++) {
    if (vdc >= table[i].vdc && vdc <= table[i + 1].vdc) {
      const t = (vdc - table[i].vdc) / (table[i + 1].vdc - table[i].vdc);
      return table[i].dbm + t * (table[i + 1].dbm - table[i].dbm);
    }
  }
  return null;
}

function highlightTableRow(vdc) {
  document.querySelectorAll('#table-body tr').forEach(tr => {
    tr.classList.remove('highlighted');
    if (Math.abs(parseFloat(tr.dataset.vdc) - vdc) < 0.05) {
      tr.classList.add('highlighted');
      tr.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
}

// -----------------------------------------------------------------------
// CÁLCULO PRINCIPAL
// -----------------------------------------------------------------------
function calcular() {
  const txHub    = parseFloat(document.getElementById('tx-hub').value);
  const distancia= getDistanciaKm();
  const pt       = parseFloat(document.getElementById('perda-total').value);
  const eventoDb = parseFloat(document.getElementById('evento-db').value);
  const eventoDistM = parseFloat(document.getElementById('evento-dist').value);

  // Potência no node
  let nodePower;
  if (currentInputMode === 'dbm') {
    nodePower = parseFloat(document.getElementById('potencia-node-dbm').value);
  } else {
    const vdcVal = parseFloat(document.getElementById('potencia-node-vdc').value);
    nodePower = interpolateVdcToDbm(vdcVal);
  }

  // Validação
  if (isNaN(txHub) || isNaN(distancia) || isNaN(pt)) {
    shakeButton();
    alert('Preencha ao menos os campos: TX HUB, Distância e Perda Total.');
    return;
  }

  // ==== CÁLCULOS ====
  const perdaKm   = pt / distancia;              // dB/km
  const pn        = txHub - pt - 1;              // Potência nominal no node
  const variacao  = isNaN(nodePower) ? null : Math.abs(nodePower - pn); // |medido – nominal|
  const distRawM  = currentDistUnit === 'm'
    ? parseFloat(document.getElementById('distancia').value)
    : distancia * 1000; // always keep meters reference for display

  // Classificação da variação de potência
  let varFaixa = null;
  if (variacao !== null) {
    if      (variacao <= 0.8)  varFaixa = 'ideal';
    else if (variacao <= 1.5)  varFaixa = 'alerta';
    else if (variacao <= 2.5)  varFaixa = 'intermit';
    else                       varFaixa = 'critico';
  }

  // Classificação da perda por km
  let pkmFaixa;
  if      (perdaKm <= 0.4) pkmFaixa = 'ideal';
  else if (perdaKm <= 0.6) pkmFaixa = 'alerta';
  else if (perdaKm <= 0.9) pkmFaixa = 'intermit';
  else                     pkmFaixa = 'critico';

  // Classificação do evento OTDR pontual (se informado)
  let eventoFaixa = null;
  if (!isNaN(eventoDb)) {
    if      (eventoDb <= 0.3) eventoFaixa = 'ideal';
    else if (eventoDb <= 0.5) eventoFaixa = 'alerta';
    else                      eventoFaixa = 'critico'; // emenda/conector com problema
  }

  // Status geral: pior entre perda/km, variação e evento OTDR
  let statusFaixa = varFaixa
    ? worstFaixa(pkmFaixa, varFaixa)
    : pkmFaixa;
  if (eventoFaixa) {
    statusFaixa = worstFaixa(statusFaixa, eventoFaixa);
  }

  // ==== ATUALIZA UI ====
  renderResults({ txHub, distancia, pt, perdaKm, pn, nodePower, variacao, pkmFaixa, varFaixa, statusFaixa, eventoDb, eventoDistM });
  updateDiagram({ txHub, distancia, distRawM, pt, perdaKm, pn, nodePower, statusFaixa });
}

// -----------------------------------------------------------------------
// RENDERIZA RESULTADOS
// -----------------------------------------------------------------------
function renderResults({ txHub, distancia, pt, perdaKm, pn, nodePower, variacao, pkmFaixa, varFaixa, statusFaixa, eventoDb, eventoDistM }) {
  const cfg = faixaConfig[statusFaixa];

  // KPIs
  document.getElementById('res-perda-km').textContent  = fmt(perdaKm);
  document.getElementById('res-pn').textContent         = fmt(pn);
  document.getElementById('res-node-power').textContent = nodePower !== null && !isNaN(nodePower) ? fmt(nodePower) : '—';
  document.getElementById('res-variacao').textContent   = variacao !== null ? fmt(variacao) : '—';

  // Status dots on KPI cards
  const pkmDot = document.getElementById('res-perda-status');
  pkmDot.style.background = faixaConfig[pkmFaixa].dotColor;

  const varDot = document.getElementById('res-variacao-status');
  varDot.style.background = varFaixa ? faixaConfig[varFaixa].dotColor : '#4e5468';

  // Banner
  const banner = document.getElementById('status-banner');
  banner.className = `status-banner ${cfg.cssClass}`;
  document.getElementById('status-icon').textContent = cfg.emoji;
  document.getElementById('status-label').textContent = cfg.label;
  document.getElementById('status-desc').textContent  = faixaDesc[statusFaixa];

  // Analysis bullets
  const list = document.getElementById('analysis-list');
  const bullets = buildBullets({ txHub, distancia, pt, perdaKm, pn, nodePower, variacao, pkmFaixa, varFaixa, eventoDb, eventoDistM });
  list.innerHTML = bullets.map(b => `<li class="${b.cls}">${b.text}</li>`).join('');

  // Show results
  document.getElementById('result-empty').classList.add('hidden');
  document.getElementById('result-content').classList.remove('hidden');
}

function buildBullets({ txHub, distancia, pt, perdaKm, pn, nodePower, variacao, pkmFaixa, varFaixa, eventoDb, eventoDistM }) {
  const bullets = [];

  // 0. Evento OTDR pontual
  if (!isNaN(eventoDb) && !isNaN(eventoDistM)) {
    const distKm = (eventoDistM / 1000).toFixed(3).replace('.', ',');
    if (eventoDb <= 0.3) {
      bullets.push({ cls: 'ok',   text: `✅ Evento OTDR: ${fmt(eventoDb, 2)} dB em ${eventoDistM.toLocaleString('pt-BR')} m (${distKm} km) — Evento normal.` });
    } else if (eventoDb <= 0.5) {
      bullets.push({ cls: 'warn', text: `⚠️ Evento OTDR: ${fmt(eventoDb, 2)} dB em ${eventoDistM.toLocaleString('pt-BR')} m (${distKm} km) — Elevado, verificar emenda/conector nesse ponto.` });
    } else {
      bullets.push({ cls: 'bad',  text: `🚨 Evento OTDR crítico: ${fmt(eventoDb, 2)} dB em ${eventoDistM.toLocaleString('pt-BR')} m (${distKm} km) — Intervenção necessária na emenda ou conector.` });
    }
  }

  // 1. Perda por km
  if (perdaKm <= 0.4) {
    bullets.push({ cls: 'ok', text: `✅ Perda por km: ${fmt(perdaKm)} dB/km — Dentro da normalidade (≤ 0,4 dB/km).` });
  } else if (perdaKm <= 0.6) {
    bullets.push({ cls: 'warn', text: `⚠️ Perda por km: ${fmt(perdaKm)} dB/km — Levemente elevada (referência: ≤ 0,4 dB/km). Investigar emendas ou conectores.` });
  } else {
    bullets.push({ cls: 'bad', text: `🚨 Perda por km: ${fmt(perdaKm)} dB/km — ACIMA do aceitável. Verificar a fibra, emendas e conectores do trecho.` });
  }

  // 2. Potência nominal calculada
  bullets.push({ cls: 'info', text: `ℹ️ Potência Nominal do Node (PN): TX HUB (${fmt(txHub)}) − PT (${fmt(pt)}) − 1 dB = ${fmt(pn)} dBm.` });

  // 3. Variação de potência
  if (nodePower !== null && !isNaN(nodePower)) {
    const diff = nodePower - pn;
    const sign = diff >= 0 ? '+' : '';
    if (variacao <= 0.8) {
      bullets.push({ cls: 'ok', text: `✅ Variação de potência: ${sign}${fmt(diff)} dB — Dentro do normal (espera-se até 0,8 dB de variação).` });
    } else if (variacao <= 1.5) {
      bullets.push({ cls: 'warn', text: `⚠️ Variação de potência: ${sign}${fmt(diff)} dB — Em zona de alerta. Monitorar o node.` });
    } else {
      bullets.push({ cls: 'bad', text: `🚨 Variação de potência: ${sign}${fmt(diff)} dB — Variação significativa! Possível problema no receptor ou conectorização.` });
    }
  } else {
    bullets.push({ cls: 'info', text: `ℹ️ Potência medida no node não informada — preencha o Passo 5 para calcular a variação.` });
  }

  // 4. Distância
  bullets.push({ cls: 'info', text: `📏 Enlace de ${fmt(distancia)} km com perda total de ${fmt(pt)} dB.` });

  return bullets;
}

// -----------------------------------------------------------------------
// ATUALIZA DIAGRAMA
// -----------------------------------------------------------------------
function updateDiagram({ txHub, distancia, distRawM, pt, perdaKm, pn, nodePower, statusFaixa }) {
  const distLabel = currentDistUnit === 'm'
    ? `${distRawM.toLocaleString('pt-BR')} m (${fmt(distancia, 3)} km)`
    : `${fmt(distancia, 3)} km`;

  document.getElementById('diag-txhub').textContent   = `${fmt(txHub)} dBm`;
  document.getElementById('diag-dist').textContent    = distLabel;
  document.getElementById('diag-loss').textContent    = `Perda: ${fmt(pt)} dB (${fmt(perdaKm)} dB/km)`;
  document.getElementById('diag-pn').textContent      = `PN: ${fmt(pn)} dBm`;
  document.getElementById('diag-measured').textContent= nodePower !== null && !isNaN(nodePower) ? `Medido: ${fmt(nodePower)} dBm` : 'Medido: —';

  const dot = document.getElementById('diag-status-dot');
  dot.style.background = faixaConfig[statusFaixa].dotColor;
  dot.style.boxShadow  = `0 0 8px ${faixaConfig[statusFaixa].dotColor}`;
}

// -----------------------------------------------------------------------
// UTILITÁRIOS
// -----------------------------------------------------------------------
function fmt(n, decimals = 1) {
  if (isNaN(n) || n === null) return '—';
  return n.toFixed(decimals).replace('.', ',');
}

function worstFaixa(a, b) {
  const order = ['ideal', 'alerta', 'intermit', 'critico'];
  return order[Math.max(order.indexOf(a), order.indexOf(b))];
}

function shakeButton() {
  const btn = document.getElementById('btn-calculate');
  btn.style.animation = 'shake 0.4s ease';
  btn.addEventListener('animationend', () => { btn.style.animation = ''; }, { once: true });
}

function resetar() {
  ['tx-hub', 'distancia', 'perda-total', 'potencia-node-dbm', 'potencia-node-vdc', 'evento-db', 'evento-dist'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('perda-km-display').textContent = '—';
  document.getElementById('perda-km-display').style.color = '';
  document.getElementById('pn-display').textContent = '—';
  document.getElementById('vdc-converted').classList.add('hidden');
  document.getElementById('dist-converted').classList.add('hidden');
  document.getElementById('otdr-event-result').classList.add('hidden');

  // Reset results
  document.getElementById('result-empty').classList.remove('hidden');
  document.getElementById('result-content').classList.add('hidden');

  // Reset diagram
  document.getElementById('diag-txhub').textContent   = '— dBm';
  document.getElementById('diag-dist').textContent    = '—';
  document.getElementById('diag-loss').textContent    = 'Perda: — dB';
  document.getElementById('diag-pn').textContent      = 'PN: — dBm';
  document.getElementById('diag-measured').textContent= 'Medido: — dBm';
  document.getElementById('diag-status-dot').style.background = '';
  document.getElementById('diag-status-dot').style.boxShadow  = '';

  // Clear table highlights
  document.querySelectorAll('#table-body tr').forEach(tr => tr.classList.remove('highlighted'));
}

// Shake animation via JS injection (fallback)
const shakeKeyframe = `@keyframes shake {
  0%,100% { transform: translateX(0); }
  20%      { transform: translateX(-6px); }
  40%      { transform: translateX(6px); }
  60%      { transform: translateX(-4px); }
  80%      { transform: translateX(4px); }
}`;
const styleEl = document.createElement('style');
styleEl.textContent = shakeKeyframe;
document.head.appendChild(styleEl);
