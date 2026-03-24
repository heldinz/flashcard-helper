import axios from 'axios';
import cheerio from 'cheerio';

const getTLContent = async (headers, word) => {
	const url = `https://el.wiktionary.org/api/rest_v1/page/html/${encodeURIComponent(word)}`;
	const response = await axios.get(url, { headers });
	const $ = cheerio.load(response.data);

	// Find the h2 whose text includes the Greek word for English
	const englishH2 = $('h2')
		.filter((_, elem) => $(elem).text().includes('Αγγλικά'))
		.first();

	if (englishH2.length === 0) {
		console.error('Could not find English section for word:', word);
		const err = new Error('English section not found');
		err.status = 404;
		throw err;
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
		const err = new Error('English section not found');
		err.status = 404;
		throw err;
	}

	// Extract and clean the content
	let content = '';
	englishSection.each((_, elem) => {
		content += $(elem).toString();
	});
	return content;
};

// TL input: fetch from English Wiktionary for English definitions
// TL hardcoded to Greek for now
const getENContent = async (headers, word) => {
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
		const err = new Error('Greek section not found in English Wiktionary');
		err.status = 404;
		throw err;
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
		const err = new Error('No definitions found');
		err.status = 404;
		throw err;
	}

	return definitions;
};

export const wiktionary = async (req, res) => {
	try {
		const word = req.params.word;
		const inputLang = req.query.inputLang || 'en';

		const headers = {
			'User-Agent': `Flashcard-Helper/1.0 (${process.env.CONTACT_EMAIL})`,
		};

		if (inputLang === 'en') {
			const content = await getTLContent(headers, word);
			res.json({ content, inputLang });
		} else {
			const definitions = await getENContent(headers, word);
			res.json({ definitions, inputLang });
		}
	} catch (error) {
		if (error.status === 404) {
			return res.status(404).json({ error: error.message });
		}
		console.error('Error fetching Wiktionary content:', error);
		res.status(500).json({ error: 'Failed to fetch Wiktionary content' });
	}
};
