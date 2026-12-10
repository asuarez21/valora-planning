(() => {
  'use strict';
  const form = document.getElementById('contact-form');
  if (!form) return;
  const button = document.getElementById('submit-button');
  const status = document.getElementById('form-status');
  const error = document.getElementById('form-error');
  const fields = Array.from(form.querySelectorAll('input:not([type="hidden"]):not([name="_gotcha"]), select, textarea'));
  let busy = false;

  // Keep native validation as the fallback when JavaScript is unavailable.
  form.noValidate = true;
  for (const field of fields) {
    const note = document.createElement('p');
    note.id = `${field.id}-error`;
    note.className = 'field-error';
    field.insertAdjacentElement('afterend', note);
    const original = field.getAttribute('aria-describedby') || '';
    field.setAttribute('aria-describedby', `${original} ${note.id}`.trim());
    field.addEventListener('input', () => {
      field.removeAttribute('aria-invalid');
      note.textContent = '';
    });
  }

  const showFieldError = (field, message) => {
    field.setAttribute('aria-invalid', 'true');
    document.getElementById(`${field.id}-error`).textContent = message;
  };
  const clearFeedback = () => {
    status.textContent = '';
    error.textContent = '';
    for (const field of fields) {
      field.removeAttribute('aria-invalid');
      document.getElementById(`${field.id}-error`).textContent = '';
    }
  };
  const validate = () => {
    let firstInvalid = null;
    for (const field of fields) {
      let message = '';
      if (field.required && !field.value.trim()) {
        message = field.tagName === 'SELECT' ? 'Please select a topic.' : `Please enter ${field.id === 'name' ? 'your name' : field.id === 'email' ? 'your email address' : 'a brief message'}.`;
      } else if (!field.validity.valid) {
        message = field.type === 'email' ? 'Enter a valid email address, such as name@example.com.' : field.validationMessage;
      }
      if (message) {
        showFieldError(field, message);
        firstInvalid ||= field;
      }
    }
    if (firstInvalid) {
      error.textContent = 'Please correct the highlighted fields. Your message has not been sent.';
      firstInvalid.focus();
      return false;
    }
    return true;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    clearFeedback();
    if (!validate()) return;
    if (form.elements.namedItem('_gotcha').value) {
      error.textContent = 'We could not submit this form. Please contact Alex by email or phone.';
      error.focus();
      return;
    }
    busy = true;
    button.disabled = true;
    button.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    status.textContent = 'Sending your message…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        signal: controller.signal
      });
      if (response.ok) {
        form.reset();
        status.textContent = 'Thank you. Your message has been sent. Alex will be in touch.';
        status.focus();
      } else {
        const data = await response.json().catch(() => ({}));
        let firstInvalid = null;
        for (const item of Array.isArray(data.errors) ? data.errors : []) {
          const field = fields.find((candidate) => candidate.name === item.field);
          if (field) {
            showFieldError(field, item.message || 'Please check this field.');
            firstInvalid ||= field;
          }
        }
        status.textContent = '';
        error.textContent = response.status === 429
          ? 'The form is temporarily unavailable. Please email Alex@ValoraPlanning.com or call (920) 815-5808. Your message is still here.'
          : firstInvalid
            ? 'Please correct the highlighted fields and try again. Your message has not been sent.'
            : 'We could not confirm your submission. Please email Alex@ValoraPlanning.com or call (920) 815-5808. Your message is still here.';
        (firstInvalid || error).focus();
      }
    } catch {
      status.textContent = '';
      error.textContent = 'We could not confirm your submission. Please email Alex@ValoraPlanning.com or call (920) 815-5808 before sending again. Your message is still here.';
      error.focus();
    } finally {
      clearTimeout(timer);
      busy = false;
      button.disabled = false;
      button.textContent = 'Send message';
      form.removeAttribute('aria-busy');
    }
  });
})();
