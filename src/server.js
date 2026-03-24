import 'dotenv/config';

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import cors from 'cors';
import express from 'express';

import { langeek } from './langeek.js';
import { wiktionary } from './wiktionary.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(join(root, 'public')));

app.get('/api/wiktionary/:word', wiktionary);
app.get('/api/langeek/:word', langeek);
app.get('/', (req, res) => res.sendFile(join(root, 'index.html')));

app.listen(port, () =>
	console.log(`Server running at http://localhost:${port}`),
);
