'use strict';

window.JetonAI = (() => {
  const form = $('composeForm'), toggle = $('composeToggle'), run = $('composeRun');
  const corel = $('corel'), mp4 = $('mp4'), state = $('composeStatus');
  const fields = [$('composeShape'), $('composeTheme'), $('composePhrase')];
  let base, assets, enabled = false, request, recording = false, converting = false;
  let capabilities = { generation: false, cdr: false };

  function show(message, error = false) {
    state.hidden = !message;
    state.textContent = message;
    state.classList.toggle('error', error);
  }

  function availability() {
    run.textContent = capabilities.generation ? 'Сгенерировать с ИИ' : 'Собрать демо-макет';
    $('composeAvailability').textContent = capabilities.generation ? 'Для каждого запуска ИИ создаёт новый рисунок.'
      : 'В демо доступны подготовленные ИИ-изображения.';
    corel.textContent = capabilities.cdr ? 'CDR' : 'Corel SVG';
    corel.title = capabilities.cdr ? 'Скачать файл CorelDRAW (.cdr)' : 'Скачать вектор SVG для импорта в CorelDRAW';
  }

  function exportState(ready) {
    $('pdf').disabled = $('dxf').disabled = !ready;
    corel.disabled = !ready || converting;
    mp4.disabled = !ready || recording;
  }

  function discard() {
    request?.abort();
    request = null;
    run.disabled = false;
    viewer.clear();
    active = null;
    $('product').hidden = true;
    exportState(false);
  }

  function switchMode(open) {
    if (!base || enabled === open) return;
    if (open) JetonEditor.close();
    enabled = open;
    loadVersion++;
    discard();
    planZoom = 1;
    document.body.classList.toggle('custom-mode', open);
    document.body.classList.toggle('compose-mode', open);
    $('catalogMain').hidden = open;
    $('customToggle').hidden = open;
    $('ai').hidden = true;
    form.hidden = corel.hidden = mp4.hidden = !open;
    toggle.textContent = open ? 'Вернуться в каталог' : 'ИИ-макет';
    toggle.setAttribute('aria-expanded', String(open));
    show('');
    if (open) {
      availability();
      $('message').textContent = 'Выберите форму, изображение и надпись.';
    } else {
      updateTitle();
      loadSelection();
    }
  }

  async function getImage(selection, signal) {
    const response = capabilities.generation ? await fetch('api/generate', {
      method:'POST', headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify(selection), signal,
    }) : await jetonAsset('assets/' + JetonComposition.themes[selection.theme].file);
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      throw Error(error?.error || 'Рисунок не удалось загрузить. Повторите попытку.');
    }
    return JetonGeometry.imagePixels(await response.blob());
  }

  function getAssets() {
    assets ??= Promise.all([loadCatalogDxf(base.blank), jetonAsset('assets/stencil-glyphs.json').then(response => {
      if (!response.ok) throw Error('Не удалось загрузить шрифт.');
      return response.json();
    })]).catch(error => { assets = null; throw error; });
    return assets;
  }

  async function generate(event) {
    event.preventDefault();
    if (!enabled) return;
    const [shape, image, phrase] = fields;
    const selection = { form: shape.value, theme: image.value, phrase: phrase.value.trim() };
    if (!selection.phrase) { show('Введите надпись.', true); return; }
    discard();
    request = new AbortController();
    const current = request;
    run.disabled = true;
    show(capabilities.generation ? 'ИИ создаёт рисунок…' : 'Собираем макет…');
    $('message').textContent = 'Подготавливаем контуры и 3D-просмотр…';
    try {
      const [[template, glyphs], pixels] = await Promise.all([getAssets(), getImage(selection, current.signal)]);
      if (current !== request || !enabled) return;
      active = JetonComposition.compose({ ...selection, base, template, glyphs, pixels });
      $('designName').textContent = active.design.name;
      $('tagName').textContent = format(active.geometry.w) + ' × ' + format(active.geometry.h) + ' мм';
      renderViews();
      exportState(true);
      show('Макет готов. Мин. просвет ' + format(active.gap) + ' мм.');
    } catch (error) {
      if (current !== request || !enabled) return;
      $('message').textContent = 'Проверьте параметры макета.';
      show(error.message || 'Не удалось собрать макет.', true);
    } finally {
      if (current === request) { request = null; run.disabled = false; }
    }
  }

  toggle.onclick = () => switchMode(!enabled);
  form.onsubmit = generate;
  form.oninput = () => {
    if (!active && !request) return;
    discard();
    $('message').textContent = 'Соберите макет с новыми параметрами.';
    show('');
  };

  corel.onclick = async () => {
    if (window.JetonPhoto.isActive()) return window.JetonPhoto.svg();
    if (!enabled || !active || converting) return;
    const data = active;
    if (!capabilities.cdr) {
      downloadFile(new Blob([jetonVectorSvg(data.geometry)], { type:'image/svg+xml' }), data.filename + '.svg');
      return;
    }
    const { w, h, profiles } = data.geometry;
    converting = true;
    corel.disabled = true;
    show('CorelDRAW сохраняет CDR…');
    try {
      const response = await fetch('api/corel', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ w, h, profiles: profiles.map(({ ring, sourceLayer }) => ({ ring, sourceLayer })) }),
      });
      if (!response.ok) throw Error((await response.json()).error || 'Не удалось получить CDR.');
      downloadFile(await response.blob(), data.filename + '.cdr');
      if (enabled && data === active) show('CDR готов.');
    } catch (error) {
      if (enabled && data === active) show(error.message || 'Не удалось получить CDR.', true);
    } finally {
      converting = false;
      corel.disabled = !enabled || !active;
    }
  };

  async function movie() {
    if (!enabled || !active || recording) return;
    const mime = JetonExport.movieMime();
    if (!mime) { show('Для записи MP4 откройте конструктор в актуальном Chrome или Edge.', true); return; }
    const data = active;
    recording = true;
    mp4.disabled = true;
    show('Записываем поворот жетона. Оставьте вкладку открытой.');
    try {
      const blob = await JetonExport.movie(data, mime);
      downloadFile(blob, data.filename + '.mp4');
      if (enabled && data === active) show('MP4 готов.');
    } catch {
      if (enabled && data === active) show('Запись MP4 недоступна на этом устройстве.', true);
    } finally {
      recording = false;
      if (enabled) mp4.disabled = !active;
    }
  }

  function setup(catalog) {
    base = catalog.find(tag => tag.id === 'd090');
    toggle.hidden = !base;
    if (!base) return;
    if (window.JetonOffline || new URLSearchParams(location.search).get('ai') === '1') switchMode(true);
    if (location.protocol === 'https:' || location.protocol === 'http:') {
      fetch('api/capabilities', { headers:{ Accept:'application/json' } }).then(async response => {
        if (!response.ok) return;
        const status = await response.json();
        capabilities = { generation: status.generation === true, cdr: status.cdr === true };
        availability();
      }).catch(() => {});
    }
  }

  return { setup, isActive: () => enabled, movie, close: () => switchMode(false) };
})();
