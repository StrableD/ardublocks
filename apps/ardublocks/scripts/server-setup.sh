#!/bin/bash
# ArduBlocks Server Setup & Uninstall Script
# Installs ardublocks-server as a systemd service with serial access, token config,
# and optional Nginx reverse proxy setup.

set -euo pipefail

APP_NAME="ardublocks-server"
BIN_PATH="/usr/local/bin/$APP_NAME"
ENV_DIR="/etc/ardublocks"
ENV_FILE="$ENV_DIR/server.env"
SERVICE_FILE="/etc/systemd/system/$APP_NAME.service"
USER="ardublocks"

if [ "$EUID" -ne 0 ]; then
  echo "Please run as root (sudo)."
  exit 1
fi

find_binary() {
    if [ -f "./$APP_NAME" ]; then
        echo "./$APP_NAME"
        return 0
    fi
    local arch
    arch="$(uname -m)"
    case "$arch" in
        x86_64) arch="amd64" ;;
        aarch64|arm64) arch="arm64" ;;
        armv7l) arch="armv7" ;;
        i386|i686) arch="386" ;;
    esac
    if [ -f "./$APP_NAME-linux-$arch" ]; then
        echo "./$APP_NAME-linux-$arch"
        return 0
    fi
    return 1
}

do_install() {
    echo "Installing $APP_NAME..."

    local src_bin
    if ! src_bin="$(find_binary)"; then
        echo "Error: Could not find $APP_NAME (or $APP_NAME-linux-<arch>) in the current directory."
        echo "Run this script from the directory containing the downloaded server binary."
        exit 1
    fi

    # Create dedicated system user
    if ! id "$USER" &>/dev/null; then
        useradd -r -s /usr/sbin/nologin -m -d /var/lib/ardublocks "$USER"
    fi

    # Grant serial port group access if available
    if getent group dialout >/dev/null 2>&1; then
        usermod -aG dialout "$USER" || true
    elif getent group uucp >/dev/null 2>&1; then
        usermod -aG uucp "$USER" || true
    fi

    # Install binary
    command install -m 755 -o root -g root "$src_bin" "$BIN_PATH"

    # Create environment file with persistent auth token if missing
    mkdir -p "$ENV_DIR"
    if [ ! -f "$ENV_FILE" ]; then
        local token
        if command -v openssl >/dev/null 2>&1; then
            token="$(openssl rand -hex 24)"
        else
            token="$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')"
        fi
        cat > "$ENV_FILE" <<EOF
HOST=127.0.0.1
PORT=8080
ARDUBLOCKS_SERVER_TOKEN=$token
EOF
        chown root:"$USER" "$ENV_FILE"
        chmod 640 "$ENV_FILE"
        echo "Generated auth token in $ENV_FILE"
    else
        echo "Keeping existing configuration in $ENV_FILE"
    fi

    # Create systemd service
    cat > "$SERVICE_FILE" <<EOF
[Unit]
Description=ArduBlocks Web Server
After=network.target

[Service]
Type=simple
User=$USER
WorkingDirectory=/var/lib/ardublocks
EnvironmentFile=$ENV_FILE
ExecStart=$BIN_PATH
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF

    systemctl daemon-reload
    systemctl enable "$APP_NAME"
    systemctl restart "$APP_NAME"

    echo "$APP_NAME installed and started."
    echo "Access token is stored in $ENV_FILE (view with: sudo cat $ENV_FILE)."
    echo "Note: For LAN/remote access, terminate HTTPS in front of 127.0.0.1:8080 (required for Web Serial API)."

    read -r -p "Do you want to configure an Nginx reverse proxy (HTTP stub)? (y/n) " response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        configure_nginx
    fi
}

configure_nginx() {
    if ! command -v nginx &>/dev/null; then
        echo "Nginx is not installed. Please install nginx first."
        return
    fi

    read -r -p "Enter the domain name (e.g., ardublocks.local): " domain

    cat > "/etc/nginx/sites-available/$APP_NAME" <<EOF
server {
    listen 80;
    server_name $domain;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

    ln -sf "/etc/nginx/sites-available/$APP_NAME" "/etc/nginx/sites-enabled/$APP_NAME"
    nginx -t && systemctl reload nginx
    echo "Nginx reverse proxy configured for $domain."
    echo "Enable HTTPS (e.g., 'sudo certbot --nginx -d $domain') so browsers allow Web Serial API."
}

uninstall() {
    echo "Uninstalling $APP_NAME..."

    systemctl stop "$APP_NAME" || true
    systemctl disable "$APP_NAME" || true
    rm "$SERVICE_FILE" 2>/dev/null || true
    systemctl daemon-reload

    rm "$BIN_PATH" 2>/dev/null || true

    if [ -f "/etc/nginx/sites-available/$APP_NAME" ]; then
        rm "/etc/nginx/sites-enabled/$APP_NAME" 2>/dev/null || true
        rm "/etc/nginx/sites-available/$APP_NAME" 2>/dev/null || true
        systemctl reload nginx || true
    fi

    if id "$USER" &>/dev/null; then
        userdel "$USER" || true
    fi

    echo "$APP_NAME uninstalled."
    echo "Configuration ($ENV_FILE) and data (/var/lib/ardublocks) were preserved; remove them manually if desired."
}

case "${1:-}" in
    install)
        do_install
        ;;
    uninstall)
        uninstall
        ;;
    *)
        echo "Usage: $0 {install|uninstall}"
        exit 1
        ;;
esac
