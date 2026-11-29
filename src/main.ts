import { mount } from 'svelte';
import './lib/design/fonts.css';
import './lib/design/tokens.css';
import './lib/design/motion.css';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });
