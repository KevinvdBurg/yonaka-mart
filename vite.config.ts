// Development only: the note key (P) writes its pictures through this. The build is not touched.
import { defineConfig } from 'vite'
import notes from './tools/play/notes-plugin.mjs'

export default defineConfig({ plugins: [notes()] })
