import '@fontsource-variable/outfit';
import '@fontsource-variable/roboto';
import 'material-symbols/rounded.css';
import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';

const app = mount(App, {
  target: document.getElementById('app'),
});

export default app;
