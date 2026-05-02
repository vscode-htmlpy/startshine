const APP_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz3chsvKmTlzpT-zzrvLiIZpoBm1atR_0aasteqkSTTU89W-9uE3yTiC-9v3555Mf0j/exec';
const ADMIN_PASSWORD = 'shine2026';
const STORAGE_KEY = 'shineSubmissions';
const hiddenIframe = document.getElementById('hidden_iframe');
let waitingSubmission = false;

document.getElementById('shineForm').action = APP_SCRIPT_URL;
updateSignupCount();

function saveSubmission(data) {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  list.unshift(data);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
  updateSignupCount();
}

function loadSubmissions() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function updateSignupCount() {
  const count = loadSubmissions().length;
  const countEl = document.getElementById('signupCount');
  if (countEl) countEl.textContent = `Total de inscritos: ${count}`;
}

function getAgeGroupCounts() {
  const rows = loadSubmissions();
  const counts = { '12-13': 0, '14-16': 0, '17-18': 0 };
  rows.forEach(item => {
    const age = parseInt(item.idade, 10);
    if (age >= 12 && age <= 13) counts['12-13']++;
    else if (age >= 14 && age <= 16) counts['14-16']++;
    else if (age >= 17 && age <= 18) counts['17-18']++;
  });
  return counts;
}

function renderAgeChart() {
  const chart = document.getElementById('ageChartCard');
  const wrapper = document.getElementById('ageChartWrapper');
  const counts = getAgeGroupCounts();
  const total = counts['12-13'] + counts['14-16'] + counts['17-18'];
  if (!wrapper || !chart) return;
  chart.style.display = 'block';
  if (total === 0) {
    wrapper.innerHTML = '<div style="color: var(--texto-claro); font-size: 14px;">Ainda não há cadastros com idade válida para o gráfico.</div>';
    return;
  }
  wrapper.innerHTML = '';
  Object.entries(counts).forEach(([range, value]) => {
    const percent = total ? Math.round((value / total) * 100) : 0;
    const row = document.createElement('div');
    row.className = 'chart-bar';
    row.innerHTML = `
      <div>
        <div class="chart-bar-label">${range} anos</div>
        <div class="chart-bar-graph"><div class="chart-bar-fill" style="width: ${percent}%;"></div></div>
      </div>
      <div class="chart-bar-value">${value} (${percent}%)</div>
    `;
    wrapper.appendChild(row);
  });
}

function renderAdminTable() {
  const rows = loadSubmissions();
  document.getElementById('adminCount').textContent = `Total de inscritos: ${rows.length}`;
  updateSignupCount();
  renderAgeChart();
  const body = document.getElementById('adminTableBody');
  body.innerHTML = '';
  if (!rows.length) {
    body.innerHTML = '<tr><td colspan="11" style="text-align:center;color:var(--texto-claro);padding:18px;">Nenhum cadastro encontrado.</td></tr>';
    return;
  }
  rows.forEach((item, index) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.nome}</td>
      <td>${item.aniversario}</td>
      <td>${item.idade}</td>
      <td>${item.whatsapp}</td>
      <td>${item.responsavel}</td>
      <td>${item.telResponsavel}</td>
      <td>${item.supere}</td>
      <td>${item.lider}</td>
      <td>${item.dataEnvio}</td>
      <td>${item.horaEnvio}</td>
      <td>
        <button type="button" class="btn-inline" onclick="editEntry(${index})">Editar</button>
        <button type="button" class="btn-inline btn-danger" onclick="deleteEntry(${index})">Excluir</button>
      </td>
    `;
    body.appendChild(tr);
  });
}

function showAdminResult(show) {
  document.getElementById('adminResult').style.display = show ? 'block' : 'none';
}

function showAdminStatus(message) {
  const status = document.getElementById('adminStatus');
  status.textContent = message;
  status.style.display = 'inline';
  setTimeout(() => {
    status.style.display = 'none';
    status.textContent = '';
  }, 3000);
}

function maskPhone(el) {
  el.addEventListener('input', function() {
    let v = this.value.replace(/\D/g, '').slice(0, 11);
    if (v.length > 6) v = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
    else if (v.length > 2) v = `(${v.slice(0,2)}) ${v.slice(2)}`;
    else if (v.length) v = `(${v}`;
    this.value = v;
  });
}
maskPhone(document.getElementById('whatsapp'));
maskPhone(document.getElementById('telResponsavel'));

document.getElementById('aniversario').addEventListener('change', function() {
  const d = new Date(this.value + 'T00:00:00');
  if (isNaN(d)) return;
  const hoje = new Date();
  let age = hoje.getFullYear() - d.getFullYear();
  if (hoje.getMonth() < d.getMonth() || (hoje.getMonth() === d.getMonth() && hoje.getDate() < d.getDate())) age--;
  document.getElementById('idade').value = age >= 0 ? age : '';
});

document.querySelectorAll('input[name="supere"]').forEach(radio => {
  radio.addEventListener('change', function() {
    const liderField = document.getElementById('liderField');
    liderField.classList.toggle('open', this.value === 'Sim');
    if (this.value !== 'Sim') document.getElementById('lider').value = '';
  });
});

function showError(id, visible) {
  document.getElementById(id).classList.toggle('show', visible);
}

function validar() {
  let ok = true;
  const nome = document.getElementById('nome').value.trim();
  const aniversario = document.getElementById('aniversario').value;
  const whatsapp = document.getElementById('whatsapp').value.replace(/\D/g, '');
  const responsavel = document.getElementById('responsavel').value.trim();
  const supere = document.querySelector('input[name="supere"]:checked');

  showError('err-nome', !nome);
  showError('err-aniversario', !aniversario);
  showError('err-whatsapp', whatsapp.length < 10);
  showError('err-responsavel', !responsavel);
  showError('err-supere', !supere);

  if (!nome || !aniversario || whatsapp.length < 10 || !responsavel || !supere) ok = false;
  return ok;
}

function setLoading(isLoading) {
  const btn = document.getElementById('btnEnviar');
  btn.disabled = isLoading;
  btn.textContent = isLoading ? 'Enviando...' : '✨ Enviar Cadastro';
}

function clearFormFields() {
  const form = document.getElementById('shineForm');
  form.reset();
  document.getElementById('idade').value = '';
  document.getElementById('liderField').classList.remove('open');
  showError('err-nome', false);
  showError('err-aniversario', false);
  showError('err-whatsapp', false);
  showError('err-responsavel', false);
  showError('err-supere', false);
}

hiddenIframe.addEventListener('load', function() {
  if (!waitingSubmission) return;
  waitingSubmission = false;
  document.getElementById('successBox').classList.add('show');
  setTimeout(() => document.getElementById('successBox').classList.remove('show'), 6000);
  clearFormFields();
  setLoading(false);
});

function enviar() {
  if (!validar()) return;

  const agora = new Date();
  document.getElementById('dataEnvio').value = agora.toLocaleDateString('pt-BR');
  document.getElementById('horaEnvio').value = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  saveSubmission({
    nome: document.getElementById('nome').value.trim(),
    aniversario: document.getElementById('aniversario').value,
    idade: document.getElementById('idade').value || '',
    whatsapp: document.getElementById('whatsapp').value.trim(),
    responsavel: document.getElementById('responsavel').value.trim(),
    telResponsavel: document.getElementById('telResponsavel').value.trim(),
    supere: document.querySelector('input[name="supere"]:checked').value,
    lider: document.getElementById('lider').value.trim(),
    dataEnvio: document.getElementById('dataEnvio').value,
    horaEnvio: document.getElementById('horaEnvio').value
  });

  waitingSubmission = true;
  setLoading(true);
  document.getElementById('shineForm').submit();
}

document.getElementById('adminBtn').addEventListener('click', function() {
  const pass = document.getElementById('adminPassword').value.trim();
  const err = document.getElementById('err-admin');
  const result = document.getElementById('adminResult');

  if (pass === ADMIN_PASSWORD) {
    err.style.display = 'none';
    result.style.display = 'block';
    renderAdminTable();
    document.getElementById('ageChartCard').style.display = 'block';
  } else {
    err.style.display = 'block';
    result.style.display = 'none';
    document.getElementById('ageChartCard').style.display = 'none';
  }
});

document.getElementById('copyListBtn').addEventListener('click', function() {
  const rows = loadSubmissions();
  if (!rows.length) return;

  const header = ['Nome', 'Aniversário', 'Idade', 'WhatsApp', 'Responsável', 'Telefone', 'Supere', 'Líder', 'Data', 'Hora'];
  const lines = [header.join(' - ')];
  rows.forEach(item => {
    lines.push([
      item.nome,
      item.aniversario,
      item.idade,
      item.whatsapp,
      item.responsavel,
      item.telResponsavel,
      item.supere,
      item.lider,
      item.dataEnvio,
      item.horaEnvio
    ].join(' - '));
  });

  const text = lines.join('\n');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      const notice = document.getElementById('copyNotice');
      notice.style.display = 'inline';
      setTimeout(() => notice.style.display = 'none', 3000);
    }).catch(() => {
      fallbackCopyText(text);
    });
  } else {
    fallbackCopyText(text);
  }
});

function fallbackCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try {
    const success = document.execCommand('copy');
    if (success) {
      const notice = document.getElementById('copyNotice');
      notice.style.display = 'inline';
      setTimeout(() => notice.style.display = 'none', 3000);
    } else {
      alert('Não foi possível copiar a lista.');
    }
  } catch (err) {
    alert('Não foi possível copiar a lista.');
  }
  document.body.removeChild(textarea);
}

function deleteEntry(index) {
  const rows = loadSubmissions();
  const item = rows[index];
  if (!item) return;
  if (!confirm(`Tem certeza que deseja excluir o cadastro de ${item.nome}?`)) return;
  rows.splice(index, 1);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  updateSignupCount();
  renderAdminTable();
  showAdminStatus('Cadastro excluído com sucesso.');
}

function editEntry(index) {
  const rows = loadSubmissions();
  const item = rows[index];
  if (!item) return;
  if (!confirm(`Deseja editar o cadastro de ${item.nome}?`)) return;

  const updated = {
    nome: prompt('Nome completo:', item.nome) || item.nome,
    aniversario: prompt('Aniversário (AAAA-MM-DD):', item.aniversario) || item.aniversario,
    idade: prompt('Idade:', item.idade) || item.idade,
    whatsapp: prompt('WhatsApp:', item.whatsapp) || item.whatsapp,
    responsavel: prompt('Responsável:', item.responsavel) || item.responsavel,
    telResponsavel: prompt('Telefone do responsável:', item.telResponsavel) || item.telResponsavel,
    supere: prompt('Supere (Sim/Não):', item.supere) || item.supere,
    lider: prompt('Líder do Supere:', item.lider) || item.lider,
    dataEnvio: prompt('Data de envio (pt-BR):', item.dataEnvio) || item.dataEnvio,
    horaEnvio: prompt('Hora de envio:', item.horaEnvio) || item.horaEnvio
  };

  if (!confirm('Salvar alterações deste cadastro?')) return;
  rows[index] = updated;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
  updateSignupCount();
  renderAdminTable();
  showAdminStatus('Cadastro atualizado com sucesso.');
}
