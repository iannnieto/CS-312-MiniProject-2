const express = require('express');
const path = require('path');
const axios = require('axios');
const bodyParser = require('body-parser');

const app = express();

// View engine & static
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));

// Home: search page
app.get('/', (req, res) => {
  res.render('index', { error: null });
});

// Search handler: iTunes API
app.post('/search', async (req, res) => {
  const { query, entity, genreFilter } = req.body;
  if (!query) {
    return res.render('index', { error: 'Please enter a search term.' });
  }

  try {
    const params = {
      term: query,
      entity: entity || 'musicTrack',
      limit: 25
    };
    const { data } = await axios.get('https://itunes.apple.com/search', { params });

    let results = data.results || [];

    // Optional "category" filter by genre
    let activeGenre = null;
    if (genreFilter && genreFilter !== 'All') {
      activeGenre = genreFilter;
      results = results.filter(r => r.primaryGenreName === genreFilter);
    }

    // Build a distinct genre list for the UI
    const genres = Array.from(new Set(results.map(r => r.primaryGenreName).filter(Boolean)));
    genres.sort();

    res.render('results', {
      query,
      entity: params.entity,
      results,
      genres: ['All', ...genres],
      activeGenre,
      error: null
    });
  } catch (err) {
    console.error(err.message);
    res.render('index', { error: 'Sorry, something went wrong fetching data. Try again.' });
  }
});

// Bonus: Spotify oEmbed by pasted URL
app.post('/embed', async (req, res) => {
  const { spotifyUrl } = req.body;
  if (!spotifyUrl) {
    return res.render('embed', { oembed: null, error: 'Please paste a Spotify URL.' });
  }

  try {
    const { data } = await axios.get('https://open.spotify.com/oembed', {
      params: { url: spotifyUrl }
    });
    // data contains HTML snippet we can render safely
    res.render('embed', { oembed: data, error: null });
  } catch (err) {
    console.error(err.message);
    res.render('embed', { oembed: null, error: 'Invalid or unsupported Spotify URL.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
