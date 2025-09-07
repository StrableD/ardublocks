import { Component, OnInit } from '@angular/core'
import { Platform } from '@ionic/angular'
import { MobileArduinoService } from './services/mobile-arduino.service'

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
})
export class AppComponent implements OnInit {
  constructor(
    private platform: Platform,
    private arduinoService: MobileArduinoService
  ) {}

  async ngOnInit() {
    await this.platform.ready()
    await this.initializeArduino()
  }

  private async initializeArduino() {
    try {
      await this.arduinoService.initialize()
      console.log('Arduino service initialized successfully')
    } catch (error) {
      console.error('Failed to initialize Arduino service:', error)
    }
  }
}