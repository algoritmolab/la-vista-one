import { defineConfig } from 'vite'

// JSX is compiled by esbuild (there is no @vitejs/plugin-react here). esbuild's
// default is the classic transform, which emits React.createElement and would
// require every component file to import React. 'automatic' uses the
// react/jsx-runtime import instead, which esbuild injects itself.
//
// Without this the app builds cleanly and then throws
// "React is not defined" in the browser at the first component render.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
})
