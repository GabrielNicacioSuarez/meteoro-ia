import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

type Theme = 'light' | 'dark';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
})
export class App {
  protected readonly theme = signal<Theme>(this.readTheme());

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

  private readTheme(): Theme {
    try {
      const saved = localStorage.getItem('meteoro.theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Usar el tema claro como alternativa.
    }
    return 'light';
  }

  private applyTheme(theme: Theme): void {
    document.documentElement.dataset['theme'] = theme;
    document.documentElement.style.colorScheme = theme;
  }
}
