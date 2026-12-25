module.exports = {
  plugins: {
    tailwindcss: {
      content: ['./index.html', './App.tsx', './components/*.tsx'],
      theme: {
        extend: {
          colors: {
            rim: {
              dark: '#101419', panel: '#191f26', card: '#1d242c', border: '#313943',
              green: '#8cdcd3', orange: '#ffad60', text: '#eef2f5', muted: '#a3afbe',
            },
          },
        },
      },
    },
  },
};
