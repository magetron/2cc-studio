// Run with node tests/editor.mjs after building the HTML. No npm packages required.
// Without Node, serve the project folder and open tests/editor.html instead.
import {readFileSync} from 'node:fs';
import {runEditorTest} from './editor-core.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
console.log(runEditorTest(html));
