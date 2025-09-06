export type SupportedLanguage = 'en' | 'de'

interface Translations {
  [key: string]: string | Translations
}

const translations: Record<SupportedLanguage, Translations> = {
  en: {
    app: {
      title: 'ArduBlocks - Visual Arduino Programming'
    },
    toolbar: {
      new: 'New',
      open: 'Open',
      save: 'Save',
      generate: 'Generate Code',
      compile: 'Compile',
      upload: 'Upload',
      monitor: 'Serial Monitor',
      zoomIn: 'Zoom In',
      zoomOut: 'Zoom Out',
      zoomReset: 'Reset Zoom'
    },
    status: {
      connected: 'Connected',
      disconnected: 'Disconnected',
      noProject: 'No Project',
      blocks: 'Blocks'
    },
    menu: {
      copy: 'Copy',
      paste: 'Paste',
      duplicate: 'Duplicate',
      delete: 'Delete',
      help: 'Help'
    },
    blocks: {
      arduino: {
        control: {
          setup: 'Setup',
          loop: 'Loop',
          delay: 'Wait (ms)'
        },
        pins: {
          digitalWrite: 'Digital Write',
          digitalRead: 'Digital Read',
          analogWrite: 'Analog Write',
          analogRead: 'Analog Read',
          pinMode: 'Pin Mode'
        },
        sensors: {
          ultrasonic: 'Ultrasonic Distance',
          button: 'Button',
          potentiometer: 'Potentiometer'
        },
        actuators: {
          servo: 'Servo',
          buzzer: 'Buzzer',
          led: 'LED'
        },
        communication: {
          serialBegin: 'Serial Begin',
          serialPrint: 'Serial Print',
          serialPrintln: 'Serial Print Line'
        }
      }
    },
    dialog: {
      saveChanges: 'Save changes before creating new project?'
    },
    error: {
      newProject: 'Error creating new project',
      openProject: 'Error opening project',
      saveProject: 'Error saving project',
      generateCode: 'Error generating code',
      compile: 'Error compiling code',
      upload: 'Error uploading code',
      serialMonitor: 'Error opening serial monitor',
      webNotSupported: 'Not supported in web version',
      refreshPorts: 'Error refreshing ports',
      copyCode: 'Error copying code',
      exportSketch: 'Error exporting sketch'
    },
    success: {
      compile: 'Code compiled successfully',
      upload: 'Code uploaded successfully',
      portsRefreshed: 'Ports refreshed successfully',
      codeCopied: 'Code copied to clipboard',
      sketchExported: 'Sketch exported successfully'
    },
    palette: {
      title: 'Block Palette'
    },
    panel: {
      board: 'Board',
      code: 'Code'
    },
    board: {
      select: 'Arduino Board'
    },
    port: {
      select: 'Serial Port'
    },
    button: {
      refresh: 'Refresh',
      copy: 'Copy Code',
      export: 'Export .ino'
    }
  },
  de: {
    app: {
      title: 'ArduBlocks - Visuelle Arduino Programmierung'
    },
    toolbar: {
      new: 'Neu',
      open: 'Öffnen',
      save: 'Speichern',
      generate: 'Code generieren',
      compile: 'Kompilieren',
      upload: 'Hochladen',
      monitor: 'Serieller Monitor',
      zoomIn: 'Vergrößern',
      zoomOut: 'Verkleinern',
      zoomReset: 'Zoom zurücksetzen'
    },
    status: {
      connected: 'Verbunden',
      disconnected: 'Getrennt',
      noProject: 'Kein Projekt',
      blocks: 'Blöcke'
    },
    menu: {
      copy: 'Kopieren',
      paste: 'Einfügen',
      duplicate: 'Duplizieren',
      delete: 'Löschen',
      help: 'Hilfe'
    },
    blocks: {
      arduino: {
        control: {
          setup: 'Setup',
          loop: 'Schleife',
          delay: 'Warten (ms)'
        },
        pins: {
          digitalWrite: 'Digital schreiben',
          digitalRead: 'Digital lesen',
          analogWrite: 'Analog schreiben',
          analogRead: 'Analog lesen',
          pinMode: 'Pin Modus'
        },
        sensors: {
          ultrasonic: 'Ultraschall Distanz',
          button: 'Knopf',
          potentiometer: 'Potentiometer'
        },
        actuators: {
          servo: 'Servo',
          buzzer: 'Summer',
          led: 'LED'
        },
        communication: {
          serialBegin: 'Seriell starten',
          serialPrint: 'Seriell drucken',
          serialPrintln: 'Seriell drucken (Zeile)'
        }
      }
    },
    dialog: {
      saveChanges: 'Änderungen speichern bevor neues Projekt erstellt wird?'
    },
    error: {
      newProject: 'Fehler beim Erstellen des neuen Projekts',
      openProject: 'Fehler beim Öffnen des Projekts',
      saveProject: 'Fehler beim Speichern des Projekts',
      generateCode: 'Fehler beim Generieren des Codes',
      compile: 'Fehler beim Kompilieren des Codes',
      upload: 'Fehler beim Hochladen des Codes',
      serialMonitor: 'Fehler beim Öffnen des seriellen Monitors',
      webNotSupported: 'Nicht unterstützt in der Web-Version',
      refreshPorts: 'Fehler beim Aktualisieren der Ports',
      copyCode: 'Fehler beim Kopieren des Codes',
      exportSketch: 'Fehler beim Exportieren des Sketches'
    },
    success: {
      compile: 'Code erfolgreich kompiliert',
      upload: 'Code erfolgreich hochgeladen',
      portsRefreshed: 'Ports erfolgreich aktualisiert',
      codeCopied: 'Code in Zwischenablage kopiert',
      sketchExported: 'Sketch erfolgreich exportiert'
    },
    palette: {
      title: 'Block-Palette'
    },
    panel: {
      board: 'Board',
      code: 'Code'
    },
    board: {
      select: 'Arduino Board'
    },
    port: {
      select: 'Serieller Port'
    },
    button: {
      refresh: 'Aktualisieren',
      copy: 'Code kopieren',
      export: '.ino exportieren'
    }
  }
}

let currentLanguage: SupportedLanguage = 'en'

export async function setLanguage(language: SupportedLanguage): Promise<void> {
  currentLanguage = language
}

export function t(key: string): string {
  const keys = key.split('.')
  let value: any = translations[currentLanguage]
  
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k]
    } else {
      return key // Return key if translation not found
    }
  }
  
  return typeof value === 'string' ? value : key
}

// Create i18n object for compatibility
export const i18n = {
  t
}