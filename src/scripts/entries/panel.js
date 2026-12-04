import { marked } from 'marked';
import './public.js'; // Import common public scripts
import '../utils/events.js';
import '../utils/storage.js';
import '../utils/text_editor.js';

window.marked = marked;
