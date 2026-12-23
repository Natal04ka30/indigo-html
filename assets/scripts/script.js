"use strict"
document.addEventListener('DOMContentLoaded', function () {

	const root = document.documentElement;
	const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ПОДМЕНЮ страниц (меню WordPress) */
	if (document.querySelector('.menu-item-has-children')) {

		document.querySelectorAll('.menu-item-has-children').forEach((item) => {
			const submenu = item.querySelector(':scope > .sub-menu');
			if (!submenu) return;

			const arrow = document.createElement('span');
			arrow.className = 'menu-arrow';
			submenu.before(arrow);

			arrow.addEventListener('click', () => item.classList.toggle('active'));

			// не помещается справа — открывается влево
			item.addEventListener('mouseenter', () => {
				submenu.classList.remove('sub-menu--flip');
				submenu.classList.toggle('sub-menu--flip', submenu.getBoundingClientRect().right > root.clientWidth);
			});
		});
	}

	/* ВЫПАДАЮЩИЕ ПАНЕЛИ шапки: каталог (меню) и «Связаться» */
	if (document.querySelector('.header__burger, .drop__button')) {
		const isTablet = () => window.innerWidth <= 992;
		const panels = [];

		const closePanels = () => panels.forEach((panel) => panel.toggle(false));

		const addPanel = (box, button, content, onToggle) => {
			const panel = {
				box,
				button,
				toggle(open) {
					box.classList.toggle('active', open);
					button.setAttribute('aria-expanded', String(open));
					content.inert = !open;
					if (onToggle) onToggle(open);
				},
			};
			panels.push(panel);

			button.addEventListener('click', () => {
				const open = !box.classList.contains('active');
				closePanels();
				panel.toggle(open);
			});
			content.addEventListener('click', (e) => {
				if (e.target.closest('a')) closePanels();
			});
		};

		if (document.querySelector('.header__burger') && document.querySelector('.header__menu')) {
			const groups = document.querySelectorAll('.mega__group');

			const openGroup = (current) => {
				groups.forEach((group) => {
					group.classList.toggle('active', group === current);
					group.querySelector('.mega__tab')?.setAttribute('aria-expanded', String(group === current));
				});
			};

			groups.forEach((group) => {
				const tab = group.querySelector('.mega__tab');
				if (!tab) return;

				tab.addEventListener('click', () => {
					openGroup(isTablet() && group.classList.contains('active') ? null : group);
				});
				tab.addEventListener('pointerenter', (e) => {
					if (e.pointerType === 'mouse' && !isTablet()) openGroup(group);
				});
			});

			addPanel(
				document.querySelector('.header'),
				document.querySelector('.header__burger'),
				document.querySelector('.header__menu'),
				(open) => {
					root.classList.toggle('lock', open && isTablet());
					// раздел раскрывается вместе с меню: до этого картинки не загружаются
					if (open) openGroup(isTablet() ? null : groups[0]);
				}
			);
		}

		if (document.querySelector('.drop__button') && document.querySelector('.drop__panel')) {
			addPanel(
				document.querySelector('.drop'),
				document.querySelector('.drop__button'),
				document.querySelector('.drop__panel')
			);
		}

		document.addEventListener('click', (e) => {
			if (!e.target.closest('.header')) closePanels();
		});
		document.addEventListener('focusin', (e) => {
			if (e.target.matches('.site-search__input')) closePanels();
		});
		document.addEventListener('keydown', (e) => {
			const open = panels.find((panel) => panel.box.classList.contains('active'));
			if (e.key !== 'Escape' || !open) return;
			closePanels();
			open.button.focus();
		});
	}

	/* УМНЫЙ ПОИСК. В вёрстке ищет по window.SERVICES, на сайте — прежний AJAX темы */
	if (document.querySelector('.site-search__input') && document.querySelector('.site-search__result')) {
		const search = document.querySelector('.site-search');
		const form = search.querySelector('.site-search__form');
		const input = search.querySelector('.site-search__input');
		const result = search.querySelector('.site-search__result');
		const hints = result.innerHTML;   // «Часто ищут» — из разметки
		const services = window.SERVICES || [];
		const normalize = (text) => text.toLowerCase().replace(/ё/g, 'е');

		const find = () => {
			const query = normalize(input.value.trim());

			if (query.length < 2) {
				result.innerHTML = hints;
				result.hidden = !hints.trim();
				return;
			}

			const found = services
				.filter((service) => normalize(service.name + ' ' + service.cat).includes(query))
				.sort((a, b) => normalize(b.name).includes(query) - normalize(a.name).includes(query))
				.slice(0, 8);

			result.innerHTML = found.map((service) => `
				<a class="site-search__result-item" href="${service.url}">
					<img class="site-search__result-img" src="${service.img}" alt="">
					<span class="site-search__result-body">
						<span class="site-search__result-name">${service.name}</span>
						<span class="site-search__result-cat">${service.cat}</span>
					</span>
				</a>`).join('') || '<p class="site-search__empty">Ничего не найдено. Напишите нам, возможно, мы это делаем.</p>';
			result.hidden = false;
		};

		input.addEventListener('input', find);
		input.addEventListener('focus', find);

		result.addEventListener('click', (e) => {
			const hint = e.target.closest('.site-search__hint');
			if (hint) {
				input.value = hint.textContent;
				input.focus();
				find();
			} else if (e.target.closest('a')) {
				result.hidden = true;
			}
		});

		// стрелки ходят по найденному, Esc закрывает
		search.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') result.hidden = true;
			if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;

			const items = [...result.querySelectorAll('a, button')];
			if (!items.length) return;

			e.preventDefault();
			const next = items.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
			items[(next + items.length) % items.length].focus();
		});

		// composedPath: нажатая подсказка к этому моменту уже заменена результатами
		document.addEventListener('click', (e) => {
			if (!e.composedPath().includes(search)) result.hidden = true;
		});

		form.addEventListener('submit', (e) => {
			e.preventDefault();
			result.querySelector('.site-search__result-item')?.click();
		});

		// примеры запросов печатаются сами; слова — data-words у поля
		if (input.dataset.words && !calm) {
			const words = input.dataset.words.split(';');
			let word = 0;
			let length = 0;
			let step = 1;

			setInterval(() => {
				if (document.activeElement === input) return;
				length += step;
				input.placeholder = 'Найти ' + words[word].slice(0, length);

				// слово напечатано — пауза в 25 шагов, потом стираем
				if (length > words[word].length + 25) {
					step = -1;
					length = words[word].length;
				}
				if (length <= 0) {
					step = 1;
					word = (word + 1) % words.length;
				}
			}, 80);
		}
	}

	/* РАСЧЁТ: цена «от» × количество × надбавки параметров, без скидок за тираж */
	if (document.querySelector('.calc__input') && document.querySelector('.calc__chip')) {
		const calc = document.querySelector('.calc');
		const chips = calc.querySelectorAll('.calc__chip');
		const range = calc.querySelector('.calc__input');
		const quantity = calc.querySelector('.calc__quantity');
		const sum = calc.querySelector('.calc__number');
		const known = calc.querySelector('.calc__sum');
		const ask = calc.querySelector('.calc__ask');
		const order = calc.parentElement.querySelector('.log__order');
		let current = calc.querySelector('.calc__chip.active') || chips[0];

		const count = () => {
			const { price, per, unit } = current.dataset;
			const value = Number(range.value);
			const text = value.toLocaleString('ru-RU') + ' ' + unit;
			const picked = [...calc.querySelectorAll('.calc__panel.active .calc__radio:checked')];
			const rate = picked.reduce((all, radio) => all + Number(radio.dataset.rate || 0), 1);   // доля к цене
			const fix = picked.reduce((all, radio) => all + Number(radio.dataset.fix || 0), 0);     // рубли за заказ
			const total = Math.round(price / per * value * rate + fix).toLocaleString('ru-RU');

			range.style.setProperty('--fill', (value - range.min) / (range.max - range.min) * 100 + '%');
			if (quantity) quantity.textContent = text;
			if (sum) sum.textContent = total;
			if (known) known.hidden = !Number(price);   // цены нет — вместо суммы «по расчёту»
			if (ask) ask.hidden = Boolean(Number(price));

			if (order) {
				const lines = picked.map((radio) => {
					const name = radio.closest('.calc__option').querySelector('.calc__name');
					return (name ? name.textContent + ': ' : '') + radio.value;
				});
				const choice = [current.textContent.trim() + ', ' + text, ...lines, Number(price) ? 'от\u00a0' + total + '\u00a0₽' : 'цена по расчёту'].join('; ');

				const output = order.querySelector('.log__order-text');
				const input = order.querySelector('[name="your-calc"]');

				order.hidden = false;
				if (output) output.textContent = choice;
				if (input) input.value = choice;
			}
		};

		chips.forEach((chip) => {
			chip.addEventListener('click', () => {
				current = chip;
				chips.forEach((item) => {
					item.classList.toggle('active', item === chip);
					item.setAttribute('aria-pressed', String(item === chip));
				});
				calc.querySelectorAll('.calc__panel').forEach((panel) => {
					panel.classList.toggle('active', panel.id === chip.getAttribute('aria-controls'));
				});
				range.min = chip.dataset.min;
				range.step = chip.dataset.min;
				range.max = chip.dataset.max;
				range.value = chip.dataset.value;
				count();
			});
		});

		range.addEventListener('input', count);
		calc.querySelectorAll('.calc__radio').forEach((radio) => radio.addEventListener('change', count));
		count();
	}

	/* ПАРАМЕТРЫ РАСЧЁТА на телефоне: выпадающие списки. Меню — те же переключатели, поэтому расчёт о списках не знает */
	if (document.querySelector('.calc__trigger')) {
		const options = [...document.querySelectorAll('.calc__option')]
			.filter((option) => option.querySelector('.calc__trigger') && option.querySelector('.calc__choices'));

		const toggle = (option, open) => {
			option.classList.toggle('open', open);
			option.querySelector('.calc__trigger').setAttribute('aria-expanded', String(open));
		};
		const closeAll = (except) => options.forEach((option) => option !== except && toggle(option, false));

		options.forEach((option) => {
			const trigger = option.querySelector('.calc__trigger');
			const name = option.querySelector('.calc__name');
			const choices = option.querySelector('.calc__choices');

			trigger.addEventListener('click', () => {
				const open = !option.classList.contains('open');
				closeAll(option);
				toggle(option, open);
				if (open) option.querySelector('.calc__radio:checked')?.focus({ preventScroll: true });
			});

			choices.addEventListener('change', (e) => {
				const caption = trigger.querySelector('.calc__trigger-text');
				if (caption) caption.textContent = e.target.value;
				trigger.setAttribute('aria-label', (name ? name.textContent + ': ' : '') + e.target.value);
			});

			// выбор пальцем или мышью закрывает список; стрелки клавиатуры (detail = 0) только листают
			choices.addEventListener('click', (e) => {
				if (e.detail && e.target.closest('.calc__choice')) toggle(option, false);
			});

			option.addEventListener('keydown', (e) => {
				if (!option.classList.contains('open') || (e.key !== 'Escape' && e.key !== 'Enter') || e.target === trigger && e.key === 'Enter') return;
				e.preventDefault();
				toggle(option, false);
				trigger.focus({ preventScroll: true });
			});
		});

		document.addEventListener('click', (e) => {
			if (!e.target.closest('.calc__option')) closeAll();
		});
	}

	/* КВИЗ: один вопрос на экране. Число шагов любое, последний — контакты. Без скрипта видны все шаги. */
	if (document.querySelector('.quiz__form')) {
		document.querySelectorAll('.quiz__form').forEach((form) => {
			const steps = [...form.querySelectorAll('.quiz__step')];
			const next = form.querySelector('.quiz__next');
			const back = form.querySelector('.quiz__back');
			const count = form.querySelector('.quiz__count');
			const bar = form.querySelector('.quiz__bar');
			const submit = form.querySelector('[type="submit"]');
			if (steps.length < 2 || !next || !back) return;

			let index = 0;
			let pointer = false;   // ответ выбран мышью или пальцем, а не стрелками клавиатуры

			const answered = (step) => !step.querySelector('.quiz__input') || step.querySelector('.quiz__input:checked') !== null;

			const show = (number, move = true) => {
				index = Math.max(0, Math.min(number, steps.length - 1));
				const last = index === steps.length - 1;

				steps.forEach((step, k) => step.classList.toggle('is-hidden', k !== index));
				if (count) count.textContent = `Шаг ${index + 1} из ${steps.length}`;
				if (bar) bar.style.width = (index + 1) / steps.length * 100 + '%';
				back.disabled = index === 0;
				next.hidden = last;
				next.disabled = !answered(steps[index]);
				if (submit) submit.disabled = !last;   // Enter в вопросе не отправляет форму

				// начало следующего вопроса ушло за верх экрана — вернуть его
				if (move && form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start' });
			};

			form.classList.add('quiz__form--ready');
			form.querySelectorAll('.quiz__head, .quiz__nav').forEach((item) => { item.hidden = false; });

			next.addEventListener('click', () => show(index + 1));
			back.addEventListener('click', () => show(index - 1));
			form.addEventListener('pointerdown', () => { pointer = true; });
			form.addEventListener('keydown', () => { pointer = false; });

			// один вариант из списка — следующий вопрос открывается сам
			form.addEventListener('change', (e) => {
				if (!e.target.matches('.quiz__input')) return;
				const step = steps[index];
				next.disabled = !answered(step);
				if (e.target.type === 'radio' && pointer) {
					setTimeout(() => {
						if (steps[index] === step) show(index + 1);
					}, 300);
				}
			});

			form.addEventListener('reset', () => setTimeout(() => show(0, false), 5000));   // после «Спасибо»
			show(0, false);
		});
	}

	/* ЧЕРТЁЖ И ФАСАД */
	if (document.querySelector('.compare__range')) {
		document.querySelectorAll('.compare__range').forEach((range) => {
			range.addEventListener('input', () => {
				range.parentElement.style.setProperty('--position', range.value + '%');
			});
		});
	}

	/* АККОРДЕОН: открыт один пункт */
	if (document.querySelector('.accordion')) {
		const accordions = document.querySelectorAll('.accordion');

		accordions.forEach((accordion) => {
			accordion.querySelector('.accordion__toggle')?.addEventListener('click', () => {
				const open = !accordion.classList.contains('active');

				accordions.forEach((item) => {
					item.classList.toggle('active', item === accordion && open);
					item.querySelector('.accordion__toggle')?.setAttribute('aria-expanded', String(item === accordion && open));
				});
			});
		});
	}

	/* НОМЕР КАРТОЧКИ для стопки и появления по очереди */
	if (document.querySelector('.pain, .steps__item')) {
		document.querySelectorAll('.pain, .steps__item').forEach((item) => {
			item.style.setProperty('--index', [...item.parentElement.children].indexOf(item));
		});
	}

	/* ПОЯВЛЕНИЕ: слово в заголовке «печатается», этапы выходят по очереди */
	if (document.querySelector('.accent, .steps__list') && !calm) {
		const observer = new IntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (!entry.isIntersecting) return;
				entry.target.classList.remove('is-dry', 'is-hidden');
				observer.unobserve(entry.target);
			});
		}, { threshold: 0.2 });

		document.querySelectorAll('.accent, .steps__list').forEach((item) => {
			item.classList.add(item.matches('.accent') ? 'is-dry' : 'is-hidden');
			observer.observe(item);
		});
	}

	/* ПРОКРУТКА: кнопка связи, полоса этапов, фоны и предметы с data-speed */
	if (document.querySelector('.dock, .steps__line, [data-speed]')) {
		const dock = document.querySelector('.dock');
		const line = document.querySelector('.steps__line');
		const moving = calm ? [] : document.querySelectorAll('[data-speed]');
		let waiting = false;

		const onScroll = () => {
			const height = window.innerHeight;
			waiting = false;

			if (dock) {
				dock.classList.toggle('active', window.scrollY > height * 0.8);
				dock.style.setProperty('--page', window.scrollY / Math.max(1, root.scrollHeight - height) * 100);
			}

			if (line) {
				const passed = (height * 0.86 - line.getBoundingClientRect().top) / (height * 0.5);
				line.style.setProperty('--progress', Math.min(1, Math.max(0, passed)));
			}

			moving.forEach((item) => {
				const box = item.parentElement.getBoundingClientRect();
				if (box.bottom < -200 || box.top > height + 200) return;

				const max = item.matches('.section__bg') ? box.height * 0.19 : 70;
				const shift = (box.top + box.height / 2 - height / 2) * -item.dataset.speed;
				item.style.setProperty('--shift', Math.max(-max, Math.min(max, shift)).toFixed(1) + 'px');
			});
		};

		const request = () => {
			if (waiting) return;
			waiting = true;
			requestAnimationFrame(onScroll);
		};

		window.addEventListener('scroll', request, { passive: true });
		window.addEventListener('resize', request);
		onScroll();
	}

	/* ДВИЖЕНИЕ ЗА КУРСОРОМ — только мышь */
	if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !calm) {

		// краска заливает кнопку от точки, где вошёл курсор
		['pointerover', 'pointerout'].forEach((name) => {
			document.addEventListener(name, (e) => {
				const item = e.target.closest('.button, .header__burger, .guarantee');
				if (!item || item.contains(e.relatedTarget)) return;

				const box = item.getBoundingClientRect();
				item.style.setProperty('--x', e.clientX - box.left + 'px');
				item.style.setProperty('--y', e.clientY - box.top + 'px');
			});
		});

		// предметы первого экрана
		if (document.querySelector('.hero [data-depth]')) {
			const hero = document.querySelector('.hero');
			const items = hero.querySelectorAll('[data-depth]');

			hero.addEventListener('pointermove', (e) => {
				const x = e.clientX / window.innerWidth - 0.5;
				const y = e.clientY / window.innerHeight - 0.5;

				items.forEach((item) => {
					item.style.setProperty('--move-x', (-x * item.dataset.depth).toFixed(1) + 'px');
					item.style.setProperty('--move-y', (-y * item.dataset.depth).toFixed(1) + 'px');
				});
			});
		}

		// наклон карточек; размер берём один раз при входе: у наклонённой он меняется, и она дрожит
		if (document.querySelector('.result, .tile, .guarantee')) {
			document.querySelectorAll('.result, .tile, .guarantee').forEach((card) => {
				let box = null;
				let top = 0;

				card.addEventListener('pointerenter', () => {
					box = card.getBoundingClientRect();
					top = box.top + window.scrollY;
					card.classList.add('is-tilt');
				});

				card.addEventListener('pointermove', (e) => {
					if (!box) return;
					const x = (e.clientX - box.left) / box.width;
					const y = (e.clientY + window.scrollY - top) / box.height;

					card.style.setProperty('--rotate-x', ((0.5 - y) * 5).toFixed(2) + 'deg');
					card.style.setProperty('--rotate-y', ((x - 0.5) * 5).toFixed(2) + 'deg');
					card.style.setProperty('--light-x', (x * 100).toFixed(0) + '%');
					card.style.setProperty('--light-y', (y * 100).toFixed(0) + '%');
				});

				card.addEventListener('pointerleave', () => {
					card.classList.remove('is-tilt');
					card.style.removeProperty('--rotate-x');
					card.style.removeProperty('--rotate-y');
				});
			});
		}
	}

	/* КАРТА: загружается заранее, за экран до появления. Подложка у Яндекса приходит кусками,
	   поэтому карта показывается через 1,5 с после загрузки, до этого в рамке метка */
	if (document.querySelector('.location__map')) {
		const observerMap = new IntersectionObserver((entries, observer) => {
			entries.forEach((entry) => {
				if (!entry.isIntersecting) return;
				const map = entry.target;
				observer.unobserve(map);
				if (!map.dataset.mapId) return;

				const frame = document.createElement('iframe');
				frame.className = 'location__frame';
				frame.title = 'Карта';
				frame.src = `https://yandex.ru/map-widget/v1/?um=${map.dataset.mapId}&source=constructor`;
				frame.addEventListener('load', () => setTimeout(() => frame.classList.add('is-ready'), 1500));
				map.append(frame);
			});
		}, { rootMargin: '1000px 0px' });

		document.querySelectorAll('.location__map').forEach((map) => observerMap.observe(map));
	}

	/* ТРЕБОВАНИЯ: вкладка открывает таблицу с тем же номером. На телефоне вкладки — выпадающий список */
	if (document.querySelector('.rules__tab')) {
		document.querySelectorAll('.rules__box').forEach((box) => {
			const tabs = box.querySelectorAll('.rules__tab');
			const panels = box.querySelectorAll('.rules__panel');
			const nav = box.querySelector('.rules__nav');
			const trigger = box.querySelector('.rules__trigger');
			const caption = box.querySelector('.rules__trigger-text');

			const toggle = (open) => {
				nav?.classList.toggle('open', open);
				trigger?.setAttribute('aria-expanded', String(open));
			};

			tabs.forEach((tab, index) => {
				tab.addEventListener('click', () => {
					tabs.forEach((item, i) => {
						item.classList.toggle('active', i === index);
						item.setAttribute('aria-pressed', String(i === index));
						panels[i]?.classList.toggle('active', i === index);
					});
					if (caption) caption.textContent = tab.textContent;
					toggle(false);
				});
			});

			if (!nav || !trigger) return;

			trigger.addEventListener('click', () => toggle(!nav.classList.contains('open')));
			nav.addEventListener('keydown', (e) => {
				if (e.key !== 'Escape' || !nav.classList.contains('open')) return;
				toggle(false);
				trigger.focus({ preventScroll: true });
			});
			document.addEventListener('click', (e) => {
				if (!nav.contains(e.target)) toggle(false);
			});
		});
	}

	/* РЕКВИЗИТЫ: копирование одного значения или всей карточки */
	if (document.querySelector('.requisites__card')) {
		// без https буфер обмена браузера закрыт — копируем через временное поле
		const copy = async (text) => {
			if (navigator.clipboard && window.isSecureContext) {
				await navigator.clipboard.writeText(text);
				return;
			}
			const field = document.createElement('textarea');
			field.value = text;
			field.style.cssText = 'position:fixed;opacity:0';
			document.body.append(field);
			field.select();
			const done = document.execCommand('copy');
			field.remove();
			if (!done) throw new Error('copy');
		};

		document.querySelectorAll('.requisites__card').forEach((card) => {
			const value = (row) => row.querySelector('.requisites__value')?.textContent.trim() || '';

			card.querySelectorAll('.requisites__copy').forEach((button) => {
				button.addEventListener('click', () => {
					copy(value(button.closest('.requisites__row'))).then(() => {
						button.classList.add('is-done');
						setTimeout(() => button.classList.remove('is-done'), 1600);
					}).catch(() => {});
				});
			});

			const all = card.querySelector('.requisites__all');
			if (!all) return;
			const caption = all.textContent;

			all.addEventListener('click', () => {
				const text = [...card.querySelectorAll('.requisites__row')]
					.map((row) => `${row.querySelector('.requisites__name')?.textContent.trim()}: ${value(row)}`).join('\n');

				copy(text).then(() => {
					all.textContent = 'Скопировано';
					setTimeout(() => { all.textContent = caption; }, 1600);
				}).catch(() => {});
			});
		});
	}

	/* ФАЙЛ: имя выбранного макета на кнопке */
	if (document.querySelector('.log__file-input')) {
		document.querySelectorAll('.log__file-input').forEach((input) => {
			const name = input.closest('.log__file')?.querySelector('.log__file-name');
			if (!name) return;

			const text = name.textContent;
			input.addEventListener('change', () => {
				name.textContent = input.files[0]?.name || text;
			});
		});
	}
});
