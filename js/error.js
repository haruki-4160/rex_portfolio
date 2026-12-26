document.addEventListener('DOMContentLoaded', () => {
  const backBtn = document.querySelector('[data-go-back]');
  if (!backBtn) return;
  backBtn.addEventListener('click', () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.assign('/');
    }
  });
});
