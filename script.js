/* EduLib — обычный JavaScript, без библиотек и серверной части. */
const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const page = document.body.dataset.page;
const bookUrl = book => 'book.html?id=' + encodeURIComponent(book.id);

// Создание одинаковых карточек на всех трёх страницах.
function renderBooks(container, items) {
  container.innerHTML = items.map(book => `
    <article class="book-card">
      <a class="cover-area" href="${bookUrl(book)}" aria-label="Подробнее: ${book.title}">
        <img src="assets/${book.cover}" alt="Обложка книги «${book.title}»" width="128" height="188">
      </a>
      <div class="book-info">
        <h3 class="book-title"><a href="${bookUrl(book)}">${book.title}</a></h3>
        <p class="author">${book.author}</p>
        <p class="book-category">${categoryLabels[book.category]}</p>
      </div>
      <a class="btn" href="${bookUrl(book)}" aria-label="Подробнее о книге «${book.title}»">Подробнее</a>
    </article>`).join('');
}

if (page === 'index') {
  renderBooks($('#popular-books'), books.slice(0, 4));
  // Явная передача запроса работает и при запуске локального HTML-файла.
  $('.search').addEventListener('submit', event => {
    event.preventDefault();
    location.href = 'catalog.html?q=' + encodeURIComponent($('#search-input').value.trim());
  });
}

// Каталог: поиск, категории, сортировка, счётчик и пагинация.
if (page === 'catalog') {
  const search = $('#search-input');
  const sort = $('#sort-select');
  const radios = [...document.querySelectorAll('input[name="category"]')];
  let category = categories[params.get('category')] ? params.get('category') : 'all';
  let currentPage = 1;
  const pageSize = 6;
  search.value = params.get('q') || '';
  radios.forEach(radio => radio.checked = radio.value === category);

  function updateCatalog() {
    const query = search.value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
    const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е');
    const filtered = books.filter(book =>
      (category === 'all' || book.category === category) &&
      normalize(book.title + ' ' + book.author).includes(query)
    );
    if (sort.value !== 'popular') {
      const direction = sort.value === 'az' ? 1 : -1;
      filtered.sort((a, b) => direction * a.title.localeCompare(b.title, 'ru'));
    }
    const count = filtered.length;
    const word = count % 10 === 1 && count % 100 !== 11 ? 'книга' :
      [2,3,4].includes(count % 10) && ![12,13,14].includes(count % 100) ? 'книги' : 'книг';
    $('#results-count').textContent = `Найдено: ${count} ${word}`;
    const pages = Math.ceil(count / pageSize);
    currentPage = Math.max(1, Math.min(currentPage, pages));
    renderBooks($('#catalog-grid'), filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize));
    $('#empty-results').hidden = count !== 0;

    const pagination = $('#pagination');
    pagination.replaceChildren();
    pagination.hidden = pages <= 1;
    for (let number = 1; number <= pages; number++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'page-btn';
      button.textContent = number;
      button.setAttribute('aria-label', 'Страница ' + number);
      if (number === currentPage) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => {
        currentPage = number;
        updateCatalog();
        $('.results-header').scrollIntoView({block:'start',behavior:'smooth'});
      });
      pagination.append(button);
    }
  }

  const resetPage = () => { currentPage = 1; updateCatalog(); };
  $('.search').addEventListener('submit', event => { event.preventDefault(); resetPage(); });
  search.addEventListener('input', resetPage);
  radios.forEach(radio => radio.addEventListener('change', () => { category = radio.value; resetPage(); }));
  sort.addEventListener('change', resetPage);
  $('#reset-filters').addEventListener('click', () => {
    search.value = '';
    category = 'all';
    sort.value = 'popular';
    radios.forEach(radio => radio.checked = radio.value === 'all');
    resetPage();
  });
  updateCatalog();
}

// Диалоговые окна: о библиотеке, справка, оригинальные учебные обзоры.
const dialog = $('#info-dialog');
function showDialog(title, html) {
  $('#dialog-title').textContent = title;
  $('#dialog-body').innerHTML = html;
  dialog.showModal();
}
document.querySelectorAll('[data-dialog]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.dialog === 'about') {
    showDialog('О библиотеке', '<p>EduLib — учебный проект электронной библиотеки для студентов и преподавателей. Здесь можно находить литературу по названию, автору и тематике, знакомиться с описаниями и открывать бесплатные учебные обзоры.</p><p>Проект создан на HTML, CSS и JavaScript на основе интерактивного прототипа Figma.</p>');
  } else {
    showDialog('Как пользоваться EduLib', '<ul><li>Введите название книги или автора в строку поиска.</li><li>Выберите нужную категорию в каталоге.</li><li>Используйте сортировку и страницы результатов.</li><li>Нажмите «Подробнее», чтобы открыть информацию о книге.</li><li>На странице книги можно прочитать учебный обзор или скачать его в PDF.</li></ul><p>Полные тексты изданий не размещаются.</p>');
  }
}));
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

// Одна HTML-страница подробностей обслуживает все книги через параметр id.
if (page === 'book') {
  const book = books.find(item => item.id === params.get('id')) || books[0];
  document.title = book.title + ' — EduLib';
  $('#book-crumb').textContent = book.title;
  $('#book-title').textContent = book.title;
  $('#book-author').textContent = book.author;
  $('#book-category').textContent = categoryLabels[book.category];
  $('#book-language').textContent = book.language;
  $('#book-description').textContent = book.description;
  $('#detail-cover').src = 'assets/' + book.cover;
  $('#detail-cover').alt = 'Обложка книги «' + book.title + '»';
  $('#download-book').href = 'materials/' + book.id + '.pdf';
  $('#download-book').download = book.id + '-overview.pdf';
  $('#read-book').addEventListener('click', () => showDialog(
    'Учебный обзор: ' + book.title,
    `<p>${book.description}</p><h3>Как работать с этой темой</h3><ul>${book.tips.map(tip => '<li>' + tip + '</li>').join('')}</ul><p>Это самостоятельный учебный обзор, а не полный текст книги.</p>`
  ));
  const same = books.filter(item => item.id !== book.id && item.category === book.category);
  const related = [...same, ...books.filter(item => item.id !== book.id && item.category !== book.category)].slice(0, 4);
  renderBooks($('#related-books'), related);
}
