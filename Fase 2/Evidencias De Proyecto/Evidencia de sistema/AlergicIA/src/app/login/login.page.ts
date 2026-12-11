import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IonContent, IonInput, IonButton } from '@ionic/angular/standalone';
import { SesionService } from '../core/sesion.service';

@Component({
  standalone: true,
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  imports: [FormsModule, IonContent, IonInput, IonButton],
})
export class LoginPage {
  private sesion = inject(SesionService);
  private router = inject(Router);

  modoRegistro = false;
  nombre = '';
  clave = '';
  error = '';
  cargando = false;

  cambiarModo() {
    this.modoRegistro = !this.modoRegistro;
    this.error = '';
  }

  /** Deja solo dígitos (máximo 4) en el campo de la contraseña. */
  soloNumeros(ev: Event) {
    const input = ev.target as HTMLIonInputElement;
    const limpio = String(input.value ?? '').replace(/\D/g, '').slice(0, 4);
    this.clave = limpio;
    input.value = limpio;
  }

  async enviar() {
    this.error = '';
    this.cargando = true;
    try {
      if (this.modoRegistro) await this.sesion.registrar(this.nombre, this.clave);
      else await this.sesion.entrar(this.nombre, this.clave);
      this.clave = '';
      await this.router.navigateByUrl('/home');
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo continuar.';
    } finally {
      this.cargando = false;
    }
  }
}