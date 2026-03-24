import axios from 'axios';

export const langeek = async (req, res) => {
	try {
		const word = req.params.word;
		const url = `https://api.langeek.co/v1/cs/en/word/?term=${encodeURIComponent(
			word,
		)}&filter=,inCategory,photo`;

		const response = await axios.get(url);
		res.json(response.data || []);
	} catch (error) {
		console.error('Error fetching Langeek content:', error);
		res.status(500).json({ error: 'Failed to fetch Langeek content' });
	}
};
