// Vuelve a generar assets/css/*.css. Úsalo solo si agregas clases nuevas de Tailwind al HTML.
//   npm i -D tailwindcss@3 @tailwindcss/forms @tailwindcss/container-queries
//   node herramientas/compilar-css.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.resolve(__dirname, '..'), dir = path.join(__dirname, 'tailwind');
const entrada = path.join(dir, 'entrada.css');
fs.writeFileSync(entrada, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.config.js'))) {
  const n = f.replace('.config.js', '');
  cp.execSync(`npx tailwindcss -c "${path.join(dir, f)}" -i "${entrada}" -o "${path.join(root, 'assets/css', n + '.css')}" --minify`, { cwd: root, stdio: 'pipe' });
  console.log('assets/css/' + n + '.css');
}
