import { Component, OnInit } from '@angular/core'
import { MobileArduinoService } from '../services/mobile-arduino.service'

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
})
export class HomePage implements OnInit {
  boards: any[] = []
  libraries: any[] = []
  currentCode = `void setup() {
  // Put your setup code here, to run once:
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop() {
  // Put your main code here, to run repeatedly:
  digitalWrite(13, HIGH);
  delay(1000);
  digitalWrite(13, LOW);
  delay(1000);
}`
  
  selectedBoard = 'arduino:avr:uno'
  compilationResult: any = null
  isCompiling = false

  constructor(private arduinoService: MobileArduinoService) {}

  async ngOnInit() {
    await this.loadBoards()
    await this.loadLibraries()
  }

  async loadBoards() {
    try {
      this.boards = await this.arduinoService.detectBoards()
    } catch (error) {
      console.error('Failed to load boards:', error)
    }
  }

  async loadLibraries() {
    try {
      this.libraries = await this.arduinoService.searchLibraries('')
    } catch (error) {
      console.error('Failed to load libraries:', error)
    }
  }

  async compileCode() {
    if (this.isCompiling) return
    
    this.isCompiling = true
    this.compilationResult = null
    
    try {
      this.compilationResult = await this.arduinoService.compileSketch(
        this.currentCode, 
        this.selectedBoard
      )
    } catch (error) {
      this.compilationResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    } finally {
      this.isCompiling = false
    }
  }

  async exportSketch() {
    try {
      const success = await this.arduinoService.exportSketch(this.currentCode, 'mobile_sketch.ino')
      if (success) {
        console.log('Sketch exported successfully')
      }
    } catch (error) {
      console.error('Failed to export sketch:', error)
    }
  }

  async installLibrary(libraryName: string) {
    try {
      const success = await this.arduinoService.installLibrary(libraryName)
      if (success) {
        await this.loadLibraries()
        console.log(`Library ${libraryName} installed successfully`)
      }
    } catch (error) {
      console.error('Failed to install library:', error)
    }
  }
}