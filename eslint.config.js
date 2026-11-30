import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'Shop-Tien-Anh-Quyet-Chien.html', 'public/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
