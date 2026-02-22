import 'dotenv/config';

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import axios from 'axios';
import cheerio from 'cheerio';
import cors from 'cors';
import express from 'express';

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
const port = 3000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Serve static files from the public directory
app.use(express.static(join(__dirname, 'public')));

// Endpoint to fetch and parse Wiktionary content
app.get('/api/wiktionary/:word', async (req, res) => {
	try {
		const word = req.params.word;
		const inputLang = req.query.inputLang || 'en'; // Default to English input

		// Set User-Agent header as required by Wikimedia
		const headers = {
			'User-Agent': `Flashcard-Helper/1.0 (${process.env.CONTACT_EMAIL})`,
		};

		if (inputLang === 'en') {
			// English input: fetch from Greek Wiktionary for Greek translations
			const url = `https://el.wiktionary.org/api/rest_v1/page/html/${encodeURIComponent(word)}`;
			const response = await axios.get(url, { headers });
			const $ = cheerio.load(response.data);

			// Find the h2 whose text includes the Greek word for English
			const englishH2 = $('h2')
				.filter((_, elem) => $(elem).text().includes('Αγγλικά'))
				.first();

			if (englishH2.length === 0) {
				console.error('Could not find English section for word:', word);
				return res.status(404).json({ error: 'English section not found' });
			}

			// Prefer the wrapping <section> so we get exactly that language's content;
			// fall back to nextUntil('h2') for pages without section wrappers.
			let englishSection;
			const parentSection = englishH2.closest('section[data-mw-section-id]');
			if (parentSection.length > 0) {
				englishSection = parentSection.children().not('h2');
			} else {
				englishSection = englishH2.nextUntil('h2');
			}

			if (englishSection.length === 0) {
				console.error('Could not find English section for word:', word);
				return res.status(404).json({ error: 'English section not found' });
			}

			// Extract and clean the content
			let content = '';
			englishSection.each((_, elem) => {
				content += $(elem).toString();
			});

			// Send the parsed content
			res.json({ content, inputLang: 'en' });
		} else {
			// Greek input: fetch from English Wiktionary for English definitions
			const url = `https://en.wiktionary.org/api/rest_v1/page/html/${encodeURIComponent(word)}`;
			const response = await axios.get(url, { headers });
			const $ = cheerio.load(response.data);

			// Find the Greek section - try multiple selectors
			let greekSection = $('h2:contains("Greek")').nextUntil('h2');

			// If not found, try looking for the id
			if (greekSection.length === 0) {
				greekSection = $('#Greek').parent().nextUntil('h2');
			}

			// If still not found, try section with lang attribute
			if (greekSection.length === 0) {
				greekSection = $('section[data-mw-section-id]')
					.filter((_, elem) => {
						return $(elem).find('h2:contains("Greek")').length > 0;
					})
					.find('ol');
			}

			if (greekSection.length === 0) {
				console.error('Could not find Greek section for word:', word);
				return res
					.status(404)
					.json({ error: 'Greek section not found in English Wiktionary' });
			}

			// Extract English definitions from ordered lists
			const definitions = [];
			greekSection.find('ol li').each((_, elem) => {
				const defText = $(elem).text().trim();
				if (defText) {
					definitions.push(defText);
				}
			});

			if (definitions.length === 0) {
				return res.status(404).json({ error: 'No definitions found' });
			}

			// Send structured data for Greek input
			res.json({ definitions, inputLang: 'el' });
		}
	} catch (error) {
		console.error('Error fetching Wiktionary content:', error);
		res.status(500).json({ error: 'Failed to fetch Wiktionary content' });
	}
});

// Endpoint to fetch Langeek results
app.get('/api/langeek/:word', async (req, res) => {
	try {
		const word = req.params.word;
		const url = `https://api.langeek.co/v1/cs/en/word/?term=${encodeURIComponent(
			word,
		)}&filter=,inCategory,photo`;

		const response = await axios.get(url);
		res.json(response.data || []); // Extract the results array from the response
	} catch (error) {
		console.error('Error fetching Langeek content:', error);
		res.status(500).json({ error: 'Failed to fetch Langeek content' });
	}
});

// Default route to serve the main page
app.get('/', (req, res) => {
	res.sendFile(join(__dirname, 'index.html'));
});

app.listen(port, () => {
	console.log(`Server running at http://localhost:${port}`);
});
