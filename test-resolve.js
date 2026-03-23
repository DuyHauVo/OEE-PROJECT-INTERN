try {
  const path = require('path');
  console.log('Current CWD:', process.cwd());
  console.log('__dirname:', __dirname);
  const tailwindPath = require.resolve('tailwindcss', { paths: [process.cwd()] });
  console.log('tailwindcss resolved to:', tailwindPath);
} catch (e) {
  console.error('Failed to resolve tailwindcss:', e.message);
  console.error('Search paths:', module.paths);
}
