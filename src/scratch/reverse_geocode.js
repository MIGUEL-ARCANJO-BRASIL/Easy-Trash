async function reverseGeocode() {
  const lat = -3.0769;
  const lon = -59.9370;
  const url = `https://nominatim.openstreetmap.org/search?q=${lat},${lon}&format=json&limit=1`;
  const headers = { 'User-Agent': 'EasyLifeEcopontoGeocoder/1.0' };

  try {
    const res = await fetch(url, { headers });
    const data = await res.json();
    console.log("=== ENGENHARIA REVERSA ===");
    if (data && data[0]) {
      console.log("Coordenadas pesquisadas:", lat, lon);
      console.log("Endereço encontrado:", data[0].display_name);
      console.log("Tipo:", data[0].addresstype, "Rank:", data[0].place_rank);
    } else {
      console.log("Nenhum resultado.");
    }
  } catch (e) {
    console.error("Erro:", e.message);
  }
}

reverseGeocode();
