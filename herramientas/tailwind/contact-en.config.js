const path = require('path');
const raiz = path.resolve(__dirname, '../..');
module.exports = Object.assign({"darkMode":"class","theme":{"extend":{"colors":{"primary-container":"#ff7a21","on-primary-container":"#5f2600","secondary":"#565e74","background":"#f7f9fb","on-background":"#191c1e"},"fontFamily":{"headline-xl":["Manrope"],"body-lg":["Manrope"],"manrope":["Manrope"]},"fontSize":{"headline-xl":["72px",{"lineHeight":"1.1","letterSpacing":"-0.02em","fontWeight":"800"}],"body-lg":["18px",{"lineHeight":"1.6","fontWeight":"400"}]}}}}, {
  content: [path.join(raiz, 'contact-en.html'), path.join(raiz, 'assets/aura.js')],
  plugins: [require('@tailwindcss/forms'), require('@tailwindcss/container-queries')]
});
