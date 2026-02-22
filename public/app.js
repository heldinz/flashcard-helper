document.addEventListener('DOMContentLoaded', () => {
	const wordInput = document.getElementById('word-input');
	const searchBtn = document.getElementById('search-btn');
	const serviceLinksDiv = document.getElementById('service-links');
	const wiktionaryContent = document.getElementById('wiktionary-content');
	const langeekContent = document.getElementById('langeek-content');
	const selectionAction = document.getElementById('selection-action');
	const forvoLink = document.getElementById('forvo-link');
	const imagesLink = document.getElementById('images-link');
	const forvoResultsLink = document.getElementById('forvo-results-link');
	const languageRadios = document.querySelectorAll(
		'input[name="input-language"]',
	);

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

	// Get the currently selected input language
	function getInputLanguage() {
		const selected = document.querySelector(
			'input[name="input-language"]:checked',
		);
		return selected ? selected.value : 'en';
	}

	// Update placeholder text based on selected language
	function updatePlaceholder() {
		const lang = getInputLanguage();
		wordInput.placeholder =
			lang === 'en' ? 'Enter an English word' : 'Enter a Greek word';

		if (wiktionaryContent.querySelector('.loading-message')) {
			wiktionaryContent.innerHTML = `<p class="loading-message">${
				lang === 'en'
					? 'Enter an English word to see translations'
					: 'Enter a Greek word to see definitions'
			}</p>`;
		}
		if (langeekContent.querySelector('.loading-message')) {
			langeekContent.innerHTML = `<p class="loading-message">${
				lang === 'en'
					? 'Enter an English word to see images'
					: 'Enter a Greek word to find images'
			}</p>`;
		}
	}

	// Listen for language selection changes
	languageRadios.forEach((radio) => {
		radio.addEventListener('change', updatePlaceholder);
	});

	function createServiceLinks(word, inputLang) {
		const encodedWord = encodeURIComponent(word);
		const forvoLang = inputLang === 'en' ? 'en' : 'el';

		document.getElementById('service-links-section').style.display = '';
		serviceLinksDiv.innerHTML = services
			.map((service) => {
				let href;
				if (service.id === 'forvo') {
					href = getForvoLink(word, forvoLang);
				} else if (service.id === 'langeek' && inputLang === 'el') {
					href = service.url; // updated to English term on word selection
				} else {
					href = `${service.url}${service.appendWord ? encodedWord : ''}`;
				}
				return `<a href="${href}" data-service="${service.id}" target="_blank" rel="noreferrer">${service.name}</a>`;
			})
			.join('');
	}

	async function loadWiktionaryResults(word, inputLang) {
		try {
			wiktionaryContent.innerHTML =
				'<p class="loading-message">Loading Wiktionary results...</p>';

			const response = await fetch(
				`http://localhost:3000/api/wiktionary/${encodeURIComponent(word)}?inputLang=${inputLang}`,
			);
			const data = await response.json();

			if (response.ok) {
				if (data.inputLang === 'en') {
					// English input: display HTML content with hint
					wiktionaryContent.innerHTML =
						'<p class="hint">Select any word to listen on Forvo or search on Google Images</p>' +
						data.content;
				} else {
					// Greek input: display English definitions with text selection
					if (data.definitions && data.definitions.length > 0) {
						const definitionsHtml = data.definitions
							.map(
								(def) => `
								<div class="definition-item">
									<span class="definition-text selectable-definition">${def}</span>
								</div>
							`,
							)
							.join('');
						wiktionaryContent.innerHTML = `
							<p class="hint">Select a word from any definition to find images</p>
							${definitionsHtml}
						`;
					} else {
						wiktionaryContent.innerHTML =
							'<p class="error-message">No definitions found</p>';
					}
				}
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

	function getForvoLink(text, lang = 'el') {
		const encodedWord = encodeURIComponent(text);
		return `https://forvo.com/word/${encodedWord}/#${lang}`;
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

		const inputLang = getInputLanguage();
		createServiceLinks(word, inputLang);

		if (inputLang === 'en') {
			forvoResultsLink.style.display = 'none';
			await Promise.all([
				loadWiktionaryResults(word, inputLang),
				loadLangeekResults(word),
			]);
		} else {
			forvoResultsLink.href = getForvoLink(word, 'el');
			forvoResultsLink.style.display = 'inline-block';
			langeekContent.innerHTML =
				'<p class="loading-message">Select a definition above to find images</p>';
			await loadWiktionaryResults(word, inputLang);
		}
	}

	// Display pop-up button with links upon text selection in the Wiktionary content
	wiktionaryContent.addEventListener('mouseup', () => {
		setTimeout(() => {
			const selection = window.getSelection();
			const selectedText = selection.toString().trim();

			// Only show the popup if selection is inside wiktionaryContent
			if (
				selectedText &&
				selection.rangeCount > 0 &&
				wiktionaryContent.contains(selection.anchorNode)
			) {
				const range = selection.getRangeAt(0);
				const rect = range.getBoundingClientRect();

				// Check if selection is from a definition item (Greek mode)
				const isDefinitionSelection =
					selection.anchorNode.parentElement?.classList.contains(
						'selectable-definition',
					) ||
					selection.anchorNode.parentElement?.parentElement?.classList.contains(
						'selectable-definition',
					);

				const separator = selectionAction.querySelector('.separator');

				if (isDefinitionSelection) {
					// Greek-to-English: English word selected — only offer inline image search
					forvoLink.style.display = 'none';
					separator.style.display = 'none';
					imagesLink.style.display = '';
					imagesLink.textContent = 'Find images';
					imagesLink.href = '#';
					imagesLink.onclick = async (e) => {
						e.preventDefault();
						await loadLangeekResults(selectedText);
						selectionAction.classList.remove('visible');
					};
					// Update the Langeek quick link to the selected English word
					const langeekServiceLink = serviceLinksDiv.querySelector(
						'[data-service="langeek"]',
					);
					if (langeekServiceLink) {
						langeekServiceLink.href = `${langeekURL}${encodeURIComponent(selectedText)}`;
					}
				} else {
					// English-to-Greek: Greek word selected (use last word)
					const lookupWord = selectedText.split(' ').at(-1);
					forvoLink.style.display = '';
					forvoLink.textContent = 'Forvo ↗';
					separator.style.display = '';
					imagesLink.style.display = '';
					imagesLink.textContent = 'Google Images ↗';
					forvoLink.href = getForvoLink(lookupWord, 'el');
					imagesLink.href = getImagesLink(lookupWord);
					imagesLink.onclick = null;
				}

				// Position and show the selection actions
				selectionAction.style.top = `${rect.bottom + 10}px`;
				selectionAction.style.left = `${rect.left}px`;
				selectionAction.classList.add('visible');
			} else {
				selectionAction.classList.remove('visible');
			}
		}, 100);
	});

	// Hide selection actions when clicking outside or scrolling
	document.addEventListener('click', (e) => {
		if (!selectionAction.contains(e.target) && e.target !== selectionAction) {
			selectionAction.classList.remove('visible');
		}
	});

	window.addEventListener(
		'scroll',
		() => {
			selectionAction.classList.remove('visible');
		},
		{ passive: true },
	);

	// Event listeners
	searchBtn.addEventListener('click', handleSearch);
	wordInput.addEventListener('keypress', (e) => {
		if (e.key === 'Enter') {
			handleSearch();
		}
	});
});
