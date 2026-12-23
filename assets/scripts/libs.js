"use strict"
document.addEventListener('DOMContentLoaded', function () {

	/* Примеры работ: просмотр крупно */
	let lightbox = null;

	if (typeof GLightbox !== 'undefined' && document.querySelector('.work__link')) {
		lightbox = GLightbox({ selector: '.work__link', loop: true });
	}

	/* Страница услуги: фото во весь экран */
	if (typeof GLightbox !== 'undefined' && document.querySelector('.gallery__link')) {
		GLightbox({ selector: '.gallery__link', loop: true });
	}

	/*
	 * ============================================================
	 * Splide — слайдеры
	 * ============================================================
	 */
	if (typeof Splide !== 'undefined' && document.querySelector('.splide')) {

		/*
		 * Доступность (22.12): подписи по-русски; слайды <li> остаются пунктами списка —
		 * Splide ставит им role="group" (для li недопустимо) и списку role="presentation".
		 * Роли снимаем после mount и после каждой перестройки (refresh, смена брейкпоинта).
		 * Миниатюры (isNavigation) не трогаем: там слайд — кнопка.
		 */
		Splide.defaults = Object.assign({}, Splide.defaults, {
			i18n: {
				prev: 'Предыдущий слайд', next: 'Следующий слайд', first: 'К первому слайду', last: 'К последнему слайду',
				slideX: 'Перейти к слайду %s', pageX: 'Перейти к странице %s', play: 'Включить автопрокрутку', pause: 'Остановить автопрокрутку',
				carousel: 'карусель', select: 'Выберите слайд', slide: 'слайд', slideLabel: '%s из %s',
			},
		});
		const listRoles = (splide) => setTimeout(() => {
			const list = splide.root.querySelector('.splide__list');
			if (!list || splide.options.isNavigation || !/^(UL|OL)$/.test(list.tagName)) return;
			list.removeAttribute('role');
			list.querySelectorAll(':scope > li').forEach((li) => {
				li.removeAttribute('role');
				li.removeAttribute('aria-roledescription');
			});
		});
		const splideMount = Splide.prototype.mount;
		Splide.prototype.mount = function (...args) {
			this.on('mounted refresh updated', () => listRoles(this));
			return splideMount.apply(this, args);
		};

		// Мало слайдов (не больше, чем видно на экране) — без зацикливания, иначе loop показывает дубли
		const noLoopIfFew = (slider, options) => {
			if (slider.querySelectorAll('.splide__slide').length <= options.perPage) {
				options.type = 'slide';
				options.rewind = true;   // на узком экране тех же слайдов уже больше, чем помещается
			}
			return options;
		};

		// Первый экран
		if (document.querySelector('.hero__container')) {
			document.querySelectorAll('.hero__container').forEach((slider) => {
				const splide = new Splide(slider, {
					type: 'fade',
					rewind: true,
					speed: 600,
					pagination: false,
					autoplay: true,
					interval: 5000,
					pauseOnHover: false,   // блок во весь экран: курсор почти всегда над ним, и слайды бы стояли
				});
				const counter = slider.querySelector('.hero__count');

				if (counter) {
					splide.on('mounted move', () => {
						counter.textContent = (splide.index + 1) + ' / ' + splide.length;
					});
				}
				splide.mount();
			});
		}

		// Фото услуги: крупный снимок и миниатюры листаются вместе. Одно фото — без стрелок и миниатюр (CSS)
		if (document.querySelector('.gallery')) {
			document.querySelectorAll('.gallery').forEach((gallery) => {
				const mainBox = gallery.querySelector('.gallery__main');
				const thumbsBox = gallery.querySelector('.gallery__thumbs');
				if (!mainBox) return;

				const main = new Splide(mainBox, {
					type: 'slide',
					rewind: true,
					speed: 500,
					gap: '10px',
					pagination: false,
				});
				if (!thumbsBox) {
					main.mount();
					return;
				}

				const thumbs = new Splide(thumbsBox, {
					fixedWidth: 104,
					gap: '10px',
					rewind: true,
					arrows: false,
					pagination: false,
					isNavigation: true,
					breakpoints: {
						768: { direction: 'ttb', height: '100%', fixedWidth: '100%', fixedHeight: 70 },   // столбиком слева от снимка
						576: { direction: 'ttb', height: '100%', fixedWidth: '100%', fixedHeight: 50, gap: '8px' },
					},
				});

				main.sync(thumbs);
				main.mount();
				thumbs.mount();
			});
		}

		// Ленты карточек: товары и отзывы
		const base = {
			type: 'loop',
			perMove: 1,
			speed: 600,
			gap: '20px',
			padding: '24px',
			pagination: false,
		};

		if (document.querySelector('.product-slider__container')) {
			document.querySelectorAll('.product-slider__container').forEach((slider) => {
				new Splide(slider, noLoopIfFew(slider, {
					...base,
					perPage: 4,
					breakpoints: {
						1200: { perPage: 3 },
						768: { perPage: 2, gap: '14px', padding: '16px' },
						576: { perPage: 1, fixedWidth: 'min(74%, 290px)' },
					},
				})).mount();
			});
		}

		// Примеры работ: до 768px — слайдер, шире — сетка (CSS). Вкладки оставляют только свою категорию
		if (document.querySelector('.works__container')) {
			document.querySelectorAll('.works__container').forEach((slider) => {
				const works = [...slider.querySelectorAll('.work')];
				const tabs = slider.querySelectorAll('.works__tab');
				const list = slider.querySelector('.splide__list');
				const splide = new Splide(slider, {
					...base,
					type: 'slide',
					rewind: true,
					autoWidth: true,
					gap: '14px',
					padding: '16px',
					mediaQuery: 'min',
					breakpoints: { 769: { destroy: true } },
				});
				splide.mount();

				tabs.forEach((tab) => {
					tab.addEventListener('click', () => {
						tabs.forEach((item) => {
							item.classList.toggle('active', item === tab);
							item.setAttribute('aria-pressed', String(item === tab));
						});
						list.replaceChildren(...works.filter((work) => !tab.dataset.cat || work.dataset.cat === tab.dataset.cat));
						splide.refresh();
						splide.go(0);
						lightbox?.reload();   // при просмотре листаются только видимые работы
					});
				});
			});
		}

		if (document.querySelector('.reviews__container')) {
			document.querySelectorAll('.reviews__container').forEach((slider) => {
				new Splide(slider, noLoopIfFew(slider, {
					...base,
					perPage: 3,
					breakpoints: {
						1200: { perPage: 2 },
						768: { perPage: 1, gap: '14px', padding: '16px', fixedWidth: 'min(88%, 400px)' },
					},
				})).mount();
			});
		}
	}
});
