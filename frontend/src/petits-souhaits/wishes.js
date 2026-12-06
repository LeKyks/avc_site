const result = document.querySelector('#wish-result');

function showWish() {
  try {
    const wish = localStorage.getItem('lorette-wish');
    result.textContent = wish || 'Aucun souhait enregistré dans ce navigateur.';
  } catch (error) {
    console.error('Impossible de lire le souhait :', error);
    result.textContent = 'Impossible de lire le souhait dans ce navigateur.';
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === 'lorette-wish' || event.key === null) showWish();
});
showWish();
