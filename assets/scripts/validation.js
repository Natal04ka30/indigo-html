"use strict"
document.addEventListener('DOMContentLoaded', function () {

	/* ==========================================================================
	   01. ОКНО ЗАЯВКИ (.modal-overlay) — как в theme-mono
	   --------------------------------------------------------------------------
	   data-btn-modal="имя" открывает .modal[data-modal="имя"]. data-order у кнопки
	   подставляется в поле «Что нужно изготовить». Закрытие: крестик, клик
	   по фону, Esc. Пока окно открыто, у <html> класс .block.
	   ========================================================================== */
	if (document.querySelector('[data-btn-modal]') && document.querySelector('.modal-overlay')) {
		let current = null;      // открытая .modal-overlay
		let lastTrigger = null;  // кнопка, с которой открыли, — вернём на неё фокус

		const close = () => {
			if (!current) return;
			current.classList.remove('modal-overlay--open');
			current.inert = true;
			document.documentElement.classList.remove('block');
			current = null;
			lastTrigger?.focus();
		};

		const open = (trigger) => {
			const overlay = document.querySelector('.modal[data-modal="' + trigger.dataset.btnModal + '"]')?.closest('.modal-overlay');
			if (!overlay) return;

			const details = overlay.querySelector('[name="your-details"]');
			if (details && trigger.dataset.order) details.value = trigger.dataset.order;

			lastTrigger = trigger;
			current = overlay;
			overlay.inert = false;
			overlay.classList.add('modal-overlay--open');
			document.documentElement.classList.add('block');
			setTimeout(() => overlay.querySelector('input, textarea')?.focus(), 300);
		};

		// один обработчик на документ — работает и для кнопок в копиях слайдов
		document.addEventListener('click', (e) => {
			const trigger = e.target.closest('[data-btn-modal]');
			if (trigger) open(trigger);
			else if (e.target === current || e.target.closest('.modal__close')) close();
		});

		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') close();
		});
	}

	/* ==========================================================================
	   02. ФОРМЫ ЗАЯВКИ (Contact Form 7, разметка .log)
	   --------------------------------------------------------------------------
	   В вёрстке поля проверяет JustValidate, отправка — демо. На WordPress
	   проверяет и отправляет Contact Form 7, отсюда работает только «Спасибо».
	   ========================================================================== */
	if (document.querySelector('form.wpcf7-form')) {
		const showFormSent = (form) => {
			const success = form.querySelector('.form__success');
			if (!success) return;

			form.classList.add('is-sent');
			success.hidden = false;
			setTimeout(() => {
				form.closest('.modal-overlay--open')?.querySelector('.modal__close')?.click();
				form.classList.remove('is-sent');
				success.hidden = true;
			}, 5000);
		};

		document.addEventListener('wpcf7mailsent', (e) => {
			showFormSent(e.target.closest('.wpcf7')?.querySelector('form') || e.target);
		});

		document.querySelectorAll('form.wpcf7-form').forEach((form) => {
			if (form.closest('.wpcf7') || typeof JustValidate === 'undefined') return;   // форма WordPress — проверка и отправка плагина

			const name = form.querySelector('[name="your-name"]');
			const phone = form.querySelector('[name="your-phone"]');
			const approval = form.querySelector('[name="acceptance-pp"]');

			const validator = new JustValidate(form, {
				focusInvalidField: true,
				errorLabelStyle: {},   // цвет ошибки — из темы
			});

			if (name) {
				validator.addField(name, [
					{ rule: 'required', errorMessage: 'Введите имя' },
					{ rule: 'minLength', value: 2, errorMessage: 'Минимум 2 символа' },
					{ rule: 'maxLength', value: 50, errorMessage: 'Максимум 50 символов' },
				]);
			}

			if (phone) {
				validator.addField(phone, [
					{ rule: 'required', errorMessage: 'Введите телефон' },
					{ rule: 'customRegexp', value: /^[\d\s()+-]{10,}$/, errorMessage: 'Проверьте номер' },
				]);
			}

			if (approval) {
				validator.addField(approval, [
					{ rule: 'required', errorMessage: 'Поставьте галочку согласия.' },
				], { errorsContainer: approval.closest('.log__group-approval') });
			}

			// демо: кольцо на кнопке, затем «Спасибо»
			validator.onSuccess(() => {
				form.classList.add('submitting');
				setTimeout(() => {
					form.classList.remove('submitting');
					form.reset();
					showFormSent(form);
				}, 800);
			});
		});
	}
});
