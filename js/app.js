import { channels, checklist, draftAlert, horizons, initialAlert, risk, streets, types } from './data.js';
import { drawMap } from './map.js';
import { insert, loadPlan, readAll, savePlan } from './storage.js';

const main = document.querySelector('main');
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const homeStreet = streets[1];
let horizonIndex = 1;
let selectedStreet = homeStreet;
let showRoute = false;
let approvalPending = false;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function badge(level) {
  return `<span class="badge ${risk[level].className}">${level}</span>`;
}

function sectionTitle(title, subtitle) {
  return `<div class="section-title"><h1>${title}</h1><p>${subtitle}</p></div>`;
}

function shelter() {
  return `<div class="shelter"><div class="shelter-icon" aria-hidden="true">⌂</div><div><strong>Escola Paulo Freire</strong>
    <p>R. do Sol, 120 · 450 m · cerca de 8 min a pé</p><small>Rota sem degraus no cenário demonstrativo</small></div></div>`;
}

function home() {
  main.innerHTML = `${sectionTitle('Sua rua', 'Rua das Acácias, Jardim Esperança')}
    <div class="home-grid">
      <div class="stack">
        <section class="risk-hero" aria-labelledby="risk-title">
          <span class="risk-label">⚠︎ &nbsp; RISCO ALTO · SIMULAÇÃO</span>
          <h2 id="risk-title">Alagamento provável nas próximas 2 horas</h2>
          <p>Probabilidade de 78% no cenário. Confirmação simulada às 14h02.</p>
          <div class="hero-periods">${horizons.map((h, index) => `<a href="#mapa?${h}">${h} h · ${homeStreet.levels[index]}</a>`).join('')}</div>
        </section>
        <section class="home-actions">
          <h2>O que fazer agora</h2>
          <ol class="steps card">
            <li>Suba móveis e eletrodomésticos do chão.</li>
            <li>Guarde documentos e remédios em local alto.</li>
            <li>Consulte o abrigo indicado no cenário de treinamento.</li>
          </ol>
          <div class="home-buttons">
            <a href="#mapa?rota" class="button primary">Ver rota até o abrigo (450 m)</a>
            <a href="#relatar" class="button secondary">Relatar problema na minha rua</a>
          </div>
        </section>
      </div>
      <aside class="stack">
        ${shelter()}
        <section class="card weather" aria-labelledby="weather-title">
          <h2 id="weather-title">Tempo em São Paulo</h2>
          <p>Consulta meteorológica independente do cenário de enchente.</p>
          <div id="weather-result" role="status"></div>
          <button class="button secondary" id="weather-button" type="button">Consultar condições atuais</button>
          <a class="attribution" href="https://open-meteo.com/">Dados meteorológicos: Open-Meteo</a>
        </section>
      </aside>
    </div>`;
  main.querySelector('#weather-button').addEventListener('click', loadWeather);
}

async function loadWeather(event) {
  const button = event.currentTarget;
  const result = main.querySelector('#weather-result');
  button.disabled = true;
  result.textContent = 'Consultando o Open-Meteo…';
  const endpoint = new URL('https://api.open-meteo.com/v1/forecast');
  endpoint.search = new URLSearchParams({
    latitude: '-23.5505',
    longitude: '-46.6333',
    current: 'temperature_2m,precipitation',
    timezone: 'America/Sao_Paulo',
  });
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Falha na consulta');
    const { current } = await response.json();
    if (!Number.isFinite(current?.temperature_2m) || !Number.isFinite(current?.precipitation)) {
      throw new Error('Dados meteorológicos incompletos');
    }
    result.textContent = `${number.format(current.temperature_2m)} °C · ${number.format(current.precipitation)} mm de precipitação no intervalo atual.`;
  } catch {
    result.textContent = 'Não foi possível consultar o tempo agora. Tente novamente quando houver conexão.';
  } finally {
    button.disabled = false;
    button.textContent = 'Consultar novamente';
  }
}

function map(query) {
  if (query) {
    const requestedIndex = horizons.indexOf(Number(query));
    horizonIndex = requestedIndex < 0 ? 1 : requestedIndex;
    selectedStreet = homeStreet;
    showRoute = query === 'rota';
  }
  main.innerHTML = `${sectionTitle('Mapa de risco', 'Jardim Esperança · Cenário demonstrativo')}
    <div class="map-grid">
      <section class="card map-card" aria-label="Mapa demonstrativo">
        <fieldset class="segments"><legend class="sr-only">Horizonte de risco</legend>
          ${horizons.map((h, index) => `<label><input type="radio" name="horizon" value="${index}" ${index === horizonIndex ? 'checked' : ''}><span>Próx. ${h} h</span></label>`).join('')}
        </fieldset>
        <canvas width="912" height="782" role="img" id="risk-map"></canvas>
        <div class="legend">${Object.keys(risk).map(badge).join('')} <span class="badge shelter-badge">⌂ Abrigo</span></div>
        <button id="route-button" class="button secondary" type="button"></button>
        <p id="route-detail" class="small muted" hidden>Traçado ilustrativo a partir da Rua das Acácias. Destino: Escola Paulo Freire, R. do Sol, 120.</p>
      </section>
      <aside class="stack">
        <section class="card streets">
          <h2>Risco por rua</h2>
          <div class="street-options">${streets.map(street => `<button type="button" data-street="${street.id}"><strong>${street.name}</strong><span class="street-level"></span></button>`).join('')}</div>
        </section>
        <section class="card map-detail" id="map-detail" aria-live="polite"></section>
      </aside>
    </div>`;
  main.querySelector('.segments').addEventListener('change', event => {
    horizonIndex = Number(event.target.value);
    refreshMap();
  });
  main.querySelector('.street-options').addEventListener('click', event => {
    const button = event.target.closest('[data-street]');
    if (!button) return;
    selectedStreet = streets.find(street => street.id === button.dataset.street);
    refreshMap();
  });
  main.querySelector('#route-button').addEventListener('click', () => {
    showRoute = !showRoute;
    refreshMap();
  });
  refreshMap();
}

function refreshMap() {
  const canvas = main.querySelector('#risk-map');
  canvas.setAttribute('aria-label', `Mapa esquemático com ${selectedStreet.name} em destaque. Os níveis estão na lista de ruas.`);
  drawMap(canvas, horizonIndex, selectedStreet, showRoute);
  for (const button of main.querySelectorAll('[data-street]')) {
    const street = streets.find(item => item.id === button.dataset.street);
    button.setAttribute('aria-pressed', String(street === selectedStreet));
    button.querySelector('.street-level').innerHTML = badge(street.levels[horizonIndex]);
  }
  const routeButton = main.querySelector('#route-button');
  routeButton.textContent = showRoute ? 'Ocultar rota ilustrativa' : 'Mostrar rota ilustrativa';
  routeButton.setAttribute('aria-expanded', String(showRoute));
  routeButton.setAttribute('aria-controls', 'route-detail');
  main.querySelector('#route-detail').hidden = !showRoute;
  main.querySelector('#map-detail').innerHTML = `<h2>${selectedStreet.name}</h2>
    <p>${badge(selectedStreet.levels[horizonIndex])} <span class="muted">nas próximas ${horizons[horizonIndex]} h</span></p>
    <p>Relatos no cenário: <strong>${selectedStreet.reports}</strong></p>
    <p>Abrigo de referência: Escola Paulo Freire.</p>`;
}

function report() {
  main.innerHTML = `${sectionTitle('Relatar problema', 'Registre uma ocorrência para testar o fluxo comunitário.')}
    <form id="report-form" class="card form narrow">
      <fieldset><legend>O que está acontecendo?</legend>
        <div class="report-types">${types.map((type, index) => `<label><input type="radio" name="type" value="${index}" required><span>${type}</span></label>`).join('')}</div>
      </fieldset>
      <div><label for="photo">Foto (opcional)</label><input id="photo" name="photo" type="file" accept="image/*"><small class="muted">Até 5 MB.</small></div>
      <div><label for="street">Rua da ocorrência</label><select id="street" name="street">${streets.map(street => `<option value="${street.id}" ${street === homeStreet ? 'selected' : ''}>${street.name}</option>`).join('')}</select></div>
      <div><button type="button" class="button secondary" id="locate">Usar minha localização</button><p id="location-status" role="status" class="small muted">Opcional. As coordenadas ficam neste navegador.</p></div>
      <div><label for="details">Detalhes (opcional)</label><textarea id="details" name="details" rows="3" maxlength="350" placeholder="Ex.: água cobrindo parte da rua"></textarea></div>
      <p class="inline-note">Você também pode registrar o relato sem internet, após abrir o aplicativo pela primeira vez. Ele aparece no painel deste navegador.</p>
      <button class="button primary" type="submit">Salvar relato</button>
      <p class="form-status" id="report-status" role="status"></p>
    </form>`;
  const form = main.querySelector('#report-form');
  const locationStatus = form.querySelector('#location-status');
  const status = form.querySelector('#report-status');
  const locate = form.querySelector('#locate');
  const input = form.elements.photo;
  let coordinates = null;
  let locationRequest = 0;

  locate.addEventListener('click', () => {
    if (coordinates) {
      coordinates = null;
      locate.textContent = 'Usar minha localização';
      locationStatus.textContent = 'Localização removida do relato.';
      return;
    }
    if (!navigator.geolocation) {
      locationStatus.textContent = 'Localização indisponível neste navegador.';
      return;
    }
    const request = ++locationRequest;
    locate.disabled = true;
    locationStatus.textContent = 'Solicitando localização…';
    navigator.geolocation.getCurrentPosition(position => {
      if (request !== locationRequest) return;
      const { latitude, longitude } = position.coords;
      coordinates = [latitude.toFixed(4), longitude.toFixed(4)];
      locate.disabled = false;
      locate.textContent = 'Remover localização';
      locationStatus.textContent = `Localização adicionada: ${coordinates.join(', ')}`;
    }, () => {
      if (request !== locationRequest) return;
      locate.disabled = false;
      locationStatus.textContent = 'Não foi possível obter sua localização. Você pode salvar pela rua selecionada.';
    }, { timeout: 8000 });
  });

  input.addEventListener('change', () => input.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const photo = input.files[0] ?? null;
    if (photo && (!photo.type.startsWith('image/') || photo.size > 5 * 1024 * 1024)) {
      input.setCustomValidity('Escolha uma imagem de até 5 MB.');
      input.reportValidity();
      return;
    }
    const submit = event.submitter;
    submit.disabled = true;
    status.textContent = '';
    const data = new FormData(form);
    try {
      await insert('reports', {
        type: types[Number(data.get('type'))],
        streetId: data.get('street'),
        details: data.get('details').trim(),
        coordinates,
        photo,
        createdAt: Date.now(),
      });
      form.reset();
      coordinates = null;
      locationRequest += 1;
      locate.disabled = false;
      locate.textContent = 'Usar minha localização';
      locationStatus.textContent = 'Opcional. As coordenadas ficam neste navegador.';
      status.textContent = 'Relato salvo. Você pode vê-lo no Painel da Defesa Civil deste navegador.';
    } catch {
      status.textContent = 'Não foi possível salvar o relato neste navegador. Seus campos continuam preenchidos.';
    } finally {
      submit.disabled = false;
    }
  });
}

function plan() {
  const items = loadPlan();
  main.innerHTML = `${sectionTitle('Plano familiar', 'Casa da Rua das Acácias · 4 pessoas no cenário demonstrativo')}
    <div class="plan-grid">
      <section class="card plan" aria-labelledby="plan-title">
        <h2 id="plan-title">Checklist de preparação</h2>
        <p id="plan-count" role="status"></p><progress max="6" aria-label="Itens concluídos"></progress>
        <div class="checklist">${checklist.map((item, index) => `<label><input type="checkbox" data-index="${index}" ${items[index] ? 'checked' : ''}>${item}</label>`).join('')}</div>
        <p id="plan-status" role="status" class="small"></p>
      </section>
      <aside class="stack">
        ${shelter()}
        <div class="card plan-links"><h2>Contatos de emergência</h2>
          <dl class="contacts"><div><dt>Defesa Civil</dt><dd>199</dd></div><div><dt>Bombeiros</dt><dd>193</dd></div><div><dt>SAMU</dt><dd>192</dd></div></dl>
          <button id="print" type="button" class="button secondary">Imprimir plano</button>
        </div>
      </aside>
    </div>`;
  const section = main.querySelector('.plan');
  function update() {
    const count = items.filter(Boolean).length;
    section.querySelector('#plan-count').textContent = `${count} de ${checklist.length} itens prontos`;
    section.querySelector('progress').value = count;
  }
  update();
  section.addEventListener('change', event => {
    const input = event.target;
    items[Number(input.dataset.index)] = input.checked;
    update();
    try {
      savePlan(items);
      section.querySelector('#plan-status').textContent = '';
    } catch {
      section.querySelector('#plan-status').textContent = 'O navegador não conseguiu guardar alterações para a próxima visita.';
    }
  });
  main.querySelector('#print').addEventListener('click', () => window.print());
}

function received() {
  main.innerHTML = `${sectionTitle('Alerta recebido', 'Prévia da mensagem para o morador')}
    <div class="message-stage narrow stack">
      <article class="card message" aria-labelledby="message-heading"><h2 id="message-heading">Alerta de risco alto · simulação</h2>
        <p id="received-text">${initialAlert}</p><small id="received-time">Exemplo do cenário</small>
      </article>
      <button class="card audio-button" id="listen" type="button"><span aria-hidden="true">▶</span><strong>Ouvir o aviso</strong></button>
      <p id="audio-status" role="status"></p>
      <div class="card message"><p>Veja a localização do abrigo e a rota no mapa demonstrativo.</p>
        <a class="button primary" href="#mapa?rota">Abrir mapa de risco</a>
      </div>
    </div>`;
  const text = main.querySelector('#received-text');
  const time = main.querySelector('#received-time');
  const heading = main.querySelector('#message-heading');
  const status = main.querySelector('#audio-status');
  const listen = main.querySelector('#listen');
  readAll('alerts').then(alerts => {
    const latest = alerts.at(-1);
    if (!latest) return;
    text.textContent = latest.message;
    time.textContent = `Simulação registrada em ${date.format(latest.createdAt)}`;
    heading.textContent = 'Alerta simulado';
  }).catch(() => {});
  listen.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) {
      status.textContent = 'A leitura em voz alta está indisponível neste navegador.';
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`Aviso de demonstração. ${text.textContent}`);
    utterance.lang = 'pt-BR';
    utterance.onend = () => { status.textContent = ''; };
    utterance.onerror = () => { status.textContent = 'O navegador não conseguiu reproduzir o aviso.'; };
    status.textContent = 'Iniciando a leitura do aviso…';
    window.speechSynthesis.speak(utterance);
  });
}

function dashboard() {
  main.innerHTML = `${sectionTitle('Painel da Defesa Civil', 'Região: Jardim Esperança e entorno · Ambiente de demonstração')}
    <div class="metrics" aria-label="Resumo do cenário">
      <div class="card"><span>Ruas em risco alto ou crítico</span><strong>${streets.filter(street => ['Alto', 'Crítico'].includes(street.levels[1])).length}</strong></div>
      <div class="card"><span>Alertas aguardando aprovação</span><strong id="pending-count">1</strong></div>
      <div class="card"><span>Relatos abertos</span><strong id="report-count">11</strong></div>
      <div class="card"><span>Moradores nas ruas de risco</span><strong>312</strong></div>
    </div>
    <div class="dashboard-grid">
      <div class="stack">
        <section class="card priority">
          <h2>Ruas por prioridade</h2>
          <div class="table-scroll" tabindex="0" aria-label="Tabela de prioridade das ruas">
            <table>
              <thead><tr><th scope="col">Rua</th><th scope="col">Risco em 3 h</th><th scope="col">Probabilidade</th><th scope="col">Relatos</th><th scope="col">Córrego</th></tr></thead>
              <tbody>${streets.map(street => `<tr><th scope="row">${street.name}</th><td>${badge(street.levels[1])}</td><td>${street.probability}%</td><td data-count="${street.id}">${street.reports}</td><td>${street.water}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        </section>
        <section class="card records">
          <h2>Relatos salvos neste navegador</h2>
          <div id="local-reports" aria-live="polite">Carregando relatos…</div>
        </section>
        <section class="card records">
          <h2>Histórico de disparos simulados</h2>
          <div id="alert-history" aria-live="polite">Carregando histórico…</div>
        </section>
      </div>
      <form id="approval" class="card form approval">
        <h2>Revisar e simular disparo</h2>
        <div><label for="agent">Nome do agente no cenário</label><input id="agent" name="agent" required maxlength="80" placeholder="Ex.: Agente de demonstração"></div>
        <div><label for="message">Mensagem do alerta</label><textarea id="message" name="message" rows="5" required maxlength="160" aria-describedby="message-count">${draftAlert}</textarea>
          <small id="message-count"></small></div>
        <fieldset><legend>Canais simulados</legend><div class="channel-options">
          ${channels.map((channel, index) => `<label><input type="checkbox" name="channel" value="${channel}" ${index < 3 ? 'checked' : ''}> ${channel}</label>`).join('')}
        </div></fieldset>
        <button id="review-button" type="button" class="button secondary">1. Revisar mensagem</button>
        <div id="approval-preview" class="preview" hidden></div>
        <button id="confirm-button" type="submit" class="button danger" disabled>2. Confirmar disparo simulado</button>
        <p id="approval-status" class="form-status" role="status"></p>
      </form>
    </div>`;
  const form = main.querySelector('#approval');
  const message = form.elements.message;
  const count = form.querySelector('#message-count');
  const status = form.querySelector('#approval-status');
  const confirm = form.querySelector('#confirm-button');
  const reviewButton = form.querySelector('#review-button');
  const preview = form.querySelector('#approval-preview');
  const history = main.querySelector('#alert-history');
  const pending = main.querySelector('#pending-count');
  let review = null;
  let alerts = [];

  function updateHistory() {
    pending.textContent = alerts.length ? '0' : '1';
    history.innerHTML = alerts.length ? `<ul class="record-list">${[...alerts].reverse().map(alert => `<li>
      <strong>${escapeHTML(alert.agent)}</strong> · ${date.format(alert.createdAt)}
      <p>${escapeHTML(alert.message)}</p><small>${alert.channels.map(escapeHTML).join(', ')}</small>
    </li>`).join('')}</ul>` : '<p class="muted">Nenhum disparo simulado registrado.</p>';
  }

  readAll('alerts').then(savedAlerts => {
    alerts = savedAlerts;
    updateHistory();
  }).catch(() => { history.textContent = 'Histórico indisponível neste navegador.'; });

  const localReports = main.querySelector('#local-reports');
  const totalReports = main.querySelector('#report-count');
  const tableCounts = [...main.querySelectorAll('[data-count]')];
  readAll('reports').then(reports => {
    totalReports.textContent = String(streets.reduce((sum, street) => sum + street.reports, 0) + reports.length);
    for (const cell of tableCounts) {
      const street = streets.find(item => item.id === cell.dataset.count);
      cell.textContent = String(street.reports + reports.filter(item => item.streetId === street.id).length);
    }
    localReports.innerHTML = reports.length ? `<ul class="record-list">${[...reports].reverse().map(item => `<li>
      <details><summary><strong>${escapeHTML(item.type)}</strong> · ${streets.find(street => street.id === item.streetId)?.name ?? 'Rua selecionada'}</summary>
      <p>${date.format(item.createdAt)}${item.details ? ' · ' + escapeHTML(item.details) : ''}</p>
      ${item.coordinates ? `<p>Coordenadas: ${escapeHTML(item.coordinates.join(', '))}</p>` : ''}
      ${item.photo ? `<button class="button secondary" type="button" data-photo="${item.id}">Ver foto</button>` : ''}
      </details></li>`).join('')}</ul>` : '<p class="muted">Nenhum relato salvo. Os valores da tabela incluem os exemplos do cenário.</p>';
    localReports.addEventListener('click', event => {
      const button = event.target.closest('[data-photo]');
      if (!button) return;
      const item = reports.find(report => String(report.id) === button.dataset.photo);
      if (item) showPhoto(item.photo);
    });
  }).catch(() => { localReports.textContent = 'Relatos indisponíveis neste navegador.'; });

  function updateCount() {
    count.textContent = `${message.value.length} de 160 caracteres`;
  }

  updateCount();
  form.addEventListener('input', () => {
    updateCount();
    if (!review) return;
    review = null;
    confirm.disabled = true;
    preview.hidden = true;
    status.textContent = 'A mensagem foi alterada. Revise antes de confirmar.';
  });

  reviewButton.addEventListener('click', () => {
    if (!form.reportValidity() || approvalPending) return;
    const data = new FormData(form);
    const agent = data.get('agent').trim();
    const text = data.get('message').trim();
    const selectedChannels = data.getAll('channel');
    if (!agent || !text || !selectedChannels.length) {
      status.textContent = 'Preencha agente e mensagem e selecione pelo menos um canal.';
      return;
    }
    review = { agent, message: text, channels: selectedChannels };
    preview.innerHTML = `<strong>Prévia do aviso</strong><p>${escapeHTML(text)}</p><small>${selectedChannels.join(', ')}</small>`;
    preview.hidden = false;
    confirm.disabled = false;
    status.textContent = 'Prévia pronta. Confirme para registrar a simulação.';
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!review || approvalPending) return;
    const record = { ...review, createdAt: Date.now() };
    approvalPending = true;
    for (const field of form.elements) field.disabled = true;
    try {
      await insert('alerts', record);
      alerts.push(record);
      updateHistory();
      review = null;
      preview.hidden = true;
      status.textContent = 'Disparo simulado registrado. Veja a mensagem em Alerta recebido.';
    } catch {
      status.textContent = 'Não foi possível registrar o disparo. Você pode tentar novamente.';
    } finally {
      approvalPending = false;
      for (const field of form.elements) field.disabled = false;
      confirm.disabled = !review;
    }
  });
}

function showPhoto(photo) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Foto do relato');
  const url = URL.createObjectURL(photo);
  dialog.innerHTML = '<form method="dialog"><button class="button secondary">Fechar</button></form><img alt="Foto anexada ao relato">';
  dialog.querySelector('img').src = url;
  dialog.addEventListener('close', () => {
    URL.revokeObjectURL(url);
    dialog.remove();
  });
  document.body.append(dialog);
  dialog.showModal();
}

const views = { inicio: home, mapa: map, relatar: report, plano: plan, alerta: received, defesa: dashboard };

function navigate(moveFocus = false) {
  const [route, query] = location.hash.slice(1).split('?');
  const page = Object.hasOwn(views, route) ? route : 'inicio';
  window.speechSynthesis?.cancel();
  main.dataset.page = page;
  views[page](query);
  document.title = `${main.querySelector('h1').textContent} · AguaAlerta`;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === `#${page}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (moveFocus) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
window.addEventListener('hashchange', () => navigate(true));
navigate();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
