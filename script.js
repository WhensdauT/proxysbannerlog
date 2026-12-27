
// Proxy's Banner Log — исправленная версия

// ==========================================
// 1. Предстоящие баннеры
// ==========================================

fetch('upcoming.json')
  .then(response => {
    if (!response.ok) {
      throw new Error('Не удалось загрузить upcoming.json');
    }
    return response.json();
  })
  .then(upcomingData => {
    if (!Array.isArray(upcomingData)) {
      throw new Error('Некорректный формат upcoming.json');
    }

    const upcomingContainer = document.getElementById('upcoming-container');

    upcomingData.sort((a, b) =>
      new Date(a.lastBannerDate) - new Date(b.lastBannerDate)
    );

    if (upcomingContainer) {
      upcomingData.forEach(entry => {
        const card = document.createElement('div');
        card.className = 'upcoming-card';

        const bannerDate = new Date(`${entry.lastBannerDate}T00:00:00`);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil(
          (bannerDate - today) / 86400000
        );

        card.innerHTML = `
          <img
            src="${entry.image}"
            alt="${entry.agent}"
            class="card-img"
            loading="lazy"
          >
          <div class="card-content">
            <div class="upcoming-badge">⚡ СКОРО</div>
            <div class="character-name">${entry.agent}</div>
            <div class="card-info">
              <span class="banner-name">${entry.banner}</span>
              <span class="version">v${entry.version}</span>
            </div>
            <div class="rerun-count">
              <div class="rerun-label">До выхода</div>
              ${diffDays} дн.
            </div>
          </div>
        `;

        upcomingContainer.appendChild(card);
      });
    }

    if (upcomingData.length > 0) {
      startCountdown(upcomingData[0].lastBannerDate);
    } else {
      setCountdownMessage('Нет данных о следующем баннере');
    }
  })
  .catch(error => {
    console.warn('Предстоящие баннеры:', error);
    setCountdownMessage('Нет данных о следующем баннере');
  });


// ==========================================
// 2. Таймер
// ==========================================

function setCountdownMessage(message) {
  const countdown = document.getElementById('countdown');

  if (countdown) {
    countdown.textContent = message;
  }
}

function startCountdown(targetDate) {
  const countdown = document.getElementById('countdown');
  const daysElement = document.getElementById('days');
  const hoursElement = document.getElementById('hours');
  const minutesElement = document.getElementById('minutes');

  if (!countdown || !daysElement || !hoursElement || !minutesElement) {
    return;
  }

  function updateTimer() {
    const now = new Date();
    const target = new Date(`${targetDate}T00:00:00`);
    const diff = target - now;

    if (Number.isNaN(target.getTime())) {
      setCountdownMessage('Некорректная дата');
      return;
    }

    if (diff <= 0) {
      countdown.textContent = 'Уже в игре!';
      return;
    }

    daysElement.textContent = Math.floor(diff / 86400000);
    hoursElement.textContent = Math.floor(
      (diff % 86400000) / 3600000
    );
    minutesElement.textContent = Math.floor(
      (diff % 3600000) / 60000
    );
  }

  updateTimer();
  setInterval(updateTimer, 60000);
}


// ==========================================
// 3. Загрузка персонажей
// ==========================================

fetch('data.json')
  .then(response => {
    if (!response.ok) {
      throw new Error('Не удалось загрузить data.json');
    }

    return response.json();
  })
  .then(data => {
    if (!Array.isArray(data)) {
      throw new Error('Некорректный формат data.json');
    }

    const container = document.getElementById('banner-container');
    const top5Container = document.getElementById('top5-container');
    const searchInput = document.getElementById('search-input');
    const sortSelect = document.getElementById('sort-select');

    const filterBtns = document.querySelectorAll('.filter-btn');

    if (!container) {
      throw new Error('Не найден banner-container в index.html');
    }

    let currentFilter = 'all';
    let currentSort = 'newest';

    // Подсчёт дней с последнего баннера
    function daysSince(dateString) {
      const bannerDate = new Date(`${dateString}T00:00:00`);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      return Math.floor(
        (today - bannerDate) / 86400000
      );
    }

    // ======================================
    // ТОП-5 персонажей
    // ======================================

    // Блок необязателен: если его нет в HTML,
    // остальной список продолжает работать.

    if (top5Container) {
      const top5 = [...data]
        .sort((a, b) =>
          daysSince(b.lastBannerDate) -
          daysSince(a.lastBannerDate)
        )
        .slice(0, 5);

      const rankClasses = [
        'gold',
        'silver',
        'bronze',
        '',
        ''
      ];

      const rankEmojis = [
        '🥇',
        '🥈',
        '🥉',
        '4',
        '5'
      ];

      top5Container.innerHTML = top5.map((entry, index) => `
        <div class="top5-item">
          <div class="top5-rank ${rankClasses[index]}">
            ${rankEmojis[index]}
          </div>

          <div class="top5-info">
            <div class="top5-name">${entry.agent}</div>
            <div class="top5-version">v${entry.version}</div>
          </div>

          <div class="top5-days">
            ${daysSince(entry.lastBannerDate)} дн.
          </div>
        </div>
      `).join('');
    }


    // ======================================
    // Сортировка и фильтрация
    // ======================================

    function getFilteredAndSorted() {
      const filtered = data.filter(entry => {
        return currentFilter === 'all' ||
          entry.banner.includes(currentFilter);
      });

      if (currentSort === 'newest') {
        filtered.sort((a, b) =>
          new Date(b.lastBannerDate) -
          new Date(a.lastBannerDate)
        );
      }

      else if (currentSort === 'days') {
        filtered.sort((a, b) =>
          daysSince(b.lastBannerDate) -
          daysSince(a.lastBannerDate)
        );
      }

      else if (currentSort === 'name') {
        filtered.sort((a, b) =>
          a.agent.localeCompare(b.agent, 'ru')
        );
      }

      return filtered;
    }


    // ======================================
    // Создание карточек персонажей
    // ======================================

    function renderCards(filterText = '') {
      container.innerHTML = '';

      const query = filterText.toLowerCase().trim();

      const filtered = getFilteredAndSorted().filter(entry =>
        entry.agent.toLowerCase().includes(query)
      );

      if (filtered.length === 0) {
        container.innerHTML = `
          <p class="no-results">
            😔 Ничего не найдено
          </p>
        `;

        return;
      }

      filtered.forEach(entry => {
        const card = document.createElement('div');

        card.className = 'card';

        card.innerHTML = `
          <img
            src="${entry.image}"
            alt="${entry.agent}"
            class="card-img"
            loading="lazy"
            onerror="this.style.opacity='0.2'"
          >

          <div class="card-content">

            <div class="character-name">
              ${entry.agent}
            </div>

            <div class="card-info">
              <span class="banner-name">
                ${entry.banner}
              </span>

              <span class="version">
                v${entry.version}
              </span>
            </div>

            <div class="rerun-count">
              <div class="rerun-label">
                Дней с баннера
              </div>

              ${daysSince(entry.lastBannerDate)}
            </div>

          </div>
        `;

        container.appendChild(card);
      });
    }


    // Первоначальная загрузка
    renderCards();


    // Поиск
    if (searchInput) {
      searchInput.addEventListener('input', event => {
        renderCards(event.target.value);
      });
    }


    // Сортировка
    if (sortSelect) {
      sortSelect.addEventListener('change', event => {
        currentSort = event.target.value;

        renderCards(
          searchInput ? searchInput.value : ''
        );
      });
    }


    // Фильтры
    filterBtns.forEach(button => {
      button.addEventListener('click', () => {

        filterBtns.forEach(item => {
          item.classList.remove('active');
        });

        button.classList.add('active');

        currentFilter = button.dataset.filter || 'all';

        renderCards(
          searchInput ? searchInput.value : ''
        );
      });
    });

  })
  .catch(error => {
    console.error('Ошибка загрузки персонажей:', error);

    const container = document.getElementById('banner-container');

    if (container) {
      container.innerHTML = `
        <p class="no-results">
          Не удалось загрузить персонажей.
          Проверьте data.json и консоль браузера.
        </p>
      `;
    }
  });


// ==========================================
// 4. Кнопка прокрутки наверх
// ==========================================

const scrollTopBtn = document.getElementById('scroll-top');

if (scrollTopBtn) {

  window.addEventListener('scroll', () => {
    scrollTopBtn.classList.toggle(
      'show',
      window.scrollY > 500
    );
  });

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  });

}
