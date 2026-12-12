import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FIRE_DEPARTMENT, POLICE } from './core/emergency';
import { preventionBase } from './core/modules';
import { Icon } from './shared/icon';

type Theme = 'light' | 'dark';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './app.html',
})
export class App {
  protected readonly theme = signal<Theme>(this.readTheme());
  protected readonly year = new Date().getFullYear();
  protected readonly prevention = preventionBase();
  protected readonly fire = FIRE_DEPARTMENT;
  protected readonly police = POLICE;

  constructor() {
    this.applyTheme(this.theme());
  }

  protected toggleTheme(): void {
    const next: Theme = this.theme() === 'light' ? 'dark' : 'light';
    this.theme.set(next);
    this.applyTheme(next);
    try {
      localStorage.setItem('meteoro.theme', next);
    } catch {
      // El tema sigue funcionando aunque el navegador no permita guardar preferencias.
    }
  }

  /** Usa la preferencia guardada; si no hay, la del sistema operativo. */
  private readTheme(): Theme {
    try {
      const saved = localStorage.getItem('meteoro.theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Seguir con la preferencia del sistema.
    }
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  private applyTheme(theme: Theme): void {
    document.documentElement.dataset['theme'] = theme;
    document.documentElement.style.colorScheme = theme;
  }
}
