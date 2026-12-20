#!/bin/sh

# Update desktop database for .desktop file changes
# This makes the application appear in application menus and registers its capabilities.
if command -v update-desktop-database >/dev/null 2>&1; then
  echo "Updating desktop database..."
  update-desktop-database -q /usr/share/applications
else
  echo "Warning: update-desktop-database command not found. Desktop file may not be immediately recognized." >&2
fi

# Update MIME database for custom URL schemes (x-scheme-handler)
# This ensures the system knows how to handle your custom protocols.
if command -v update-mime-database >/dev/null 2>&1; then
  echo "Updating MIME database..."
  update-mime-database -n /usr/share/mime
else
  echo "Warning: update-mime-database command not found. Custom URL schemes may not be immediately recognized." >&2
fi

# Reload udev rules so common Arduino / USB-serial boards are accessible immediately
if command -v udevadm >/dev/null 2>&1; then
  echo "Reloading udev rules for Arduino/USB-serial devices..."
  udevadm control --reload-rules >/dev/null 2>&1 || true
  udevadm trigger --subsystem-match=tty --subsystem-match=usb >/dev/null 2>&1 || true
fi

# Fallback for headless/non-systemd setups: add the invoking sudo user to dialout/uucp
if [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ] && command -v usermod >/dev/null 2>&1; then
  if getent group dialout >/dev/null 2>&1; then
    if ! id -nG "$SUDO_USER" | tr ' ' '\n' | grep -qx dialout; then
      echo "Adding $SUDO_USER to dialout group for serial port access..."
      usermod -aG dialout "$SUDO_USER" || true
    fi
  elif getent group uucp >/dev/null 2>&1; then
    if ! id -nG "$SUDO_USER" | tr ' ' '\n' | grep -qx uucp; then
      echo "Adding $SUDO_USER to uucp group for serial port access..."
      usermod -aG uucp "$SUDO_USER" || true
    fi
  fi
fi

exit 0
