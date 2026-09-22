#!/bin/sh

# Stop and disable systemd service
if [ -d "/etc/systemd/system" ]; then
    systemctl stop ardublocks || true
    systemctl disable ardublocks || true
    rm -f /etc/systemd/system/ardublocks.service
    systemctl daemon-reload
fi

# Remove nginx config
if [ -L "/etc/nginx/sites-enabled/ardublocks" ]; then
    rm -f /etc/nginx/sites-enabled/ardublocks
    rm -f /etc/nginx/sites-available/ardublocks
    systemctl reload nginx || true
fi

# Remove apache config
if [ -L "/etc/apache2/sites-enabled/ardublocks.conf" ]; then
    rm -f /etc/apache2/sites-enabled/ardublocks.conf
    rm -f /etc/apache2/sites-available/ardublocks.conf
    systemctl reload apache2 || true
fi
