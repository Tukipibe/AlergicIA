import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonIcon, IonInput } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { personCircleOutline, createOutline, logOutOutline } from 'ionicons/icons';
import { RouterLink } from '@angular/router';
import { ShellComponent } from '../core/shell.component';
import { SesionService } from '../core/sesion.service';

@Component({
  standalone: true,
  selector: 'app-perfil',
  templateUrl: 'perfil.page.html',
  styleUrls: ['perfil.page.scss'],
  imports: [FormsModule, RouterLink, IonButton, IonIcon, IonInput, ShellComponent],
})
export class PerfilPage {
  sesion = inject(SesionService);

  editando = false;
  nombre = '';
  claveActual = '';
  claveNueva = '';
  error = '';
  exito = '';
  cargando = false;

  constructor() {
    addIcons({ personCircleOutline, createOutline, logOutOutline });
  }

  abrirEdicion() {
    this.nombre = this.sesion.usuario()?.nombre ?? '';
    this.claveActual = '';
    this.claveNueva = '';
    this.error = '';
    this.exito = '';
    this.editando = true;
  }

  cancelar() {
    this.editando = false;
    this.claveActual = '';
    this.claveNueva = '';
    this.error = '';
  }

  /** Deja solo dígitos (máximo 4) en el campo que disparó el evento. */
  soloNumeros(ev: Event, campo: 'claveActual' | 'claveNueva') {
    const input = ev.target as HTMLIonInputElement;
    const limpio = String(input.value ?? '').replace(/\D/g, '').slice(0, 4);
    this[campo] = limpio;
    input.value = limpio;
  }

  async guardar() {
    this.error = '';
    this.cargando = true;
    try {
      await this.sesion.editarCuenta(this.nombre, this.claveActual, this.claveNueva);
      this.editando = false;
      this.claveActual = '';
      this.claveNueva = '';
      this.exito = 'Perfil actualizado.';
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo guardar.';
    } finally {
      this.cargando = false;
    }
  }
}