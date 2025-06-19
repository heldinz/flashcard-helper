document.addEventListener('DOMContentLoaded', () => {
	const wordInput = document.getElementById('word-input');
	const searchBtn = document.getElementById('search-btn');
	const serviceLinksDiv = document.getElementById('service-links');
	const wiktionaryContent = document.getElementById('wiktionary-content');
	const langeekContent = document.getElementById('langeek-content');
	const selectionAction = document.getElementById('selection-action');
	const forvoLink = document.getElementById('forvo-link');
	const imagesLink = document.getElementById('images-link');

	const services = [
		{
			id: 'wiktionary',
			name: 'Wiktionary',
			url: 'https://el.wiktionary.org/wiki/',
			appendWord: true,
		},
		{
			id: 'images',
			name: 'Google Images',
			url: 'https://www.google.com/search?tbm=isch&q=',
			appendWord: true,
		},
		{
			id: 'langeek',
			name: 'Langeek Dictionary',
			url: 'https://dictionary.langeek.co/',
			appendWord: true,
		},
		{
			id: 'forvo',
			name: 'Forvo',
			url: 'https://forvo.com/',
			appendWord: false,
		},
	];

	const langeekURL = services.find((s) => s.id === 'langeek').url;
	const imagesURL = services.find((s) => s.id === 'images').url;
	const forvoURL = services.find((s) => s.id === 'forvo').url;

	function createServiceLinks(word) {
		const encodedWord = encodeURIComponent(word);

		serviceLinksDiv.innerHTML = services
			.map(
				(service) =>
					`<a href="${service.url}${service.appendWord ? encodedWord : ''}" target="_blank" rel="noreferrer">${service.name}</a>`,
			)
			.join('');
	}

	async function loadWiktionaryResults(word) {
		try {
			wiktionaryContent.innerHTML =
				'<p class="loading-message">Loading Wiktionary results...</p>';

			const response = await fetch(
				`http://localhost:3000/api/wiktionary/${encodeURIComponent(word)}`,
			);
			const data = await response.json();

			if (response.ok) {
				wiktionaryContent.innerHTML = data.content;
			} else {
				wiktionaryContent.innerHTML = `<p class="error-message">Error: ${data.error}</p>`;
			}
		} catch (error) {
			console.error('Error fetching Wiktionary content:', error);
			wiktionaryContent.innerHTML =
				'<p class="error-message">Failed to load Wiktionary content. Make sure the server is running.</p>';
		}
	}

	async function loadLangeekResults(word) {
		try {
			langeekContent.innerHTML =
				'<p class="loading-message">Loading Langeek results...</p>';

			const response = await fetch(
				`http://localhost:3000/api/langeek/${encodeURIComponent(word)}`,
			);
			const data = await response.json();

			if (response.ok && Array.isArray(data) && data.length > 0) {
				const resultsHtml = data
					.map(
						(item) => `
                    <div class="langeek-item">
                        <dt class="english">
                          ${item.entry}
                          [<a href="${langeekURL}/en/word/${item.id}?entry=${item.entry}" target="_blank" rel="noreferrer">↗</a>]
                        </dt>
                        <dd>${item.translation?.wordPhoto?.photoThumbnail ? `<img src="${item.translation.wordPhoto.photoThumbnail}">` : ''}</dd>
                    </div>
                `,
					)
					.join('');

				langeekContent.innerHTML = `<dl>${resultsHtml}</dl>`;
			} else {
				langeekContent.innerHTML =
					'<p class="error-message">No results found in Langeek</p>';
			}
		} catch (error) {
			console.error('Error fetching Langeek content:', error);
			langeekContent.innerHTML =
				'<p class="error-message">Failed to load Langeek content. Make sure the server is running.</p>';
		}
	}

	function getForvoLink(text) {
		const encodedWord = encodeURIComponent(text);
		return `${forvoURL}/word/${encodedWord}/#el`;
	}

	function getImagesLink(text) {
		const encodedWord = encodeURIComponent(text);
		return `${imagesURL}${encodedWord}`;
	}

	async function handleSearch() {
		const word = wordInput.value.trim();
		if (!word) {
			alert('Please enter a word');
			return;
		}

		createServiceLinks(word);

		// Load both results in parallel
		await Promise.all([loadWiktionaryResults(word), loadLangeekResults(word)]);
	}

	// Display pop-up button with links upon text selection in the Wiktionary content
	wiktionaryContent.addEventListener('mouseup', () => {
		setTimeout(() => {
			const selection = window.getSelection();
			const selectedWords = selection.toString().trim().split(' ');
			const lookupWord = selectedWords[selectedWords.length - 1];

			// Only show the button if selection is inside wiktionaryContent
			if (
				lookupWord &&
				selection.rangeCount > 0 &&
				wiktionaryContent.contains(selection.anchorNode)
			) {
				const range = selection.getRangeAt(0);
				const rect = range.getBoundingClientRect();

				// Update links
				forvoLink.href = getForvoLink(lookupWord);
				imagesLink.href = getImagesLink(lookupWord);

				// Position and show the selection actions
				selectionAction.style.top = `${rect.bottom + 10}px`;
				selectionAction.style.left = `${rect.left}px`;
				selectionAction.classList.add('visible');
			} else {
				selectionAction.classList.remove('visible');
			}
		}, 100);
	});

	// Hide selection actions when clicking outside
	document.addEventListener('click', (e) => {
		if (!selectionAction.contains(e.target) && e.target !== selectionAction) {
			selectionAction.classList.remove('visible');
		}
	});

	// Event listeners
	searchBtn.addEventListener('click', handleSearch);
	wordInput.addEventListener('keypress', (e) => {
		if (e.key === 'Enter') {
			handleSearch();
		}
	});
});
