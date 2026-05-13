document.querySelectorAll('[data-toggle-target]').forEach((button) => {
  button.addEventListener('click', () => {
    const target = document.getElementById(button.dataset.toggleTarget);
    if (!target) return;

    target.classList.toggle('open');
  });
});
