import { Injectable, signal } from '@angular/core';

export type Nivel = 'Leve' | 'Moderada' | 'Grave';
export interface Alergia { nombre: string; nivel: Nivel; }
export interface Revision { alimento: string; fecha: number; peligro: boolean; detalle: string; }

export interface Usuario {
  id: string;
  nombre: string;
  clave: string; // hash SHA-256, nunca la contraseña en claro
  alergias: Alergia[];
  historial: Revision[]; // la más reciente primero
}

const K_USUARIOS = 'alergicia.usuarios';
const K_SESION = 'alergicia.sesion';

/** Quita tildes y mayúsculas para comparar textos ("Maní" == "mani"). */
export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

async function hashClave(nombre: string, clave: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('Este navegador no permite crear cuentas aquí (se necesita localhost o https).');
  const buf = await subtle.digest('SHA-256', new TextEncoder().encode(`${normalizar(nombre)}:${clave}`));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Cuentas y perfiles guardados en el navegador (localStorage).
 */
@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly _usuario = signal<Usuario | null>(this.cargarSesion());
  readonly usuario = this._usuario.asReadonly();

  get alergias(): Alergia[] { return this._usuario()?.alergias ?? []; }
  get historial(): Revision[] { return this._usuario()?.historial ?? []; }

  async registrar(nombre: string, clave: string): Promise<void> {
    nombre = nombre.trim();
    if (!nombre) throw new Error('Escribe tu nombre.');
    if (!/^\d{4}$/.test(clave)) throw new Error('La contraseña debe tener exactamente 4 números.');

    const usuarios = this.leerUsuarios();
    if (usuarios.some((u) => normalizar(u.nombre) === normalizar(nombre))) throw new Error('Ya existe una cuenta con ese nombre.');

    const usuario: Usuario = {
      id: crypto.randomUUID(), nombre,
      clave: await hashClave(nombre, clave), alergias: [], historial: [],
    };
    this.guardarUsuarios([...usuarios, usuario]);
    this.iniciar(usuario);
  }

  async entrar(nombre: string, clave: string): Promise<void> {
    const usuario = this.leerUsuarios().find((u) => normalizar(u.nombre) === normalizar(nombre));
    if (!usuario || usuario.clave !== (await hashClave(nombre, clave))) {
      throw new Error('Nombre o contraseña incorrectos.');
    }
    this.iniciar(usuario);
  }

  /** Cambia el nombre y/o la contraseña. Pide la contraseña actual para confirmar. */
  async editarCuenta(nombre: string, claveActual: string, claveNueva: string): Promise<void> {
    const actual = this._usuario();
    if (!actual) throw new Error('No hay una sesión iniciada.');
    nombre = nombre.trim();
    if (!nombre) throw new Error('Escribe tu nombre.');
    if (actual.clave !== (await hashClave(actual.nombre, claveActual))) throw new Error('La contraseña actual no es correcta.');
    if (claveNueva && !/^\d{4}$/.test(claveNueva)) throw new Error('La contraseña nueva debe tener exactamente 4 números.');

    const usuarios = this.leerUsuarios();
    if (usuarios.some((u) => u.id !== actual.id && normalizar(u.nombre) === normalizar(nombre))) throw new Error('Ya existe una cuenta con ese nombre.');

    // El hash incluye el nombre, así que se recalcula aunque la contraseña no cambie.
    const nuevo: Usuario = { ...actual, nombre, clave: await hashClave(nombre, claveNueva || claveActual) };
    this.guardarUsuarios(usuarios.map((u) => (u.id === nuevo.id ? nuevo : u)));
    this._usuario.set(nuevo);
  }


  salir(): void {
    localStorage.removeItem(K_SESION);
    this._usuario.set(null);
  }

  /** Devuelve false si esa alergia ya estaba registrada. */
  agregarAlergia(nombre: string, nivel: Nivel): boolean {
    nombre = nombre.trim();
    if (!nombre) return false;
    if (this.alergias.some((a) => normalizar(a.nombre) === normalizar(nombre))) return false;
    this.actualizar((u) => ({ ...u, alergias: [...u.alergias, { nombre, nivel }] }));
    return true;
  }

  quitarAlergia(nombre: string): void {
    this.actualizar((u) => ({ ...u, alergias: u.alergias.filter((a) => a.nombre !== nombre) }));
  }

  registrarRevision(revision: Revision): void {
    this.actualizar((u) => ({ ...u, historial: [revision, ...u.historial] }));
  }

  // ---- almacenamiento ----
  private iniciar(usuario: Usuario) {
    localStorage.setItem(K_SESION, usuario.id);
    this._usuario.set(usuario);
  }

  private actualizar(cambio: (u: Usuario) => Usuario) {
    const actual = this._usuario();
    if (!actual) return;
    const nuevo = cambio(actual);
    this.guardarUsuarios(this.leerUsuarios().map((u) => (u.id === nuevo.id ? nuevo : u)));
    this._usuario.set(nuevo);
  }

  private cargarSesion(): Usuario | null {
    const id = localStorage.getItem(K_SESION);
    return this.leerUsuarios().find((u) => u.id === id) ?? null;
  }

  private leerUsuarios(): Usuario[] {
    try { return JSON.parse(localStorage.getItem(K_USUARIOS) ?? '[]'); } catch { return []; }
  }

  private guardarUsuarios(usuarios: Usuario[]) {
    localStorage.setItem(K_USUARIOS, JSON.stringify(usuarios));
  }
}