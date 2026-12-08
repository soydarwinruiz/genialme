const $ = (id) => document.getElementById(id);
const id = () => crypto.randomUUID();
const storageKey = 'genialme-project-v1';

function textItem(text, x, y, size, width, bold = false) {
  return { id: id(), type: 'text', text, x, y, size, width, bold };
}

const welcome = {
  id: id(), name: 'Inicio', background: '#5428b9', ink: '#ffffff', decorated: true,
  items: [
    textItem('GENIALME STUDIO', 8, 12, 2.15, 60, true),
    textItem('Ideas que\nse exploran', 8, 26, 9, 83, true),
    textItem('Crea una presentación que invite a participar.', 8, 66, 3, 80),
    { id: id(), type: 'action', text: 'Explorar', message: 'Puedes abrir una ventana modal o conectar dos diapositivas.', target: '', x: 8, y: 80, size: 2.6 }
  ]
};
const sample = {
  id: id(), name: 'Tu historia', background: '#ffdfae', ink: '#302044', decorated: true,
  items: [textItem('Tu historia empieza aquí.', 8, 25, 8, 80, true)]
};

let project = { name: 'Mi presentación interactiva', slides: [welcome, sample] };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved?.slides?.length) project = saved;
} catch {
  $('save-status').textContent = 'Almacenamiento no disponible';
}

let current = project.slides[0].id;
let selected = null;
let playing = current;

const activeSlide = () => project.slides.find((slide) => slide.id === current);
const activeItem = () => activeSlide().items.find((item) => item.id === selected);

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(project));
    $('save-status').textContent = 'Guardado en este navegador';
  } catch {
    $('save-status').textContent = 'Sin espacio para guardar';
  }
}

function button(label, handler, className = '') {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.className = className;
  element.onclick = handler;
  return element;
}

function position(element, item) {
  element.style.left = item.x + '%';
  element.style.top = item.y + '%';
}

function makeStage(slide, mode) {
  const stage = document.createElement('div');
  stage.className = 'stage' + (slide.decorated ? ' decorated' : '') + (mode === 'edit' ? ' editable' : '');
  stage.style.setProperty('--background', slide.background);
  stage.style.setProperty('--ink', slide.ink);
  if (mode === 'edit') stage.onclick = () => selectItem(null);
  for (const item of slide.items) {
    const element = document.createElement(item.type === 'image' ? 'img' : item.type === 'action' && mode === 'play' ? 'button' : 'div');
    element.className = 'item ' + item.type + (mode === 'edit' && selected === item.id ? ' selected' : '');
    position(element, item);
    if (item.type === 'image') {
      element.src = item.src;
      element.alt = item.alt;
      element.draggable = false;
    } else {
      element.textContent = item.text;
      element.style.fontSize = item.size + 'cqw';
      if (item.bold) element.style.fontWeight = '800';
    }
    if (item.width) element.style.width = item.width + '%';
    if (mode === 'edit') {
      element.tabIndex = 0;
      element.onclick = (event) => {
        event.stopPropagation();
        selectItem(item.id);
      };
      element.onkeydown = (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectItem(item.id);
        }
      };
      element.onpointerdown = (event) => drag(event, stage, element, item);
    }
    if (mode === 'play' && item.type === 'action') element.onclick = () => activate(item);
    stage.append(element);
  }
  return stage;
}

function selectItem(itemId) {
  selected = itemId;
  for (const [index, element] of [...$('canvas').firstElementChild.children].entries()) {
    element.classList.toggle('selected', activeSlide().items[index].id === selected);
  }
  renderProperties();
}

function drag(event, stage, element, item) {
  if (event.button !== 0) return;
  event.stopPropagation();
  selectItem(item.id);
  const bounds = stage.getBoundingClientRect();
  const start = { x: event.clientX, y: event.clientY, left: item.x, top: item.y };
  element.setPointerCapture(event.pointerId);
  element.onpointermove = (move) => {
    item.x = Math.max(0, Math.min(95, start.left + 100 * (move.clientX - start.x) / bounds.width));
    item.y = Math.max(0, Math.min(95, start.top + 100 * (move.clientY - start.y) / bounds.height));
    position(element, item);
  };
  element.onlostpointercapture = () => {
    element.onpointermove = null;
    renderSlides();
    save();
  };
}

function renderSlides() {
  $('slides').replaceChildren(...project.slides.map((slide, index) => {
    const entry = button(String(index + 1), () => {
      current = slide.id;
      selected = null;
      render();
    }, 'thumbnail' + (slide.id === current ? ' active' : ''));
    entry.setAttribute('aria-label', 'Diapositiva ' + (index + 1) + ': ' + slide.name);
    entry.setAttribute('aria-current', String(slide.id === current));
    const preview = document.createElement('div');
    preview.className = 'thumb-art';
    preview.setAttribute('aria-hidden', 'true');
    preview.append(makeStage(slide, 'thumbnail'));
    entry.append(preview);
    return entry;
  }));
  const index = project.slides.findIndex((slide) => slide.id === current);
  $('counter').textContent = 'Diapositiva ' + (index + 1) + ' de ' + project.slides.length;
}

function field(label, value, type, update, attributes = {}) {
  const wrapper = document.createElement('label');
  wrapper.className = 'field';
  wrapper.textContent = label;
  const control = document.createElement(type === 'textarea' ? 'textarea' : 'input');
  if (type !== 'textarea') control.type = type;
  Object.assign(control, attributes);
  control.value = value;
  control.oninput = () => {
    if (!control.validity.valid) return;
    update(type === 'number' ? control.valueAsNumber : control.value);
    refresh();
  };
  wrapper.append(control);
  return wrapper;
}

function renderProperties() {
  const properties = $('properties');
  const slide = activeSlide();
  const item = activeItem();
  if (!item) {
    const actions = document.createElement('div');
    actions.className = 'property-actions';
    const remove = button('Eliminar', () => {
      const index = project.slides.indexOf(slide);
      project.slides.splice(index, 1);
      current = project.slides[Math.max(0, index - 1)].id;
      for (const remaining of project.slides) {
        for (const action of remaining.items) if (action.target === slide.id) action.target = '';
      }
      render();
      save();
    }, 'danger');
    remove.disabled = project.slides.length === 1;
    actions.append(button('Duplicar', () => {
      const copy = structuredClone(slide);
      copy.id = id();
      copy.name += ' (copia)';
      for (const entry of copy.items) {
        entry.id = id();
        if (entry.target === slide.id) entry.target = copy.id;
      }
      project.slides.splice(project.slides.indexOf(slide) + 1, 0, copy);
      current = copy.id;
      render();
      save();
    }), remove);
    properties.replaceChildren(
      field('Nombre de la diapositiva', slide.name, 'text', (value) => { slide.name = value; }, { maxLength: 90 }),
      field('Fondo', slide.background, 'color', (value) => { slide.background = value; }),
      field('Color de texto', slide.ink, 'color', (value) => { slide.ink = value; }),
      button(slide.decorated ? 'Quitar formas de fondo' : 'Añadir formas de fondo', () => {
        slide.decorated = !slide.decorated;
        render();
        save();
      }),
      actions
    );
    return;
  }
  const controls = [];
  if (item.type === 'image') {
    controls.push(field('Texto alternativo', item.alt, 'text', (value) => { item.alt = value; }));
  } else {
    controls.push(field('Texto', item.text, 'textarea', (value) => { item.text = value; }, { maxLength: 500 }));
    controls.push(field('Tamaño', item.size, 'number', (value) => { item.size = value; }, { min: 1, max: 20, step: 0.1, required: true }));
  }
  if (item.width) controls.push(field('Ancho (%)', item.width, 'number', (value) => { item.width = value; }, { min: 5, max: 100, required: true }));
  if (item.type === 'action') {
    const label = document.createElement('label');
    label.className = 'field';
    label.textContent = 'Al hacer clic';
    const select = document.createElement('select');
    select.append(new Option('Abrir ventana modal', ''), ...project.slides.map((entry, index) => new Option((index + 1) + '. ' + entry.name, entry.id)));
    select.value = item.target;
    select.onchange = () => {
      item.target = select.value;
      renderProperties();
      save();
      properties.querySelector('select').focus();
    };
    label.append(select);
    controls.push(label);
    if (!item.target) {
      controls.push(
        field('Título de la ventana', item.modalTitle ?? '', 'text', (value) => { item.modalTitle = value; }, { maxLength: 100, placeholder: item.text || 'Detalles' }),
        field('Contenido de la ventana', item.message, 'textarea', (value) => { item.message = value; }, { maxLength: 1000 }),
        button('Vista previa de la ventana', () => openModal(item))
      );
    }
  }
  controls.push(button('Eliminar elemento', () => {
    slide.items = slide.items.filter((entry) => entry.id !== item.id);
    selected = null;
    render();
    save();
  }, 'danger'));
  properties.replaceChildren(...controls);
}

function refresh() {
  $('canvas').replaceChildren(makeStage(activeSlide(), 'edit'));
  renderSlides();
  save();
}

function render() {
  $('canvas').replaceChildren(makeStage(activeSlide(), 'edit'));
  renderSlides();
  renderProperties();
}

function insert(item) {
  activeSlide().items.push(item);
  selected = item.id;
  render();
  save();
  $('properties').querySelector('textarea, input')?.focus();
}

$('project').value = project.name;
$('project').oninput = () => {
  project.name = $('project').value;
  save();
};
$('add').onclick = () => {
  const slide = {
    id: id(), name: 'Nueva diapositiva', background: '#f0e8ff', ink: '#312050',
    decorated: false, items: [textItem('Escribe tu título', 8, 15, 7, 84, true)]
  };
  project.slides.splice(project.slides.indexOf(activeSlide()) + 1, 0, slide);
  current = slide.id;
  selected = null;
  render();
  save();
};
$('add-text').onclick = () => insert(textItem('Nuevo texto', 20, 42, 4, 65));
$('add-action').onclick = () => insert({ id: id(), type: 'action', text: 'Ver más', modalTitle: 'Detalles', message: 'Escribe el contenido de la ventana aquí.', target: '', x: 20, y: 65, size: 3 });
$('add-image').onclick = () => $('image-file').click();
$('image-file').onchange = () => {
  const file = $('image-file').files[0];
  $('image-file').value = '';
  if (!file) return;
  if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type) || file.size > 2_000_000) {
    $('save-status').textContent = 'Elige una imagen de hasta 2 MB';
    return;
  }
  const slide = activeSlide();
  const reader = new FileReader();
  reader.onerror = () => { $('save-status').textContent = 'No se pudo leer la imagen'; };
  reader.onload = () => {
    if (!project.slides.includes(slide)) return;
    const image = { id: id(), type: 'image', src: reader.result, alt: file.name, x: 20, y: 20, width: 50 };
    if (slide.id === current) insert(image);
    else {
      slide.items.push(image);
      renderSlides();
      save();
    }
  };
  reader.readAsDataURL(file);
};

function openModal(item) {
  $('popup-title').textContent = item.modalTitle?.trim() || item.text.trim() || 'Detalles';
  $('popup-text').textContent = item.message;
  $('popup').showModal();
}

$('popup').onkeydown = (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    $('popup').close();
  }
};

function activate(item) {
  if (item.target) {
    playing = item.target;
    renderPlayer();
  } else {
    openModal(item);
  }
}

function renderPlayer() {
  const index = project.slides.findIndex((slide) => slide.id === playing);
  $('play-slide').replaceChildren(makeStage(project.slides[index], 'play'));
  $('play-count').textContent = (index + 1) + ' / ' + project.slides.length;
  $('prev').disabled = index === 0;
  $('next').disabled = index === project.slides.length - 1;
}

function step(direction) {
  const index = project.slides.findIndex((slide) => slide.id === playing);
  const destination = project.slides[index + direction];
  if (destination) {
    playing = destination.id;
    renderPlayer();
  }
}

$('present').onclick = () => {
  playing = current;
  renderPlayer();
  $('presentation').showModal();
};
$('close').onclick = () => $('presentation').close();
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('presentation').onkeydown = (event) => {
  if (event.key === 'ArrowLeft') step(-1);
  if (event.key === 'ArrowRight') step(1);
};

render();
