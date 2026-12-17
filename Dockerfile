FROM nginx/nginx-unprivileged:alpine
COPY index.html manifest.webmanifest dilna.html workshop.js /usr/share/nginx/html/
COPY games /usr/share/nginx/html/games/
COPY demo /usr/share/nginx/html/demo/
