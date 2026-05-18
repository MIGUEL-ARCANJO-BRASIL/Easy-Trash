async function testAutazMirimCorrectCep() {
  const streetName = "Avenida Autaz Mirim";
  const number = "9360";
  const districtName = "Jorge Teixeira";
  const cityName = "Manaus";
  const stateName = "AM";
  const correctCep = "69088-245";

  // Testes de diferentes formatos de query no Nominatim com o CEP CORRETO
  const queries = [
    `${streetName}, ${number}, ${cityName} - ${stateName}, ${correctCep}, Brazil`,
    `${streetName}, ${number}, ${cityName}, Brazil`,
    `street=${encodeURIComponent(streetName + ', ' + number)}&city=${encodeURIComponent(cityName)}&state=${encodeURIComponent(stateName)}&postalcode=${correctCep}&format=json`
  ];

  const headers = { 'User-Agent': 'EasyLifeEcopontoGeocoder/1.0' };

  for (let i = 0; i < queries.length; i++) {
    const q = queries[i];
    let url = q.includes("street=")
      ? `https://nominatim.openstreetmap.org/search?${q}&limit=1`
      : `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`;

    try {
      const res = await fetch(url, { headers });
      const data = await res.json();
      console.log(`\n--- TESTE ${i + 1}: ${q} ---`);
      if (data && data[0]) {
        console.log(`Encontrado: "${data[0].display_name}"`);
        console.log(`Coordenadas: Lat: ${data[0].lat}, Lng: ${data[0].lon}`);
        console.log(`AddressType: ${data[0].addresstype}, Rank: ${data[0].place_rank}`);
      } else {
        console.log("Nenhum resultado encontrado.");
      }
    } catch (e) {
      console.error("Erro no teste", i, e.message);
    }
  }
}

testAutazMirimCorrectCep();
