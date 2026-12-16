FROM nginxinc/nginx-unprivileged:alpine
COPY index.html /usr/share/nginx/html/index.html
COPY workshop.js /usr/share/nginx/html/
COPY demo /usr/share/nginx/html/demo/
