try {
  if (localStorage.getItem('modoNavidadVantage') === 'true') {
    document.documentElement.classList.add('modo-navideno');
  }
} catch (error) {
    
}