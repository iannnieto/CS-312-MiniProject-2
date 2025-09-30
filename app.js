// app.js - main server file
const express = require('express');
const path = require('path');
const axios = require('axios'); // for api calls
const expressLayouts = require('express-ejs-layouts');

const app = express();

// setup view engine and layouts
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout'); // uses views/layout.ejs

// serve static files and parse form data
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

// routes
// home page
app.get('/', (req, res) => {
  res.render('index', { error: null });
});

// search itunes api
app.post('/search', async (req, res) => {
  const { query, entity, genreFilter } = req.body;
  if (!query) return res.render('index', { error: 'Please enter a search term.' });

  try {
    const params = { term: query, entity: entity || 'musicTrack', limit: 25 };
    const { data } = await axios.get('https://itunes.apple.com/search', { params });

    let results = Array.isArray(data.results) ? data.results : [];

    // filter by genre if selected
    let activeGenre = null;
    if (genreFilter && genreFilter !== 'All') {
      activeGenre = genreFilter;
      results = results.filter(r => r.primaryGenreName === genreFilter);
    }

    const genres = ['All', ...Array.from(new Set(results.map(r => r.primaryGenreName).filter(Boolean))).sort()];

    res.render('results', {
      query,
      entity: params.entity,
      results,
      genres,
      activeGenre,
      error: null
    });
  } catch (err) {
    console.error('Search error:', err.message);
    res.render('index', { error: 'Sorry, something went wrong fetching data. Try again.' });
  }
});

// spotify embed using oembed
app.post('/embed', async (req, res) => {
  const { spotifyUrl } = req.body;
  if (!spotifyUrl) return res.render('embed', { oembed: null, error: 'Please paste a Spotify URL.' });

  try {
    const { data } = await axios.get('https://open.spotify.com/oembed', { params: { url: spotifyUrl } });
    res.render('embed', { oembed: data, error: null });
  } catch (err) {
    console.error('oEmbed error:', err.message);
    res.render('embed', { oembed: null, error: 'Invalid or unsupported Spotify URL.' });
  }
});

// 404 handler
app.use((req, res) => res.status(404).render('index', { error: 'Page not found.' }));

// start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
