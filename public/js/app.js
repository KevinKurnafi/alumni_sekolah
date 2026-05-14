document.querySelectorAll('[data-toggle-target]').forEach((button) => {
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.toggleTarget);
    if (!target) return;

    target.classList.toggle('open');
  });
});

document.querySelector('.bottom-nav a.active')?.scrollIntoView({
  block: 'nearest',
  inline: 'center'
});

document.querySelectorAll('[data-tab-target]').forEach((button) => {
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.tabTarget);
    if (!target) return;

    const group = button.closest('.dash-panel');
    if (!group) return;

    group.querySelectorAll('[data-tab-target]').forEach((tab) => tab.classList.remove('active'));
    group.querySelectorAll('.dash-tab-panel').forEach((panel) => panel.classList.remove('active'));
    button.classList.add('active');
    target.classList.add('active');
  });
});

document.querySelectorAll('[data-toast]').forEach((toast) => {
  const close = () => {
    toast.classList.add('toast-hide');
    window.setTimeout(() => toast.remove(), 220);
  };

  toast.querySelector('[data-toast-close]')?.addEventListener('click', close);
  window.setTimeout(close, 4500);
});

document.querySelectorAll('[data-alert-modal]').forEach((modal) => {
  if (modal.parentElement !== document.body) {
    document.body.appendChild(modal);
  }

  const close = () => {
    modal.classList.add('alert-modal-hide');
    window.setTimeout(() => modal.remove(), 220);
  };

  modal.querySelector('[data-alert-close]')?.addEventListener('click', close);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) close();
  });
  window.setTimeout(close, 5200);
});
