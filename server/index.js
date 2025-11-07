const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Basic helper: sanitize numbers
function onlyDigits(s){ return (s||'').toString().replace(/\D/g,''); }

// CNPJ endpoint using receitaws as example (rate-limited, may block)
// For production use a paid API and/or caching
app.get('/api/cnpj/:cnpj', async (req, res) => {
  const cnpj = onlyDigits(req.params.cnpj);
  if (!/^\d{14}$/.test(cnpj)) return res.status(400).json({error:'CNPJ inválido'});
  try {
    const url = `https://www.receitaws.com.br/v1/cnpj/${cnpj}`;
    const response = await axios.get(url, { timeout: 15000 });
    return res.json(response.data);
  } catch (err) {
    console.error('CNPJ lookup error', err.message || err);
    return res.status(500).json({error: 'Error consultando CNPJ', details: err.message});
  }
});

// CUIT endpoint: validates checksum and returns structure.
// To fetch official AFIP data you'd need an authorized service.
app.get('/api/cuit/:cuit', async (req, res) => {
  const cuit = onlyDigits(req.params.cuit);
  if (!/^\d{11}$/.test(cuit)) return res.status(400).json({error:'CUIT inválido'});
  const pesos = [5,4,3,2,7,6,5,4,3,2];
  let sum = 0;
  for (let i=0;i<10;i++) sum += parseInt(cuit[i],10)*pesos[i];
  let mod = sum % 11;
  let dv = 11 - mod;
  if (dv === 11) dv = 0;
  if (dv === 10) dv = 9;
  const valid = dv === parseInt(cuit[10],10);
  return res.json({cuit, valid_checksum: valid, note: 'Para datos oficiales usar API/servicio pago o scraping autorizado.'});
});

app.listen(PORT, ()=>console.log(`Proxy listening on ${PORT}`));
