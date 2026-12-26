import { createOwnerHandler } from './server.mjs';

export default ({ command, isPreview }) => {
  if (command === 'build' && !isPreview) {
    throw new Error('Run the Owner dashboard with npm run start from owner/ so the sign-in server can protect it.');
  }

  function configure(server) {
    server.middlewares.use(createOwnerHandler());
  }

  return {
    server: { host: '127.0.0.1', port: 4322, strictPort: true, ws: false },
    plugins: [{
      name: 'marfs-owner-auth',
      configureServer: configure,
      configurePreviewServer: configure,
    }],
  };
};
