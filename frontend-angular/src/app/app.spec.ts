import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('muestra la navegación principal', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('header nav a')).map((a) =>
      a.textContent?.trim() ?? '',
    );
    expect(links).toHaveLength(3);
    expect(links[0]).toContain('Reportar');
    expect(links[1]).toContain('Seguir reporte');
    expect(links[2]).toContain('Prevención');
  });

  it('usa el tema oscuro del sistema si no hay preferencia guardada', async () => {
    localStorage.removeItem('meteoro.theme');
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: query.includes('dark'), media: query }) as MediaQueryList) as typeof window.matchMedia;
    try {
      const fixture = TestBed.createComponent(App);
      await fixture.whenStable();
      expect(document.documentElement.dataset['theme']).toBe('dark');
    } finally {
      window.matchMedia = original;
      localStorage.removeItem('meteoro.theme');
      document.documentElement.dataset['theme'] = 'light';
    }
  });

  it('permite cambiar entre tema claro y oscuro', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.theme-toggle');
    expect(button).not.toBeNull();
    button!.click();
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('dark');
    button!.click();
    await fixture.whenStable();
    expect(document.documentElement.dataset['theme']).toBe('light');
  });
});
