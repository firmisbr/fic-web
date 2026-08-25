const $ = (selector) => document.querySelector(selector);
const dropzone = $('#dropzone');
const fileInput = $('#fileInput');
const resultsPanel = $('#resultsPanel');
const cardsGrid = $('#cardsGrid');
const cardCount = $('#cardCount');
const status = $('#status');
const settingsPanel = $('#settingsPanel');
const settingsButton = $('#settingsButton');
const defaultFormat = $('#defaultFormat');
const autoQuality = $('#autoQuality');
const qualityRange = $('#qualityRange');
const qualityValue = $('#qualityValue');
const qualityRow = $('#qualityRow');
const settingsNote = $('#settingsNote');
const themeSelect = $('#themeSelect');
const downloadAllButton = $('#downloadAllButton');

const outputNames = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/avif': 'avif' };
const formatLabels = { 'image/png': 'PNG', 'image/jpeg': 'JPG', 'image/webp': 'WEBP', 'image/avif': 'AVIF' };
const defaultSettings = { downloadMode: 'auto', autoQuality: true, defaultFormat: 'image/webp', quality: 0.92, theme: 'light' };
let settings = { ...defaultSettings };
let items = [];
let nextId = 1;

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function setStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle('error', error);
}
function isImageFile(file) {
  return file && (file.type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|svg|tiff?|webp)$/i.test(file.name || ''));
}
function storageGet() {
  return new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) chrome.storage.local.get('ficSettings', (data) => resolve({ ...defaultSettings, ...(data.ficSettings || {}) }));
    else resolve({ ...defaultSettings, ...JSON.parse(localStorage.getItem('ficSettings') || '{}') });
  });
}
function storageSet() {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) chrome.storage.local.set({ ficSettings: settings });
  else localStorage.setItem('ficSettings', JSON.stringify(settings));
}
function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
}
function formatFromFile(file) {
  const known = file.type.split('/')[1];
  if (known) return known.replace('jpeg', 'jpg').toUpperCase();
  return (file.name.match(/\.([a-z0-9]+)$/i)?.[1] || 'IMG').toUpperCase();
}
function renderSettings() {
  document.querySelector(`input[name="downloadMode"][value="${settings.downloadMode}"]`).checked = true;
  defaultFormat.value = settings.defaultFormat;
  autoQuality.checked = settings.autoQuality;
  qualityRange.value = settings.quality;
  qualityValue.textContent = `${Math.round(settings.quality * 100)}%`;
  qualityRow.style.opacity = settings.autoQuality ? '.48' : '1';
  qualityRange.disabled = settings.autoQuality;
  themeSelect.value = settings.theme;
  document.documentElement.dataset.theme = settings.theme;
}
function saveSettings() {
  settings.downloadMode = document.querySelector('input[name="downloadMode"]:checked').value;
  settings.defaultFormat = defaultFormat.value;
  settings.autoQuality = autoQuality.checked;
  settings.quality = Number(qualityRange.value);
  settings.theme = themeSelect.value;
  storageSet();
  renderSettings();
  refreshDownloadButtons();
  settingsNote.textContent = 'Salvo. Vale para as próximas imagens adicionadas.';
  setTimeout(() => { settingsNote.textContent = 'As configurações são salvas automaticamente neste navegador.'; }, 2200);
}
function setSettingsOpen(open) {
  settingsPanel.classList.toggle('hidden', !open);
  settingsButton.setAttribute('aria-expanded', String(open));
  settingsButton.setAttribute('aria-label', open ? 'Fechar configurações' : 'Abrir configurações');
}
function updateCounters() {
  cardCount.textContent = items.length;
  resultsPanel.classList.toggle('hidden', items.length === 0);
  downloadAllButton.disabled = items.length === 0 || items.some(item => !item.outputBlob);
}
function refreshDownloadButtons() {
  items.forEach((item) => {
    const card = document.querySelector(`[data-id="${item.id}"]`);
    if (!card) return;
    const media = card.querySelector('.card-media');
    const currentButton = media.querySelector('.download-button');
    if (settings.downloadMode === 'manual' && !currentButton) {
      const button = document.createElement('button');
      button.className = 'download-button';
      button.type = 'button';
      button.setAttribute('aria-label', 'Baixar imagem convertida');
      button.title = item.outputBlob ? `Baixar ${formatLabels[item.targetType]}` : 'Aguardando conversão';
      button.textContent = '↓';
      button.disabled = !item.outputBlob;
      button.addEventListener('click', () => downloadItem(item));
      media.append(button);
    } else if (settings.downloadMode === 'auto' && currentButton) {
      currentButton.remove();
    }
  });
}
function updateCard(item, state, text) {
  const card = document.querySelector(`[data-id="${item.id}"]`);
  if (!card) return;
  const stateElement = card.querySelector('.card-state');
  stateElement.textContent = text;
  stateElement.className = `card-state ${state}`;
  const downloadButton = card.querySelector('.download-button');
  if (downloadButton) {
    downloadButton.disabled = state !== 'success';
    downloadButton.title = state === 'success' ? `Baixar ${formatLabels[item.targetType]}` : 'Aguardando conversão';
  }
}
function createCard(item) {
  const card = document.createElement('article');
  card.className = 'image-card';
  card.dataset.id = item.id;
  const manualDownload = settings.downloadMode === 'manual';
  const safeName = escapeHtml(item.file.name || 'imagem da página');
  card.innerHTML = `
    <div class="card-media">
      <img src="${item.previewUrl}" alt="Pré-visualização de ${safeName}">
      ${manualDownload ? `<button class="download-button" type="button" aria-label="Baixar imagem convertida" title="Aguardando conversão">↓</button>` : ''}
    </div>
    <div class="card-body">
      <strong class="card-name" title="${safeName}">${safeName}</strong>
      <div class="card-meta"><span class="format-chip">${formatFromFile(item.file)}</span><span class="card-arrow">·</span><span>${formatBytes(item.file.size)}</span></div>
      <span class="card-state">Convertendo para ${formatLabels[item.targetType]}…</span>
    </div>`;
  cardsGrid.prepend(card);
  if (manualDownload) card.querySelector('.download-button').addEventListener('click', () => downloadItem(item));
}
function getQuality(item, targetType) {
  if (targetType === 'image/png') return undefined;
  if (!settings.autoQuality) return settings.quality;
  const pixels = (item.width || 0) * (item.height || 0);
  if (pixels >= 12000000) return targetType === 'image/jpeg' ? 0.78 : 0.82;
  if (pixels >= 4000000) return targetType === 'image/jpeg' ? 0.84 : 0.88;
  return targetType === 'image/jpeg' ? 0.89 : 0.93;
}
function downloadItem(item) {
  if (!item.outputBlob) return;
  const link = document.createElement('a');
  const baseName = (item.file.name || 'imagem').replace(/\.[^/.]+$/, '') || 'imagem';
  link.download = `${baseName}-ficweb.${outputNames[item.targetType]}`;
  link.href = URL.createObjectURL(item.outputBlob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function convertItem(item) {
  const image = new Image();
  const sourceUrl = URL.createObjectURL(item.file);
  image.onload = () => {
    URL.revokeObjectURL(sourceUrl);
    item.width = image.naturalWidth;
    item.height = image.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = item.width;
    canvas.height = item.height;
    const context = canvas.getContext('2d', { alpha: true });
    if (item.targetType === 'image/jpeg') {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0);
    const quality = getQuality(item, item.targetType);
    canvas.toBlob((blob) => {
      if (!blob) {
        updateCard(item, 'error', 'Formato não suportado neste navegador');
        return;
      }
      item.outputBlob = blob;
      const qualityLabel = quality ? ` · ${Math.round(quality * 100)}%` : '';
      updateCard(item, 'success', `${formatLabels[item.targetType]}${qualityLabel} · ${formatBytes(blob.size)}`);
      updateCounters();
      if (settings.downloadMode === 'auto') downloadItem(item);
    }, item.targetType, quality);
  };
  image.onerror = () => {
    URL.revokeObjectURL(sourceUrl);
    updateCard(item, 'error', 'Não foi possível ler esta imagem');
  };
  image.src = sourceUrl;
}
function addFile(file) {
  if (!isImageFile(file)) return false;
  const item = { id: nextId++, file, targetType: settings.defaultFormat, previewUrl: URL.createObjectURL(file), outputBlob: null, width: 0, height: 0 };
  items.push(item);
  createCard(item);
  convertItem(item);
  updateCounters();
  return true;
}
function addFiles(files) {
  const validFiles = [...files].filter(isImageFile);
  validFiles.forEach(addFile);
  if (validFiles.length) {
    $('#dropTitle').textContent = validFiles.length > 1 ? 'Imagens adicionadas' : 'Imagem adicionada';
    $('#dropHint').textContent = 'solte mais imagens ou clique para adicionar';
    setStatus(`${validFiles.length} imagem(ns) em conversão…`);
  } else setStatus('Escolha ou arraste um arquivo de imagem válido.', true);
}
function extractDroppedUrls(dataTransfer) {
  const urls = [];
  const html = dataTransfer.getData('text/html');
  if (html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('img, source').forEach((element) => { if (element.src) urls.push(element.src); });
  }
  const uriList = dataTransfer.getData('text/uri-list');
  urls.push(...uriList.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#')));
  const plain = dataTransfer.getData('text/plain').trim();
  if (plain) urls.push(plain);
  return [...new Set(urls)].filter(url => /^https?:\/\//i.test(url));
}
async function chooseDroppedImage(dataTransfer) {
  const urls = extractDroppedUrls(dataTransfer);
  if (!urls.length) {
    setStatus('Não consegui obter a imagem da página. Salve-a ou arraste o arquivo.', true);
    return;
  }
  setStatus('Obtendo a imagem da página…');
  for (const url of urls) {
    try {
      const response = await fetch(url, { credentials: 'omit' });
      if (!response.ok) continue;
      const blob = await response.blob();
      if (!blob.type.startsWith('image/')) continue;
      const parsed = new URL(url);
      const cleanName = decodeURIComponent(parsed.pathname.split('/').pop() || 'imagem-da-pagina').split('?')[0];
      const extension = blob.type.split('/')[1]?.replace('jpeg', 'jpg') || 'img';
      const name = /\.[a-z0-9]{2,5}$/i.test(cleanName) ? cleanName : `${cleanName}.${extension}`;
      addFile(new File([blob], name, { type: blob.type }));
      setStatus('Imagem da página adicionada e convertendo…');
      return;
    } catch (error) {
      // Tenta a próxima representação do arrasto.
    }
  }
  setStatus('O site bloqueou a captura. Salve a imagem e arraste o arquivo.', true);
}
function clearAll() {
  items.forEach(item => URL.revokeObjectURL(item.previewUrl));
  items = [];
  cardsGrid.replaceChildren();
  updateCounters();
  setStatus('');
  $('#dropTitle').textContent = 'Solte suas imagens aqui';
  $('#dropHint').textContent = 'de uma página ou do computador';
}

settingsButton.addEventListener('click', () => setSettingsOpen(settingsPanel.classList.contains('hidden')));
$('#closeSettingsButton').addEventListener('click', () => setSettingsOpen(false));
document.querySelectorAll('input[name="downloadMode"]').forEach(input => input.addEventListener('change', saveSettings));
defaultFormat.addEventListener('change', saveSettings);
autoQuality.addEventListener('change', saveSettings);
themeSelect.addEventListener('change', saveSettings);
qualityRange.addEventListener('input', () => {
  settings.quality = Number(qualityRange.value);
  qualityValue.textContent = `${Math.round(settings.quality * 100)}%`;
  storageSet();
});
dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); } });
fileInput.addEventListener('change', () => { addFiles(fileInput.files); fileInput.value = ''; });
['dragenter', 'dragover'].forEach(type => dropzone.addEventListener(type, (event) => { event.preventDefault(); event.stopPropagation(); dropzone.classList.add('is-dragging'); }));
['dragleave', 'drop'].forEach(type => dropzone.addEventListener(type, (event) => { event.preventDefault(); event.stopPropagation(); dropzone.classList.remove('is-dragging'); }));
dropzone.addEventListener('drop', (event) => {
  if (event.dataTransfer.files.length) addFiles(event.dataTransfer.files);
  else chooseDroppedImage(event.dataTransfer);
});
$('#clearButton').addEventListener('click', clearAll);
downloadAllButton.addEventListener('click', async () => {
  const readyItems = items.filter(item => item.outputBlob);
  if (!readyItems.length) return;
  downloadAllButton.disabled = true;
  setStatus(`Baixando ${readyItems.length} arquivo(s) separadamente…`);
  for (const item of readyItems) {
    downloadItem(item);
    await new Promise(resolve => setTimeout(resolve, 140));
  }
  setStatus(`${readyItems.length} arquivo(s) baixado(s) separadamente.`);
  updateCounters();
});

storageGet().then((loadedSettings) => { settings = loadedSettings; renderSettings(); });
